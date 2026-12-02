import FormatsClient from './FormatsClient'

export const metadata = {
  title: 'Formats : FAQ, tier list, Flou → Net, Reel viral | Empire Internet',
  description:
    'Choisissez un format Empire (FAQ, tier list, Flou → Net, réaction à un viral), voyez l’aperçu, puis créez-le avec vos idées en vous inscrivant.',
  robots: { index: true, follow: true },
}

export default function FormatsPage() {
  return <FormatsClient />
}
