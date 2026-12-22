import { NextRequest, NextResponse } from 'next/server'
import { visitorHeaders } from '@/lib/site-api'

/**
 * Le transcript d'un reel (Instagram, TikTok, YouTube) : ce que dit le reel d'un concurrent que le visiteur
 * choisit de refaire ou de cloner. C'est Render qui lit ScrapeCreators (`GET /api/public/reel-transcript`),
 * la clé ne vit que là. Rien d'exploitable : `{ lines: [], reason }`, jamais une erreur.
 */

export const runtime = 'nodejs'
export const maxDuration = 35

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const HOST_RX = /^(?:[a-z0-9-]+\.)*(?:instagram\.com|tiktok\.com|youtube\.com|youtu\.be)$/i
const enc = encodeURIComponent

type Line = { start: number; text: string }
const cache = new Map<string, { at: number; ttl: number; value: Line[] }>()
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
  const raw = (req.nextUrl.searchParams.get('url') || '').trim()
  let url: URL | null = null
  try { url = new URL(raw) } catch { url = null }
  if (!url || url.protocol !== 'https:' || !HOST_RX.test(url.hostname)) return NextResponse.json({ lines: [], reason: 'bad_url' }, { status: 400 })
  const ip = ipOf(req)
  if (tooMany(ip)) return NextResponse.json({ lines: [], reason: 'rate_limited' }, { status: 429 })
  const key = url.href
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < hit.ttl) return NextResponse.json({ lines: hit.value, cached: true })
  try {
    const r = await fetch(`${EMPIRE_API}/api/public/reel-transcript?url=${enc(url.href)}`, { headers: visitorHeaders(ip), signal: AbortSignal.timeout(32_000), cache: 'no-store' })
    if (r.status === 429) return NextResponse.json({ lines: [], reason: 'rate_limited' }, { status: 429 })
    const j = (await r.json().catch(() => ({}))) as { lines?: unknown; reason?: string }
    const lines: Line[] = Array.isArray(j.lines)
      ? j.lines.filter((l): l is Line => !!l && typeof (l as Line).text === 'string').slice(0, 60).map((l) => ({ start: Number(l.start) || 0, text: String(l.text).slice(0, 300) }))
      : []
    cache.set(key, { at: Date.now(), ttl: lines.length ? 24 * 3600 * 1000 : 3600 * 1000, value: lines })
    return NextResponse.json({ lines, reason: lines.length ? undefined : j.reason || 'no_speech' })
  } catch {
    return NextResponse.json({ lines: [], reason: 'unavailable' })
  }
}
