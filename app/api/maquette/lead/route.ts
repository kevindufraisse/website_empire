import { NextRequest, NextResponse } from 'next/server'
import { notifyLead } from '@/lib/lead-notify'
import { notifySiteSlack } from '@/lib/site-slack'

/**
 * L'email laissé dans la popup de l'accueil par quelqu'un qui veut tester un outil sans mettre de compte réseau.
 * Il part comme un lead Empire (Make → Slack, Folk) et dans le salon du bot. Jamais une erreur bloquante pour le visiteur.
 */
export const runtime = 'nodejs'

const EMAIL_RX = /^[^\s@]{1,64}@[^\s@]{1,190}\.[A-Za-z]{2,24}$/
const hits = new Map<string, number[]>()

export async function POST(req: NextRequest) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',').pop()?.trim() || 'local'
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60_000)
  list.push(now)
  hits.set(ip, list)
  if (list.length > 8) return NextResponse.json({ ok: false, reason: 'rate_limited' }, { status: 429 })
  const body = (await req.json().catch(() => ({}))) as { email?: unknown; feature?: unknown }
  const email = String(body.email || '').trim().toLowerCase()
  const feature = String(body.feature || '').replace(/[^\p{L}\p{N} '’-]/gu, '').slice(0, 60)
  if (!EMAIL_RX.test(email)) return NextResponse.json({ ok: false, reason: 'bad_email' }, { status: 400 })
  await Promise.allSettled([
    notifyLead({
      offer: 'empire',
      firstName: '',
      email,
      source: 'website-home-test',
      fields: { feature, message: `Email laissé sur l'accueil pour tester ${feature || 'un outil'} (sans compte réseau)` },
      noteLines: [feature ? `- **Outil testé:** ${feature}` : ''],
    }),
    notifySiteSlack({ kind: 'beta', title: `Email laissé sur l'accueil pour tester ${feature || 'un outil'}`, lines: [email, 'Sans compte réseau'], fields: { email, feature, source: 'accueil-test' } }),
  ])
  return NextResponse.json({ ok: true })
}
