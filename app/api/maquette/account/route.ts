import { NextRequest, NextResponse } from 'next/server'

/**
 * L'email de l'analyse crée son compte Empire et renvoie le lien qui l'ouvre dans l'app, connecté (Kevin, 16 décembre 2026).
 * Un email qui a déjà un compte ne connecte jamais : il renvoie vers la page de connexion de l'app.
 * Si l'app ne répond pas (route pas encore en ligne, panne), le site garde son comportement d'avant : l'analyse s'ouvre sur place.
 */
export const runtime = 'nodejs'

const EMPIRE_API = (process.env.EMPIRE_API_URL || 'https://empire-tracking.onrender.com').replace(/\/$/, '')
const EMAIL_RX = /^[^\s@]{1,64}@[^\s@]{1,190}\.[A-Za-z]{2,24}$/

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { email?: unknown; handle?: unknown; analysis?: unknown }
  const email = String(body.email || '').trim().toLowerCase()
  const handle = String(body.handle || '').replace(/^@/, '').replace(/[^\w.-]/g, '').slice(0, 40)
  if (!EMAIL_RX.test(email)) return NextResponse.json({ ok: false, reason: 'bad_email' }, { status: 400 })
  const ip = (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || ''
  try {
    const r = await fetch(`${EMPIRE_API}/api/public/site-account`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(ip ? { 'x-forwarded-for': ip } : {}) },
      // Le résumé est nettoyé et borné par l'app (siteAccount.cjs) ; ici on refuse juste l'énorme.
      body: JSON.stringify({ email, handle, analysis: JSON.stringify(body.analysis ?? null).length < 80_000 ? body.analysis : null }),
      signal: AbortSignal.timeout(12_000),
      cache: 'no-store',
    })
    const j = (await r.json().catch(() => ({}))) as { url?: unknown; exists?: unknown; login?: unknown }
    if (r.ok && typeof j.url === 'string' && j.url.startsWith('http')) return NextResponse.json({ ok: true, url: j.url })
    if (r.ok && j.exists && typeof j.login === 'string') return NextResponse.json({ ok: true, exists: true, login: j.login })
    return NextResponse.json({ ok: false, reason: 'unavailable' })
  } catch {
    return NextResponse.json({ ok: false, reason: 'unavailable' })
  }
}
