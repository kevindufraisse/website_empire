import { NextRequest, NextResponse } from 'next/server'

/**
 * Les reels qui percent sur un sujet (Instagram et TikTok du mois), pour les outils de la maquette.
 * C'est Render qui lit ScrapeCreators (`GET /api/public/viral-search`), la clé ne vit que là.
 * Les images repartent par /api/maquette/img. Rien d'exploitable : `{ reels: [], reason }`, jamais une erreur.
 */

export const runtime = 'nodejs'
export const maxDuration = 30

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const enc = encodeURIComponent
const proxied = (u: unknown): string | null => (typeof u === 'string' && /^https:\/\//.test(u) ? `/api/maquette/img?u=${enc(u)}` : null)

const cache = new Map<string, { at: number; value: unknown[] }>()
const hits = new Map<string, number[]>()

function ipOf(req: NextRequest) {
  return (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || req.headers.get('x-real-ip') || 'local'
}
function tooMany(ip: string) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000)
  list.push(now)
  hits.set(ip, list)
  return list.length > 20
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') || '').replace(/\s+/g, ' ').trim()
  const net = req.nextUrl.searchParams.get('net')
  if (q.length < 2 || q.length > 60) return NextResponse.json({ reels: [], reason: 'bad_query' }, { status: 400 })
  const netQ = net === 'instagram' || net === 'tiktok' ? `&net=${net}` : ''
  const ip = ipOf(req)
  if (tooMany(ip)) return NextResponse.json({ reels: [], reason: 'rate_limited' }, { status: 429 })
  const key = `${q.toLowerCase()}|${net || ''}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < 12 * 3600 * 1000) return NextResponse.json({ reels: hit.value, cached: true })
  try {
    const r = await fetch(`${EMPIRE_API}/api/public/viral-search?q=${enc(q)}${netQ}`, { headers: { 'x-visitor-ip': ip }, signal: AbortSignal.timeout(25_000), cache: 'no-store' })
    if (r.status === 429) return NextResponse.json({ reels: [], reason: 'rate_limited' }, { status: 429 })
    const j = (await r.json().catch(() => ({}))) as { reels?: Record<string, unknown>[]; reason?: string }
    const reels = (j.reels || [])
      .map((x) => ({ ...x, thumb: proxied(x.thumb) || '', authorPhoto: proxied(x.authorPhoto) }))
      .filter((x) => x.thumb)
      .slice(0, 12)
    if (reels.length) cache.set(key, { at: Date.now(), value: reels })
    return NextResponse.json({ reels, reason: reels.length ? undefined : j.reason || 'not_found' })
  } catch {
    return NextResponse.json({ reels: [], reason: 'unavailable' })
  }
}
