import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'

/**
 * Offre exclusive de l'accueil : -50 % les 2 premiers mois (Starter, Growth, Scale, mensuel).
 * Render crée la session Stripe (`POST /api/wa-setter/empire-pay`, offer=site50) ; on renvoie son URL,
 * la page y part directement : plus de détour par la page de paiement de l'app.
 * Les 3 offres (Idées en vues, Vues en abonnés, Abonnés en clients) passent par offer=site_v2.
 */
export const runtime = 'nodejs'
export const maxDuration = 30

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
/**
 * Chemin fermé (22 décembre 2026) : `plan` sans `offer` ouvrait encore l'offre site50 (anciens packs, coupon moins 50 %),
 * que plus aucune page n'appelle (PayGate de gates.tsx n'est rendu nulle part). Il répond 410 ; les 3 offres
 * (`offer`) continuent de passer. Passer ce drapeau à false remet l'ancien chemin, gardé tel quel dessous.
 */
const ROUTE_FERMEE: boolean = true
const PLANS = new Set(['starter', 'growth', 'scale'])
const OFFERS_V2 = new Set(['idees', 'vues', 'clients'])
/**
 * Le clic d'affilié (cookie `empire_emp`, posé par graab.me) part avec le paiement : sans lui, la vente n'était
 * créditée à personne (audit du 17 décembre 2026). L'app ne garde que sa forme et vérifie que le clic existe.
 * Les UTM du visiteur suivent aussi, l'app les filtre selon son consentement (checkoutAttribution.cjs).
 */
function attribution(body: { attribution?: unknown }): Record<string, string> {
  const out: Record<string, string> = {}
  const raw = body.attribution && typeof body.attribution === 'object' && !Array.isArray(body.attribution) ? (body.attribution as Record<string, unknown>) : {}
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbc', 'fbp', 'source_url', 'marketing_consent']) {
    if (typeof raw[k] === 'string' && raw[k]) out[k] = (raw[k] as string).slice(0, 300)
  }
  let emp = ''
  try { emp = cookies().get('empire_emp')?.value ?? '' } catch { /* pas de cookie */ }
  if (!/^EMP_[A-Za-z0-9_-]{4,150}$/.test(emp) && typeof raw.emp === 'string') emp = raw.emp
  if (/^EMP_[A-Za-z0-9_-]{4,150}$/.test(emp)) out.emp = emp
  return out
}
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { plan?: unknown; ref?: unknown; offer?: unknown; tier?: unknown; email?: unknown; handle?: unknown; gift?: unknown; loom?: unknown; take?: unknown; attribution?: unknown }
  const offer = String(body.offer || '').toLowerCase()
  const plan = String(body.plan || '').toLowerCase()
  const v2 = OFFERS_V2.has(offer)
  if (!v2 && ROUTE_FERMEE) return NextResponse.json({ error: "Cette page de paiement n'existe plus. Les offres sont sur /tarifs." }, { status: 410 })
  if (!v2 && !PLANS.has(plan)) return NextResponse.json({ error: 'Formule inconnue' }, { status: 400 })
  const payload = v2
    ? { offer: 'site_v2', plan: offer, tier: offer === 'clients' && Number(body.tier) === 799 ? 799 : undefined, period: 'monthly', email: clean(body.email, 200) || undefined, handle: clean(body.handle, 60) || undefined, gift: body.gift === true, loom: body.loom === true, take: typeof body.take === 'string' && /^[A-Za-z0-9_-]{22,40}$/.test(body.take) ? body.take : undefined }
    : { offer: 'site50', plan, period: 'monthly' }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || ''
  try {
    const r = await fetch(`${EMPIRE_API}/api/wa-setter/empire-pay`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(ip ? { 'x-forwarded-for': ip } : {}) },
      body: JSON.stringify({ ...payload, attribution: attribution(body), ...(typeof body.ref === 'string' && body.ref ? { ref: body.ref.slice(0, 40) } : {}) }),
      signal: AbortSignal.timeout(25_000),
      cache: 'no-store',
    })
    const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string }
    if (!r.ok || !j.url || !/^https:\/\/checkout\.stripe\.com\//.test(j.url)) {
      // 409 : déjà abonné ou déjà payé. La page affiche la raison, ce n'est pas une panne.
      return NextResponse.json({ error: j.error || 'Paiement indisponible' }, { status: r.status === 409 ? 409 : 502 })
    }
    return NextResponse.json({ url: j.url })
  } catch {
    return NextResponse.json({ error: 'Paiement indisponible, réessaie dans un instant' }, { status: 502 })
  }
}
