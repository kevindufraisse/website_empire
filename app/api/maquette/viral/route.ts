import { NextRequest, NextResponse } from 'next/server'
import { visitorHeaders } from '@/lib/site-api'

/**
 * Les reels qui percent sur un sujet, pour les outils de la maquette. Instagram d'abord ; TikTok seulement si Instagram
 * ne rend rien (Kevin, 17 décembre 2026 : « privilégie vraiment Instagram, TikTok parfois t'as vraiment de la merde »).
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

type One = { reels: unknown[]; reason?: string; cached?: boolean; status?: number }

async function oneNet(q: string, net: string | null, ip: string): Promise<One> {
  if (q.length < 2 || q.length > 60) return { reels: [], reason: 'bad_query', status: 400 }
  const netQ = net === 'instagram' || net === 'tiktok' ? `&net=${net}` : ''
  const key = `${q.toLowerCase()}|${net || ''}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < 12 * 3600 * 1000) return { reels: hit.value, cached: true }
  if (tooMany(ip)) return { reels: [], reason: 'rate_limited', status: 429 }
  try {
    const r = await fetch(`${EMPIRE_API}/api/public/viral-search?q=${enc(q)}${netQ}`, { headers: visitorHeaders(ip), signal: AbortSignal.timeout(25_000), cache: 'no-store' })
    if (r.status === 429) return { reels: [], reason: 'rate_limited', status: 429 }
    const j = (await r.json().catch(() => ({}))) as { reels?: Record<string, unknown>[]; reason?: string }
    const reels = (j.reels || [])
      .map((x) => ({ ...x, thumb: proxied(x.thumb) || '', authorPhoto: proxied(x.authorPhoto) }))
      .filter((x) => x.thumb)
      .slice(0, 12)
    if (reels.length) cache.set(key, { at: Date.now(), value: reels })
    return { reels, reason: reels.length ? undefined : j.reason || 'not_found' }
  } catch {
    return { reels: [], reason: 'unavailable' }
  }
}

/** Sans réseau demandé : Instagram, puis TikTok en secours seulement si Instagram ne trouve rien. */
async function one(q: string, net: string | null, ip: string): Promise<One> {
  if (net) return oneNet(q, net, ip)
  const ig = await oneNet(q, 'instagram', ip)
  if (ig.reels.length || ig.status) return ig
  const tt = await oneNet(q, 'tiktok', ip)
  return tt.reels.length ? tt : ig
}

/**
 * `?q=…` : une recherche. `?q=a&q=b&q=c` (3 au plus) : plusieurs recherches en une seule requête, rendues dans `lists`.
 * Le navigateur n'ouvre que 6 connexions par site en HTTP/1.1 : trois recherches longues en parallèle bloquaient les images.
 */
export async function GET(req: NextRequest) {
  const qs = req.nextUrl.searchParams.getAll('q').map((q) => q.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const net = req.nextUrl.searchParams.get('net')
  const ip = ipOf(req)
  if (qs.length > 1) {
    const lists = await Promise.all(qs.slice(0, 3).map((q) => one(q, net, ip)))
    return NextResponse.json({ lists: lists.map((x) => x.reels) })
  }
  const r = await one(qs[0] || '', net, ip)
  return NextResponse.json({ reels: r.reels, reason: r.reason, cached: r.cached }, { status: r.status || 200 })
}
