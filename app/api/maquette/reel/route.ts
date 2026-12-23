import { NextRequest, NextResponse } from 'next/server'
import { visitorHeaders } from '@/lib/site-api'

/**
 * Un reel (Instagram, TikTok, YouTube) lu à partir de son lien, pour les outils de la maquette :
 * vignette, vues, légende, auteur. C'est Render qui lit ScrapeCreators (`GET /api/public/reel-preview`),
 * la clé ne vit que là. Les images repartent par /api/maquette/img (les CDN refusent le hotlink).
 * Rien d'exploitable : `{ reel: null, reason }`, jamais une erreur.
 */

export const runtime = 'nodejs'
export const maxDuration = 30

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const HOST_RX = /^(?:[a-z0-9-]+\.)*(?:instagram\.com|tiktok\.com|youtube\.com|youtu\.be)$/i
const enc = encodeURIComponent
const proxied = (u: unknown): string | null => (typeof u === 'string' && /^https:\/\//.test(u) ? `/api/maquette/img?u=${enc(u)}` : null)

const cache = new Map<string, { at: number; ttl: number; value: unknown }>()
const hits = new Map<string, number[]>()

function ipOf(req: NextRequest) {
  return (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || req.headers.get('x-real-ip') || 'local'
}
function tooMany(ip: string) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000)
  list.push(now)
  hits.set(ip, list)
  return list.length > 30
}

export async function GET(req: NextRequest) {
  const raw = (req.nextUrl.searchParams.get('url') || '').trim()
  let url: URL | null = null
  try { url = new URL(raw) } catch { url = null }
  if (!url || url.protocol !== 'https:' || !HOST_RX.test(url.hostname)) return NextResponse.json({ reel: null, reason: 'bad_url' }, { status: 400 })
  const ip = ipOf(req)
  if (tooMany(ip)) return NextResponse.json({ reel: null, reason: 'rate_limited' }, { status: 429 })
  const key = url.href
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < hit.ttl) return NextResponse.json({ reel: hit.value, cached: true })
  try {
    const r = await fetch(`${EMPIRE_API}/api/public/reel-preview?url=${enc(url.href)}`, { headers: visitorHeaders(ip), signal: AbortSignal.timeout(25_000), cache: 'no-store' })
    if (r.status === 429) return NextResponse.json({ reel: null, reason: 'rate_limited' }, { status: 429 })
    const j = (await r.json().catch(() => ({}))) as { reel?: Record<string, unknown> | null; reason?: string }
    const reel = j.reel ? { ...j.reel, thumb: proxied(j.reel.thumb) || '', authorPhoto: proxied(j.reel.authorPhoto) } : null
    cache.set(key, { at: Date.now(), ttl: reel ? 24 * 3600 * 1000 : 3600 * 1000, value: reel })
    return NextResponse.json({ reel, reason: reel ? undefined : j.reason || 'not_found' })
  } catch {
    return NextResponse.json({ reel: null, reason: 'unavailable' })
  }
}
