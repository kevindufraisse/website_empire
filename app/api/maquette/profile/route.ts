import { NextRequest, NextResponse } from 'next/server'
import { accountEvent, notifySiteSlack } from '@/lib/site-slack'

/**
 * Le profil réel d'un visiteur de la maquette, à partir de son @ : nom, photo, bio, abonnés, derniers posts avec vues.
 * Par défaut, c'est le serveur Empire (Render) qui lit ScrapeCreators pour nous : la clé ne vit qu'à un seul endroit
 * (`GET /api/public/profile-preview`, src/lib/maquetteProfile.cjs). Si `SCRAPECREATORS_API_KEY` est posée ici,
 * la route appelle ScrapeCreators en direct, même forme de réponse. Mémoire du process 24 h par compte, négatif 1 h.
 * Les images sont rendues via /api/maquette/img (les CDN refusent le hotlink).
 * Rien d'exploitable : `{ profile: null, reason }`, jamais une erreur, la maquette garde ses exemples.
 * Render lit 3 pages de posts Instagram (36 au plus) : le haut de la file est le meilleur des dernières semaines.
 */

export const runtime = 'nodejs'
export const maxDuration = 30

type Net = 'instagram' | 'linkedin' | 'tiktok' | 'youtube'
type Post = { publishedAt?: number; viewsEstimated?: boolean; id: string; thumb: string; views: number; url?: string; caption?: string; likes?: number; comments?: number; textOnly?: boolean; video?: string | null }
type Profile = {
  net: Net; handle: string; name: string; firstName: string; photo: string | null; bio: string
  followers: number | null; posts: Post[]; fetchedAt: number; activity?: ReturnType<typeof activityOf>; observations?: ReturnType<typeof observationsOf>
}

const BASE = 'https://api.scrapecreators.com'
const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const NETS: Net[] = ['instagram', 'linkedin', 'tiktok', 'youtube']
const HANDLE_RX = /^[A-Za-z0-9._\-]{1,60}$/
const TTL_OK = 24 * 3600 * 1000
const TTL_NULL = 3600 * 1000
const VIEWS_PER_LIKE = 15 // comme viralViewsEstimate côté Empire : une photo n'a pas de vues, on les estime

/** `warmOnly` : lu pendant la frappe, pas encore validé par le visiteur (ni gardé en base, ni notifié). */
const cache = new Map<string, { at: number; ttl: number; value: Profile | null; warmOnly?: boolean }>()
const hits = new Map<string, number[]>() // IP → instants des appels (30 par 10 min)

const enc = encodeURIComponent
const clean = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim()
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : 0 }
const firstNameOf = (name: string) => (name.trim().split(/\s+/)[0] || name).replace(/[,.|·]+$/, '')

