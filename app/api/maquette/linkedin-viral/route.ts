import { NextRequest, NextResponse } from 'next/server'
import { visitorHeaders } from '@/lib/site-api'

/**
 * Les posts LinkedIn qui marchent sur un sujet, pour la carte « Reprends ce post LinkedIn » d'un compte LinkedIn
 * (Kevin, 17 décembre 2026). C'est Render qui lit ScrapeCreators (`GET /api/public/linkedin-search`), la clé ne vit que là.
 * Les images repartent par /api/maquette/img. Rien d'exploitable : `{ posts: [], reason }`, jamais une erreur.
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
  return list.length > 10
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') || '').replace(/\s+/g, ' ').trim()
  if (q.length < 2 || q.length > 60) return NextResponse.json({ posts: [], reason: 'bad_query' }, { status: 400 })
  const key = q.toLowerCase()
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < 12 * 3600 * 1000) return NextResponse.json({ posts: hit.value, cached: true })
  const ip = ipOf(req)
  if (tooMany(ip)) return NextResponse.json({ posts: [], reason: 'rate_limited' }, { status: 429 })
  try {
    const r = await fetch(`${EMPIRE_API}/api/public/linkedin-search?q=${enc(q)}`, { headers: visitorHeaders(ip), signal: AbortSignal.timeout(25_000), cache: 'no-store' })
    if (r.status === 429) return NextResponse.json({ posts: [], reason: 'rate_limited' }, { status: 429 })
    const j = (await r.json().catch(() => ({}))) as { posts?: Record<string, unknown>[]; reason?: string }
    const posts = (j.posts || []).map((x) => ({ ...x, authorPhoto: proxied(x.authorPhoto), image: proxied(x.image) })).slice(0, 6)
    if (posts.length) cache.set(key, { at: Date.now(), value: posts })
    return NextResponse.json({ posts, reason: posts.length ? undefined : j.reason || 'not_found' })
  } catch {
    return NextResponse.json({ posts: [], reason: 'unavailable' })
  }
}
