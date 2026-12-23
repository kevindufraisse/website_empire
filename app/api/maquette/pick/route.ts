import { NextRequest, NextResponse } from 'next/server'
import { visitorHeaders } from '@/lib/site-api'

/**
 * Parmi les reels trouvés chez ses concurrents, ceux qui parlent vraiment de son sujet, avec une phrase sur ce que dit
 * chacun. C'est Render qui lit les vidéos et appelle le modèle (`POST /api/public/reel-pick`).
 * Render injoignable ou sans cette route : `{ picks: null, reason }` (le site garde alors son ancien choix).
 * Render a répondu : `{ picks: [...] }`, éventuellement vide (aucun reel dans le sujet).
 */

export const runtime = 'nodejs'
export const maxDuration = 60

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const HOST_RX = /^(?:[a-z0-9-]+\.)*(?:instagram\.com|tiktok\.com|youtube\.com|youtu\.be)$/i

/** titre et forme : l'idée de contenu tirée de ce reel (son avis dessus), quand Render l'a écrite. */
type Pick = { url: string; about: string; titre?: string; forme?: 'reagir' | 'post' | 'copier' }
const FORMES = ['reagir', 'post', 'copier'] as const
const cache = new Map<string, { at: number; value: Pick[] }>()
const hits = new Map<string, number[]>()

function ipOf(req: NextRequest) {
  return (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || req.headers.get('x-real-ip') || 'local'
}
function tooMany(ip: string) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000)
  list.push(now)
  hits.set(ip, list)
  return list.length > 12
}
const okUrl = (u: unknown) => {
  try { const x = new URL(String(u)); return x.protocol === 'https:' && HOST_RX.test(x.hostname) } catch { return false }
}
const str = (v: unknown, n: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n)

export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => ({}))) as { niche?: unknown; audience?: unknown; reels?: unknown }
  const niche = str(b.niche, 120)
  const audience = str(b.audience, 120)
  const reels = (Array.isArray(b.reels) ? b.reels : [])
    .map((r) => ({ url: str((r as Record<string, unknown>)?.url, 300), caption: str((r as Record<string, unknown>)?.caption, 400), author: str((r as Record<string, unknown>)?.author, 60), views: Number((r as Record<string, unknown>)?.views) || 0 }))
    .filter((r) => okUrl(r.url))
    .slice(0, 6)
  if (!niche || !reels.length) return NextResponse.json({ picks: null, reason: 'bad_request' }, { status: 400 })
  const key = `${niche.toLowerCase()}|${reels.map((r) => r.url).join(',')}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < 24 * 3600 * 1000) return NextResponse.json({ picks: hit.value, cached: true })
  const ip = ipOf(req)
  if (tooMany(ip)) return NextResponse.json({ picks: null, reason: 'rate_limited' }, { status: 429 })
  try {
    const r = await fetch(`${EMPIRE_API}/api/public/reel-pick`, { method: 'POST', headers: { 'content-type': 'application/json', ...visitorHeaders(ip) }, body: JSON.stringify({ niche, audience, reels }), signal: AbortSignal.timeout(55_000), cache: 'no-store' })
    const j = (await r.json().catch(() => null)) as { picks?: unknown; reason?: string } | null
    // Pas de réponse lisible, ou une panne du modèle : on ne sait pas trier, le site garde son ancien choix.
    if (!r.ok || !j || !Array.isArray(j.picks) || j.reason) return NextResponse.json({ picks: null, reason: j?.reason || `http_${r.status}` })
    const picks: Pick[] = j.picks
      .filter((x): x is Pick => !!x && okUrl((x as Pick).url) && typeof (x as Pick).about === 'string')
      .map((x) => {
        const titre = str(x.titre, 120)
        const forme = FORMES.find((f) => f === x.forme)
        return { url: x.url, about: str(x.about, 140), ...(titre.length >= 8 ? { titre } : {}), ...(forme ? { forme } : {}) }
      })
    cache.set(key, { at: Date.now(), value: picks })
    return NextResponse.json({ picks })
  } catch {
    return NextResponse.json({ picks: null, reason: 'unavailable' })
  }
}
