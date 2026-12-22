import { NextRequest, NextResponse } from 'next/server'
import { visitorHeaders } from '@/lib/site-api'

/**
 * Le reel d'un concurrent refait dans les 4 formats d'Empire (classement, devine, pour ou contre, questions),
 * avec des titres écrits par Empire. C'est Render qui lit le reel et appelle le modèle (`GET /api/public/reel-remakes`).
 * Rien d'exploitable : `{ remakes: [], reason }`, jamais une erreur.
 */

export const runtime = 'nodejs'
export const maxDuration = 60

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const HOST_RX = /^(?:[a-z0-9-]+\.)*(?:instagram\.com|tiktok\.com|youtube\.com|youtu\.be)$/i
const enc = encodeURIComponent

type Remake = { format: string; title: string; items: string[]; hook: string }
const cache = new Map<string, { at: number; value: Remake[] }>()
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

export async function GET(req: NextRequest) {
  const raw = (req.nextUrl.searchParams.get('url') || '').trim()
  const niche = (req.nextUrl.searchParams.get('niche') || '').replace(/\s+/g, ' ').trim().slice(0, 80)
  let url: URL | null = null
  try { url = new URL(raw) } catch { url = null }
  if (!url || url.protocol !== 'https:' || !HOST_RX.test(url.hostname)) return NextResponse.json({ remakes: [], reason: 'bad_url' }, { status: 400 })
  const key = `${url.href}|${niche.toLowerCase()}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < 24 * 3600 * 1000) return NextResponse.json({ remakes: hit.value, cached: true })
  const ip = ipOf(req)
  if (tooMany(ip)) return NextResponse.json({ remakes: [], reason: 'rate_limited' }, { status: 429 })
  try {
    const r = await fetch(`${EMPIRE_API}/api/public/reel-remakes?url=${enc(url.href)}${niche ? `&niche=${enc(niche)}` : ''}`, { headers: visitorHeaders(ip), signal: AbortSignal.timeout(55_000), cache: 'no-store' })
    if (r.status === 429) return NextResponse.json({ remakes: [], reason: 'rate_limited' }, { status: 429 })
    const j = (await r.json().catch(() => ({}))) as { remakes?: unknown; reason?: string }
    const remakes: Remake[] = Array.isArray(j.remakes)
      ? j.remakes.filter((x): x is Remake => !!x && typeof (x as Remake).title === 'string' && Array.isArray((x as Remake).items)).slice(0, 4)
      : []
    if (remakes.length) cache.set(key, { at: Date.now(), value: remakes })
    return NextResponse.json({ remakes, reason: remakes.length ? undefined : j.reason || 'empty' })
  } catch {
    return NextResponse.json({ remakes: [], reason: 'unavailable' })
  }
}
