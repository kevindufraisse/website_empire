import { WEBINAR_CLOSED } from '@/lib/webinar'
import WebinarClosed from '../WebinarClosed'
import WebinarMerciClient from './WebinarMerciClient'

export const metadata = {
  title: WEBINAR_CLOSED ? 'Webinar terminé | Empire Internet' : 'Place réservée - Webinar Empire Internet',
  description: WEBINAR_CLOSED ? 'Ce webinar a eu lieu le 18 juin 2026.' : 'Ta place pour le webinar est confirmée. Rendez-vous le 18 juin à 19h en live.',
  robots: { index: false, follow: false },
}

export default function WebinarMerciPage() {
  return WEBINAR_CLOSED ? <WebinarClosed /> : <WebinarMerciClient />
}
