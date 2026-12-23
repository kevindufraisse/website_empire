import { WEBINAR_CLOSED } from '@/lib/webinar'
import WebinarClient from './WebinarClient'
import WebinarClosed from './WebinarClosed'

const OPEN_METADATA = {
  title: 'Créer une armée de fans qui achètent TOUS tes produits - Webinar gratuit | Empire Internet',
  description: 'On décortique les méthodes des plus grandes personnalités du web et comment les appliquer à ton business. Webinar gratuit le 18 juin à 19h.',
  robots: { index: true, follow: true },
}

export const metadata = WEBINAR_CLOSED
  ? {
      title: 'Webinar terminé | Empire Internet',
      description: 'Ce webinar a eu lieu le 18 juin 2026. Les inscriptions sont fermées.',
      robots: { index: false, follow: true },
    }
  : OPEN_METADATA

export default function WebinarPage() {
  return WEBINAR_CLOSED ? <WebinarClosed /> : <WebinarClient />
}
