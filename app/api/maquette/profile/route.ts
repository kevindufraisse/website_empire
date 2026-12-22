import { NextRequest, NextResponse } from 'next/server'
import { alertBudget, visitorHeaders } from '@/lib/site-api'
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

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const NETS: Net[] = ['instagram', 'linkedin', 'tiktok', 'youtube']
const HANDLE_RX = /^[A-Za-z0-9._\-]{1,60}$/
const TTL_OK = 24 * 3600 * 1000
const TTL_NULL = 3600 * 1000

/** `warmOnly` : lu pendant la frappe, pas encore validé par le visiteur (ni gardé en base, ni notifié). */
const cache = new Map<string, { at: number; ttl: number; value: Profile | null; warmOnly?: boolean }>()
const hits = new Map<string, number[]>() // IP → instants des appels (30 par 10 min)

const enc = encodeURIComponent

const proxied = (u: unknown): string | null => (typeof u === 'string' && /^https:\/\//.test(u) ? `/api/maquette/img?u=${enc(u)}` : null)
const pickUrl = (v: unknown): string | null => {
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return pickUrl(v[0])
  if (v && typeof v === 'object') { const o = v as Record<string, unknown>; return pickUrl(o.url ?? o.url_list ?? o.high ?? o.medium ?? o.default) }
  return null
}


// Conserver la chronologie de tout le lot, avant le tri des vignettes par vues.
// On ne transforme ni une date relative ni la date du scan en date de publication.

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
  // Toujours par Render : c'est lui qui tient le plafond de dépense. Aucun appel payant ne part d'ici.
    // Render lit le profil pour nous. Il rend des URLs d'images brutes : on les fait passer par notre proxy.
    try {
      const r = await fetch(`${EMPIRE_API}/api/public/profile-preview?net=${net}&handle=${enc(handle)}${warm ? '&warm=1' : ''}`, {
        headers: visitorHeaders(ip), signal: AbortSignal.timeout(25_000), cache: 'no-store',
      })
      if (r.status === 429) return NextResponse.json({ profile: null, reason: 'rate_limited' }, { status: 429 })
      const j = r.ok || r.status === 503 ? await r.json().catch(() => null) : null
      profile = j?.profile ? proxify(j.profile as Profile) : null
      reason = j?.reason
      upstreamCached = j?.cached === true
      firstConfirm = j?.firstConfirm === true
    } catch {
      profile = null
      reason = 'upstream'
    }
  if (!profile && reason === 'daily_cap') {
    await alertBudget(reason)
    return NextResponse.json({ profile: null, reason }, { status: 503 })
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