/** La légende entière d'un post (retours à la ligne gardés, 1 000 caractères au plus) : les outils de la maquette la coupent eux-mêmes, au mot. */
function captionOf(v: unknown): string {
  const t = String(v ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (t.length <= 1000) return t;
  const cut = t.slice(0, 1000);
  const sp = cut.lastIndexOf(' ');
  return `${sp > 800 ? cut.slice(0, sp) : cut}…`;
}
const proxied = (u: unknown): string | null => (typeof u === 'string' && /^https:\/\//.test(u) ? `/api/maquette/img?u=${enc(u)}` : null)
const pickUrl = (v: unknown): string | null => {
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return pickUrl(v[0])
  if (v && typeof v === 'object') { const o = v as Record<string, unknown>; return pickUrl(o.url ?? o.url_list ?? o.high ?? o.medium ?? o.default) }
  return null
}

async function sc(path: string, key: string) {
  const r = await fetch(BASE + path, { headers: { 'x-api-key': key }, signal: AbortSignal.timeout(20_000), cache: 'no-store' })
  if (!r.ok) throw new Error(`ScrapeCreators ${r.status} sur ${path.split('?')[0]}`)
  return r.json()
}
const settle = async <T,>(p: Promise<T>): Promise<T | null> => { try { return await p } catch { return null } }

// Conserver la chronologie de tout le lot, avant le tri des vignettes par vues.
// On ne transforme ni une date relative ni la date du scan en date de publication.
function publishedAt(...fields: unknown[]) {
  for (const raw of fields) {
    const v = String(raw ?? '').trim();
    const t = /^\d{10,13}$/.test(v) ? Number(v) * (v.length === 10 ? 1000 : 1)
      : /^\d{4}-\d\d-\d\d(?:T| |$)/.test(v) ? Date.parse(v) : NaN;
    if (t >= Date.UTC(2004,0,1) && t <= Date.now()) return t;
  }
}

function activityOf(posts: Post[], sources: unknown[]) {
  const unique = new Map();
  for (const [i,p] of posts.entries()) {
    const key = p.id || p.url || i;
    if (!unique.has(key) || p.publishedAt) unique.set(key, p.publishedAt);
  }
  const times = Array.from(unique.values()).filter(Number.isFinite).sort((a,b) => b-a);
  // Un lien public ne prouve ni la propriété ni la fréquence de publication.
  const text = sources.filter(v => typeof v === 'string').join(' ').slice(0,4000);
  const links: Record<string, RegExp> = {
    instagram: /instagram\.com\/(?!p\/|reels?\/|stories\/)[\w.]/i,
    linkedin: /linkedin\.com\/(?:in|company)\/[\w-]/i,
    youtube: /youtube\.com\/(?:@|channel\/|c\/|user\/)[\w.-]/i,
    tiktok: /tiktok\.com\/@[\w.]/i,
    twitter: /(?:x|twitter)\.com\/(?!i\/|share\b|intent\/)\w/i,
    threads: /threads\.(?:net|com)\/@[\w.]/i,
    facebook: /facebook\.com\/(?!share\/|watch\/)[\w.]/i,
  };
  const networks = Object.keys(links).filter(n => new RegExp('(?:^|[\\s(/]|\\bwww\\.)'+links[n].source,'i').test(text));
  return { times, sample: unique.size, networks };
}

// Le classement des vignettes favorise les meilleurs posts. On observe le lot avant ce tri.
function observationsOf(posts: Post[]) {
  const seen = new Set();
  return posts.filter((p, i) => {
    const key = p.id || p.url || i;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 40).map(p => ({
    at: p.publishedAt,
    views: p.viewsEstimated || !p.views ? undefined : p.views,
    likes: p.likes, comments: p.comments,
    title: p.caption?.replace(/\s+/g, ' ').trim().slice(0, 80),
    question: p.caption?.slice(0, 140).includes('?'),
    invitation: /\b(?:commente[rz]?|lien en bio|envoie[- ]moi|réserve[rz]?|inscris[- ]toi|comment below|link in bio|send me)\b/i.test(p.caption || ''),
  }));
}

/** La silhouette grise des comptes sans photo (Instagram la marque « anonymous_profile_pic », LinkedIn « ghost »). */
function isDefaultAvatar(u: unknown): boolean {
  if (typeof u !== 'string') return false
  let s = u
  try { s = decodeURIComponent(u) } catch {}
  return /YW5vbnltb3VzX3Byb2ZpbGVfcGlj|anonymous_profile_pic|44884218_345707102882519_2446069589734326272|ghost[-_](person|profile|avatar)|default[-_]avatar/i.test(s)
}

function finish(net: Net, handle: string, name: string, photo: unknown, bio: unknown, followers: number, posts: Post[], links: unknown[] = []): Profile | null {
  const n = clean(name) || handle
  if (!n && !posts.length) return null
  return {
    net, handle, name: n, firstName: firstNameOf(n), photo: isDefaultAvatar(photo) ? null : proxied(photo), bio: clean(bio).slice(0, 220),
    followers: followers > 0 ? followers : null,
    observations: observationsOf(posts),
    activity: activityOf(posts, [bio, ...links]),
    posts: posts.map(p => !p.thumb && net === 'linkedin' && p.caption ? { ...p, thumb: textCard(p.caption, n), textOnly: true } : p).filter((p) => p.thumb).sort((a, b) => b.views - a.views).slice(0, 12),
    fetchedAt: Date.now(),
  }
}

/* ---------------------------------------------------------------- */

async function instagram(handle: string, key: string): Promise<Profile | null> {
  const [prof, feed] = await Promise.all([
    settle(sc(`/v1/instagram/profile?handle=${enc(handle)}`, key)),
    settle(sc(`/v2/instagram/user/posts?handle=${enc(handle)}&trim=true`, key)),
  ])
  const user = prof?.data?.user || prof?.user || prof?.data || null
  const items: any[] = Array.isArray(feed?.items) ? feed.items : []
  if (!user && !items.length) return null
  const posts: Post[] = items.map((it) => {
    const code = it.code || it.shortcode
    const isVideo = it.media_type === 2 || it.is_video || !!it.video_url
    const thumb = pickUrl(it.image_versions2?.candidates) || it.thumbnail_url || it.display_url || it.thumbnail_src || pickUrl(it.carousel_media?.[0]?.image_versions2?.candidates)
    const views = num(it.play_count ?? it.ig_play_count ?? it.view_count) || num(it.like_count) * VIEWS_PER_LIKE
    return {
      id: String(code || it.pk || it.id || ''), thumb: proxied(thumb) || '', views,
      publishedAt: publishedAt(it.taken_at, it.taken_at_timestamp, it.timestamp),
      viewsEstimated: !num(it.play_count ?? it.ig_play_count ?? it.view_count),
      video: isVideo ? (it.video_url || pickUrl(it.video_versions) || null) : null,
      url: code ? `https://www.instagram.com/${isVideo ? 'reel' : 'p'}/${code}/` : undefined,
      caption: captionOf(typeof it.caption === 'string' ? it.caption : it.caption?.text) || undefined,
    }
  })
  return finish('instagram', handle,
    user?.full_name || user?.name || handle,
    user?.profile_pic_url_hd || user?.hd_profile_pic_url_info?.url || user?.profile_pic_url,
    user?.biography,
    num(user?.edge_followed_by?.count ?? user?.follower_count ?? user?.followers_count),
    posts, [user?.external_url, ...(Array.isArray(user?.bio_links) ? user.bio_links.map((b: any) => b?.url) : [])])
}

async function linkedin(slug: string, key: string): Promise<Profile | null> {
  const data = await settle(sc(`/v1/linkedin/profile?url=${enc(`https://www.linkedin.com/in/${slug}/`)}`, key))
  if (!data) return null
  const pr = data.profile || data.data || data
  const name = pr.name || [pr.firstName || pr.first_name, pr.lastName || pr.last_name].filter(Boolean).join(' ')
  const recent: any[] = Array.isArray(data.recentPosts) ? data.recentPosts : Array.isArray(pr.recentPosts) ? pr.recentPosts : []
  // LinkedIn ne rend ni vues ni vignette sur un profil perso : ces posts servent au texte, pas aux grilles.
  const posts: Post[] = recent.map((p, i) => ({
    id: String(p.link || p.url || i), thumb: proxied(p.image || p.thumbnail || pickUrl(p.images)) || '',
    publishedAt: publishedAt(p.postedAt, p.publishedAt, p.datePublished, p.posted_at, p.createdAt),
    viewsEstimated: !num(p.views),
    likes: p.numLikes != null || p.likes != null || p.reactions?.total != null ? num(p.numLikes ?? p.likes ?? p.reactions?.total) : undefined,
    comments: p.numComments != null || p.comments != null ? num(p.numComments ?? p.comments) : undefined,
    views: num(p.views ?? p.numLikes ?? p.likes ?? p.reactions?.total) * (p.views ? 1 : VIEWS_PER_LIKE),
    url: p.link || p.url, caption: captionOf(p.title || p.text) || undefined,
  }))
  const out = finish('linkedin', slug, name, pr.image || pr.profilePicture || pr.avatar, pr.headline || pr.summary || pr.about,
    num(pr.followers ?? pr.followerCount ?? pr.connections), posts, [pr.website,pr.websiteUrl])
  return out
}

async function tiktok(handle: string, key: string): Promise<Profile | null> {
  // Endpoints documentés chez ScrapeCreators, pas encore utilisés côté Empire : on tolère chaque échec.
  const [prof, vids, search] = await Promise.all([
    settle(sc(`/v1/tiktok/profile?handle=${enc(handle)}`, key)),
    settle(sc(`/v3/tiktok/profile/videos?handle=${enc(handle)}&trim=true`, key)),
    settle(sc(`/v1/tiktok/search/users?query=${enc(handle)}&trim=true`, key)),
  ])
  let user = prof?.user || prof?.data?.user || prof?.userInfo?.user || null
  const stats = prof?.stats || prof?.data?.stats || prof?.userInfo?.stats || null
  if (!user && Array.isArray(search?.users)) {
    user = search.users.find((u: any) => String(u.unique_id || u.uniqueId || '').toLowerCase() === handle.toLowerCase()) || null
  }
  const list: any[] = vids?.aweme_list || vids?.videos || vids?.itemList || vids?.data?.aweme_list || []
  if (!user && !list.length) return null
  const posts: Post[] = list.map((v) => {
    const id = String(v.aweme_id || v.id || '')
    return {
      id, thumb: proxied(pickUrl(v.video?.cover) || pickUrl(v.video?.origin_cover) || pickUrl(v.cover)) || '',
      video: pickUrl(v.video?.play_addr) || pickUrl(v.video?.download_addr) || null,
      publishedAt: publishedAt(v.create_time, v.createTime, v.create_time_utc),
      views: num(v.statistics?.play_count ?? v.stats?.playCount ?? v.play_count),
      url: id ? `https://www.tiktok.com/@${handle}/video/${id}` : undefined, caption: captionOf(v.desc) || undefined,
    }
  })
  return finish('tiktok', handle, user?.nickname || handle,
    pickUrl(user?.avatar_larger) || pickUrl(user?.avatarLarger) || pickUrl(user?.avatar_medium),
    user?.signature,
    num(stats?.followerCount ?? user?.follower_count ?? user?.followerCount), posts,[user?.bioLink?.link])
}

async function youtube(handle: string, key: string): Promise<Profile | null> {
  const [chan, vids] = await Promise.all([
    settle(sc(`/v1/youtube/channel?handle=${enc(handle)}`, key)),
    settle(sc(`/v1/youtube/channel-videos?handle=${enc(handle)}`, key)),
  ])
  const list: any[] = vids?.videos || vids?.results || vids?.items || []
  const c = chan?.channel || chan?.data || chan || {}
  const fromVideo = list[0] || {}
  if (!list.length && !c.title && !c.name) return null
  const posts: Post[] = list.map((v) => {
    const id = String(v.id || v.videoId || '')
    return {
      id, thumb: proxied(pickUrl(v.thumbnail) || pickUrl(v.thumbnails)) || (id ? proxied(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)! : ''),
      publishedAt: publishedAt(v.publishedAt, v.datePublished, v.publishDate, v.publishedTime, v.uploadDate),
      views: num(v.viewCountInt ?? v.viewCount ?? v.views),
      url: v.url || v.link || (id ? `https://www.youtube.com/watch?v=${id}` : undefined), caption: captionOf(v.title || v.name) || undefined,
    }
  })
  return finish('youtube', handle,
    c.title || c.name || fromVideo.channel?.title || fromVideo.channelName || fromVideo.channel?.name || handle,
    pickUrl(c.thumbnail) || pickUrl(c.avatar) || pickUrl(c.thumbnails) || pickUrl(fromVideo.channel?.thumbnail) || pickUrl(fromVideo.channel?.avatar),
    c.description,
    num(c.subscriberCountInt ?? c.subscriberCount ?? c.subscribers), posts,Array.isArray(c.links) ? c.links.map((l:any) => l?.url || l) : [])
}

/* ---------------------------------------------------------------- */

function tooMany(ip: string) {
  const now = Date.now()
  const arr = (hits.get(ip) || []).filter((t) => now - t < 10 * 60_000)
  arr.push(now)
  hits.set(ip, arr)
  return arr.length > 30
}

export async function GET(req: NextRequest) {
  const net = String(req.nextUrl.searchParams.get('net') || '') as Net
  // Le client envoie le dernier segment du lien, sans @ : un pseudo Instagram / TikTok / YouTube, ou le slug LinkedIn.
  const handle = String(req.nextUrl.searchParams.get('handle') || '').replace(/^@/, '').trim()
  if (!NETS.includes(net) || !HANDLE_RX.test(handle)) return NextResponse.json({ profile: null, reason: 'bad_request' }, { status: 400 })

  const ip = (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || 'local'
  if (tooMany(ip)) return NextResponse.json({ profile: null, reason: 'rate_limited' }, { status: 429 })

  // `warm=1` : le visiteur tape encore. On lit pour gagner du temps, sans notifier ni garder en base.
  const warm = req.nextUrl.searchParams.get('warm') === '1'
  const k = `${net}:${handle.toLowerCase()}`
  const hit = cache.get(k)
  // Lu pendant la frappe puis validé : on repasse par Render (déjà en mémoire là-bas, rapide) pour le garder en base et notifier.
  const confirmingWarm = !!hit?.warmOnly && !warm
  if (hit && Date.now() - hit.at < hit.ttl && !confirmingWarm) return NextResponse.json({ profile: hit.value, cached: true })

  let profile: Profile | null = null
  let reason: string | undefined
  // Une lecture déjà faite par Render dans les dernières heures ne renvoie pas de notification Slack.
  let upstreamCached = false
  let firstConfirm = false
  const key = process.env.SCRAPECREATORS_API_KEY || ''
  if (key) {
    try {
      profile = net === 'instagram' ? await instagram(handle, key)
        : net === 'linkedin' ? await linkedin(handle, key)
        : net === 'tiktok' ? await tiktok(handle, key)
        : await youtube(handle, key)
    } catch {
      profile = null
    }
  } else {
    // Render lit le profil pour nous. Il rend des URLs d'images brutes : on les fait passer par notre proxy.
    try {
      const r = await fetch(`${EMPIRE_API}/api/public/profile-preview?net=${net}&handle=${enc(handle)}${warm ? '&warm=1' : ''}`, {
        headers: { 'x-visitor-ip': ip }, signal: AbortSignal.timeout(25_000), cache: 'no-store',
      })
      if (r.status === 429) return NextResponse.json({ profile: null, reason: 'rate_limited' }, { status: 429 })
      const j = r.ok ? await r.json() : null
      profile = j?.profile ? proxify(j.profile as Profile) : null
      reason = j?.reason
      upstreamCached = j?.cached === true
      firstConfirm = j?.firstConfirm === true
    } catch {
      profile = null
      reason = 'upstream'
    }
  }
  cache.set(k, { at: Date.now(), ttl: profile ? TTL_OK : TTL_NULL, value: profile, warmOnly: warm })
  // Chaque compte saisi sur l'accueil part dans Slack, lu ou pas (Kevin, 11 décembre 2026). Jamais un compte déjà vu ces dernières heures,
  // jamais pendant la frappe : seulement quand le visiteur valide.
  const fresh = !upstreamCached || firstConfirm || (confirmingWarm && !profile)
  if (!warm && fresh && reason !== 'rate_limited' && reason !== 'bad_request') await notifySiteSlack(accountEvent(net, handle, profile, reason || 'not_found'))
  // Le profil peut venir du cache ou de Render : la silhouette grise ne passe jamais, la photo de Kevin reprend sa place.
  if (profile && isDefaultAvatar(profile.photo)) profile = { ...profile, photo: null }
  return NextResponse.json({ profile, reason: profile ? undefined : reason || 'not_found' })
}

/** Un profil rendu par Render (images brutes) → le même, images servies par /api/maquette/img. */
function proxify(p: Profile): Profile {
  return {
    ...p,
    photo: p.photo ? proxied(p.photo) ?? (p.photo.startsWith('/api/') ? p.photo : null) : null,
    posts: (p.posts || [])
      .map((x) => ({ ...x, thumb: proxied(x.thumb) ?? (x.thumb?.startsWith('/api/') || x.thumb?.startsWith('data:') ? x.thumb : (x.textOnly && x.caption ? textCard(x.caption, p.name) : '')) }))
      .filter((x) => x.thumb),
  }
}

/**
 * La vignette d'un post texte (LinkedIn sans image) : une carte blanche avec le début du texte, en SVG.
 * Les grilles de la maquette le montrent comme n'importe quel post.
 */
function textCard(caption: string, name: string): string {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const words = caption.replace(/\s+/g, ' ').trim().split(' ')
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 20) { if (cur) lines.push(cur); cur = w } else cur = (cur + ' ' + w).trim()
    if (lines.length === 7) break
  }
  if (lines.length < 7 && cur) lines.push(cur)
  if (lines.length === 7 && words.join(' ').length > lines.join(' ').length) lines[6] = lines[6].replace(/\s*\S*$/, '') + '…'
  const text = lines.map((l, i) => `<text x="28" y="${120 + i * 44}" font-size="${i === 0 ? 30 : 27}" font-weight="${i === 0 ? 700 : 500}" fill="#111">${esc(l)}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500"><rect width="400" height="500" fill="#fff"/><rect width="400" height="8" fill="#0a66c2"/><circle cx="46" cy="52" r="18" fill="#0a66c2"/><text x="74" y="60" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#111">${esc(name.slice(0, 22))}</text><g font-family="Arial, sans-serif">${text}</g><text x="28" y="470" font-family="Arial, sans-serif" font-size="18" fill="#666">Post LinkedIn</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
