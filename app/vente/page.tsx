import type { Metadata } from 'next'
import VenteClient from './VenteClient'

export const metadata: Metadata = {
  title: 'Vente : DM de bienvenue, deeplinks, commentaires auto | Empire Internet',
  description:
    'Dites bonjour aux nouveaux abonnés, créez des liens trackés, programmez commentaires et ventes. Explorez l’aperçu, activez sur votre compte en vous inscrivant.',
  robots: { index: true, follow: true },
}

export default function VentePage() {
  return <VenteClient />
}
