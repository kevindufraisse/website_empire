import VslClient from './VslClient'

export const metadata = {
  title: 'Dans 30 jours, tout ton marché te connaîtra après avoir regardé cette vidéo | Empire Internet',
  description:
    'Le système des entrepreneurs à 7 chiffres par an, en vidéo. Ensuite, fais analyser ton compte ou réserve un appel.',
  robots: { index: true, follow: true },
}

export default function VslPage() {
  return <VslClient />
}
