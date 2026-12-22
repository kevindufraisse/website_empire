import { NextRequest, NextResponse } from 'next/server'
import { visitorHeaders } from '@/lib/site-api'

/**
 * L'analyse rapide du compte : sa niche et de quoi chercher ses concurrents (Render, `/api/public/profile-niche`).
 * Elle arrive avant l'analyse complète, pour que la recherche des concurrents parte plus tôt.
 * Jamais une erreur : `{ niche: null, reason }`.
 */

export const runtime = 'nodejs'
export const maxDuration = 60

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const NETS = ['instagram', 'linkedin', 'tiktok', 'youtube']
const HANDLE_RX = /^[A-Za-z0-9._\-]{1,60}$/
const POST_RX = /^[A-Za-z0-9._:\/\-]{1,200}$/

const cache = new Map<string, { at: number; value: unknown }>()
const hits = new Map<string, number[]>()

function ipOf(req: NextRequest) {
  return (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || req.headers.get('x-real-ip') || 'local'
}
function tooMany(ip: string) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000)
  list.push(now)
  hits.set(ip, list)
  return list.length > 15
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const net = String(sp.get('net') || '')
  const handle = String(sp.get('handle') || '').replace(/^@/, '').trim()
  if (!NETS.includes(net) || !HANDLE_RX.test(handle)) return NextResponse.json({ niche: null, reason: 'bad_request' }, { status: 400 })
  const key = `n1:${net}:${handle.toLowerCase()}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < 24 * 3600 * 1000) return NextResponse.json(hit.value)
  const ip = ipOf(req)
  if (tooMany(ip)) return NextResponse.json({ niche: null, reason: 'rate_limited' }, { status: 429 })
  try {
    const r = await fetch(`${EMPIRE_API}/api/public/profile-niche?net=${net}&handle=${encodeURIComponent(handle)}`, {
      headers: visitorHeaders(ip), signal: AbortSignal.timeout(40_000), cache: 'no-store',
    })
    const j = (await r.json().catch(() => ({}))) as { niche?: unknown; reason?: string }
    const body = { niche: j.niche ?? null, reason: j.niche ? undefined : j.reason || (r.ok ? 'empty' : `upstream_${r.status}`) }
    if (j.niche) cache.set(key, { at: Date.now(), value: body })
    return NextResponse.json(body)
  } catch {
    return NextResponse.json({ niche: null, reason: 'upstream' })
  }
}
