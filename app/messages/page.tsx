import type { Metadata } from 'next'
import MessagesClient from './MessagesClient'

export const metadata: Metadata = {
  title: 'Messages : vocaux, Reels, posts LinkedIn | Empire Internet',
  description:
    'Envoyez vos idées en vocal, Reel ou post LinkedIn. Empire les transforme en contenus prêts à publier. Explorez sans compte, inscrivez-vous pour envoyer depuis vos réseaux.',
  robots: { index: true, follow: true },
}

export default function MessagesPage() {
  return <MessagesClient />
}
