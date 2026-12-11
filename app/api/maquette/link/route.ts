import { NextRequest, NextResponse } from 'next/server'

/**
 * Le vrai lien graab.me de la maquette, sans compte : relais vers la route d'essai de l'onboarding d'Empire (Render),
 * la même que l'onboarding guidé (`POST /api/onboarding/guest-link`, lien `go-g…` non rattaché, effacé après 48 h).
 * GET vérifie qu'un clic de test est arrivé (`?slug&claim&token`) : chaque ouverture du lien porte un jeton à elle.
 * Limite ici : 10 liens par IP et par heure (Render en a une à lui, par IP).
 */

export const runtime = 'nodejs'
export const maxDuration = 20

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const hits = new Map<string, number[]>()

function ipOf(req: NextRequest) {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local'
}
function rateOk(ip: string) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600_000)
  if (list.length >= 10) { hits.set(ip, list); return false }
  list.push(now); hits.set(ip, list)
  return true
}

export async function POST(req: NextRequest) {
  const ip = ipOf(req)
  if (!rateOk(ip)) return NextResponse.json({ error: 'Trop de liens créés. Réessaie dans une heure.' }, { status: 429 })
  let url = ''
  try { url = String((await req.json())?.url || '').trim().slice(0, 500) } catch { /* corps illisible */ }
  if (!url) return NextResponse.json({ error: 'Colle l’adresse de ta page.' }, { status: 400 })
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`
  try {
    const r = await fetch(`${EMPIRE_API}/api/onboarding/guest-link`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(15_000),
      cache: 'no-store',
    })
    const j = await r.json().catch(() => ({}))
    return NextResponse.json(j, { status: r.status, headers: { 'cache-control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Le serveur ne répond pas. Réessaie dans un instant.' }, { status: 502 })
  }
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const slug = sp.get('slug') || ''
  const claim = sp.get('claim') || ''
  const token = sp.get('token') || ''
  if (!/^go-g[a-f0-9]{12}$/.test(slug) || !/^[a-f0-9]{64}$/.test(claim) || !/^[a-f0-9]{32}$/.test(token)) {
    return NextResponse.json({ error: 'Test invalide.' }, { status: 400 })
  }
  try {
    const r = await fetch(`${EMPIRE_API}/api/onboarding/guest-link/test?slug=${slug}&claim=${claim}&token=${token}`, { signal: AbortSignal.timeout(10_000), cache: 'no-store' })
    const j = await r.json().catch(() => ({}))
    return NextResponse.json(j, { status: r.status, headers: { 'cache-control': 'no-store' } })
  } catch {
    return NextResponse.json({ recorded: false }, { status: 200 })
  }
}
