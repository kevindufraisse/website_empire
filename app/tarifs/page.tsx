import TarifsClient from './TarifsClient'
import { PreviewProvider } from '../maquette-v5/firstProject'
import TarifsOffres from './TarifsOffres'

/**
 * Kevin, 17 décembre 2026 : /tarifs montrait encore Starter, Growth, Scale et l'essai gratuit, et Google la remonte.
 * Elle montre maintenant les 3 offres du site. L'ancienne page reste en place : passer ce drapeau à true la remet.
 */
const ANCIENNE_PAGE = false

export const metadata = {
  title: 'Tarifs Empire : Idées en vues, Vues en abonnés, Abonnés en clients | Empire Internet',
  description:
    'Idées en vues 49 € par mois. Vues en abonnés 99 € le premier mois, puis 199 € par mois. Abonnés en clients 499 € ou 799 € par mois. Sans engagement.',
  alternates: { canonical: '/tarifs' },
  robots: { index: true, follow: true },
}

export default function TarifsPage() {
  if (ANCIENNE_PAGE) return <TarifsClient />
  if (process.env.NODE_ENV === 'development') return <PreviewProvider><TarifsOffres /></PreviewProvider>
  return <TarifsOffres />
}
