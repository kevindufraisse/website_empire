import TarifsClient from './TarifsClient'

export const metadata = {
  title: 'Tarifs Empire : Idées en vues, Vues en abonnés, Abonnés en clients | Empire Internet',
  description:
    'Idées en vues dès 29 € le premier mois, Vues en abonnés dès 99 € le premier mois, Abonnés en clients à 499 €. Trouve ce qui marche, publie partout et vends. Sans engagement.',
  robots: { index: true, follow: true },
}

export default function TarifsPage() {
  return <TarifsClient />
}
