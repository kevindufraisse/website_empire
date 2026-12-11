import { NextRequest, NextResponse } from 'next/server'
import { notifySiteSlack } from '@/lib/site-slack'
import { createOrUpdateContact, addTagToContact, ValidationError } from '@/lib/systemeio'

export const runtime = 'nodejs'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const WHATSAPP_INVITE =
  'https://chat.whatsapp.com/LWopp6vuqCaHzu0k3aTWzU'
const COMMUNITY_TAG_ID = 2173710

async function tagInSysteme(email: string, locale: string): Promise<number> {
  if (!process.env.SYSTEMEIO_API_KEY) {
    throw new Error('Systeme.io non configuré')
  }
  const contact = await createOrUpdateContact({ email, locale })
  const tagId = Number(process.env.SYSTEMEIO_TAG_COMMUNITY) || COMMUNITY_TAG_ID
  await addTagToContact(contact.id, tagId)
  return contact.id
}

export async function POST(req: NextRequest) {
  let body: { email?: string; company?: string; lang?: string; source?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (String(body.company || '').trim()) {
    return NextResponse.json({ success: true, inviteUrl: WHATSAPP_INVITE })
  }

  const email = String(body.email || '').trim().toLowerCase()
  const lang = body.lang === 'en' ? 'en' : 'fr'
  const isEn = lang === 'en'

  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: isEn ? 'Invalid email' : 'Email invalide' },
      { status: 400 },
    )
  }

  let contactId: number
  try {
    contactId = await tagInSysteme(email, lang)
  } catch (err) {
    if (err instanceof ValidationError) {
      console.warn('[community-join] systemeio validation', err.message)
      return NextResponse.json(
        { error: isEn ? 'Check your email.' : 'Vérifie ton email.' },
        { status: 400 },
      )
    }
    console.error('[community-join] systemeio', err)
    return NextResponse.json(
      { error: isEn ? 'Could not save your email. Try again.' : 'Impossible d’enregistrer ton email. Réessaie.' },
      { status: 503 },
    )
  }

  // Chaque inscription part dans Slack (Kevin, 11 décembre 2026 : « toutes les inscriptions »).
  const source = String(body.source || '').slice(0, 40) || 'communauté'
  await notifySiteSlack({ kind: 'beta', title: `Inscription ${source === 'accueil' ? 'à la bêta Empire Community (accueil)' : `communauté (${source})`}`, lines: [email], fields: { email, source } })

  return NextResponse.json({
    success: true,
    contactId,
    invited: true,
    inviteUrl: WHATSAPP_INVITE,
  })
}
