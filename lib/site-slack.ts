/**
 * Les notifications Slack du site (Kevin, 11 décembre 2026 : « toutes les inscriptions, toutes les personnes
 * qui mettent leur Instagram, LinkedIn, tout »).
 *
 * Même bot et même salon privé que les candidatures Légende (`ACADEMY_SLACK_BOT_TOKEN`, salon
 * `SITE_SLACK_CHANNEL`, sinon `LEGENDE_SLACK_CHANNEL`, sinon `ACADEMY_SLACK_CHANNEL`). Sans bot configuré,
 * le message part au webhook des leads (`CALLBACK_WEBHOOK_URL`, Make → Slack).
 * Jamais bloquant : une panne Slack ne casse pas la réponse au visiteur (3 s au plus).
 */

const MAKE_DEFAULT = 'https://hook.eu1.make.com/kte7swdmp4hvdqe06hnq43nv3h1w9qnt'

export type SiteEvent = {
  /** Une ligne courte : ce qui s'est passé. */
  title: string
  /** Les détails, une ligne chacun. */
  lines: string[]
  /** Pour le webhook Make : la nature de l'événement. */
  kind: 'account' | 'beta'
  fields?: Record<string, unknown>
}

async function postBot(token: string, channel: string, ev: SiteEvent) {
  const text = [`*${ev.title}*`, ...ev.lines].join('\n')
  const res = await fetch('https://slack.com/api/chat.postMessage', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ channel, text, unfurl_links: false, unfurl_media: false }),
    signal: AbortSignal.timeout(3000),
  })
  const j = await res.json().catch(() => null)
  if (!res.ok || j?.ok !== true) throw new Error(`slack ${res.status} ${j?.error || ''}`)
}

async function postMake(ev: SiteEvent) {
  const url = process.env.CALLBACK_WEBHOOK_URL || MAKE_DEFAULT
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ offer: 'empire', offerLabel: ev.kind === 'beta' ? 'BETA' : 'COMPTE', source: `website-home-${ev.kind}`, title: ev.title, message: ev.lines.join('\n'), timestamp: new Date().toISOString(), ...ev.fields }),
    signal: AbortSignal.timeout(3000),
  })
}

export async function notifySiteSlack(ev: SiteEvent): Promise<void> {
  const token = process.env.ACADEMY_SLACK_BOT_TOKEN
  const channel = process.env.SITE_SLACK_CHANNEL || process.env.LEGENDE_SLACK_CHANNEL || process.env.ACADEMY_SLACK_CHANNEL
  try {
    if (token && channel && /^[CG][A-Z0-9]{8,}$/.test(channel)) await postBot(token, channel, ev)
    else await postMake(ev)
  } catch (err) {
    console.error('[site-slack] notification non envoyée', err instanceof Error ? err.message : err)
  }
}

const NET_LABEL: Record<string, string> = { instagram: 'Instagram', linkedin: 'LinkedIn', tiktok: 'TikTok', youtube: 'YouTube' }
const PROFILE_URL: Record<string, (h: string) => string> = {
  instagram: (h) => `https://www.instagram.com/${h}/`,
  linkedin: (h) => `https://www.linkedin.com/in/${h}/`,
  tiktok: (h) => `https://www.tiktok.com/@${h}`,
  youtube: (h) => (/^UC[\w-]{22}$/.test(h) ? `https://www.youtube.com/channel/${h}` : `https://www.youtube.com/@${h}`),
}
const fr = (n: number) => n.toLocaleString('fr-FR').replace(/ /g, ' ')

/** Le message d'un compte saisi sur l'accueil, lu ou pas. */
export function accountEvent(net: string, handle: string, profile: { name?: string; followers?: number | null; posts?: { views?: number }[] } | null, reason?: string): SiteEvent {
  const label = NET_LABEL[net] || net
  const url = (PROFILE_URL[net] || ((h: string) => h))(handle)
  if (!profile) {
    return { kind: 'account', title: `Compte ${label} saisi sur l'accueil (pas lu)`, lines: [`@${handle} · ${url}`, `Raison : ${reason || 'introuvable'}`], fields: { net, handle, profileUrl: url, read: false } }
  }
  const views = (profile.posts || []).map((p) => p.views || 0)
  const best = views.length ? Math.max(...views) : 0
  return {
    kind: 'account',
    title: `Compte ${label} saisi sur l'accueil : ${profile.name || handle}`,
    lines: [
      `@${handle} · ${url}`,
      [profile.followers ? `${fr(profile.followers)} abonnés` : null, `${views.length} posts lus`, best ? `meilleur post ${fr(best)} vues` : null].filter(Boolean).join(' · '),
    ],
    fields: { net, handle, profileUrl: url, name: profile.name, followers: profile.followers, posts: views.length, bestViews: best, read: true },
  }
}
