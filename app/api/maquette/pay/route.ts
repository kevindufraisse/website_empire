import { NextRequest, NextResponse } from 'next/server'

/**
 * Les 3 offres du site (Kevin, 16 décembre 2026) : Idées en vues, Vues en abonnés, Abonnés en clients (499 ou 799).
 * Render crée la session Stripe (`POST /api/wa-setter/empire-pay`, offer=site_v2) ; on renvoie son URL,
 * la page y part directement. L'email et le @ viennent de la page : Stripe pré-remplit l'email, le @ porte les cadeaux.
 */
export const runtime = 'nodejs'
export const maxDuration = 30

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const OFFERS = new Set(['idees', 'vues', 'clients'])

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { offer?: unknown; tier?: unknown; email?: unknown; handle?: unknown; gift?: unknown; loom?: unknown; ref?: unknown }
  const offer = String(body.offer || '').toLowerCase()
  if (!OFFERS.has(offer)) return NextResponse.json({ error: 'Offre inconnue' }, { status: 400 })
  const tier = offer === 'clients' && Number(body.tier) === 799 ? 799 : undefined
  const str = (v: unknown, n: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined)
  const ip = (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || ''
  try {
    const r = await fetch(`${EMPIRE_API}/api/wa-setter/empire-pay`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(ip ? { 'x-forwarded-for': ip } : {}) },
      body: JSON.stringify({
        offer: 'site_v2', plan: offer, tier, period: 'monthly',
        email: str(body.email, 200), handle: str(body.handle, 60),
        gift: body.gift === true, loom: body.loom === true,
        ref: str(body.ref, 40),
      }),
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
