import type { Metadata } from 'next'
import DiffusionClient from './DiffusionClient'

export const metadata: Metadata = {
  title: 'Diffusion : republier, surveiller, multi-réseaux | Empire Internet',
  description:
    'Republiez vos 30 derniers posts, surveillez ce qui marche chez vos concurrents, diffusez sur tous vos réseaux. Explorez la démo, connectez vos comptes pour lancer.',
  robots: { index: true, follow: true },
}

export default function DiffusionPage() {
  return <DiffusionClient />
}
