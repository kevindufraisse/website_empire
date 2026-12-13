import { NextRequest, NextResponse } from 'next/server'

/**
 * Offre exclusive de l'accueil : -50 % les 2 premiers mois (Starter, Growth, Scale, mensuel).
 * Render crée la session Stripe (`POST /api/wa-setter/empire-pay`, offer=site50) ; on renvoie son URL,
 * la page y part directement : plus de détour par la page de paiement de l'app.
 */
export const runtime = 'nodejs'
export const maxDuration = 30

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const PLANS = new Set(['starter', 'growth', 'scale'])

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { plan?: unknown; ref?: unknown }
  const plan = String(body.plan || '').toLowerCase()
  if (!PLANS.has(plan)) return NextResponse.json({ error: 'Formule inconnue' }, { status: 400 })
  const ip = (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || ''
  try {
    const r = await fetch(`${EMPIRE_API}/api/wa-setter/empire-pay`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(ip ? { 'x-forwarded-for': ip } : {}) },
      body: JSON.stringify({ offer: 'site50', plan, period: 'monthly', ...(typeof body.ref === 'string' && body.ref ? { ref: body.ref.slice(0, 40) } : {}) }),
      signal: AbortSignal.timeout(25_000),
      cache: 'no-store',
    })
    const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string }
    if (!r.ok || !j.url || !/^https:\/\/checkout\.stripe\.com\//.test(j.url)) return NextResponse.json({ error: j.error || 'Paiement indisponible' }, { status: 502 })
    return NextResponse.json({ url: j.url })
  } catch {
    return NextResponse.json({ error: 'Paiement indisponible, réessaie dans un instant' }, { status: 502 })
  }
}
