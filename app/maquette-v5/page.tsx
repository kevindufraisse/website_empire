import V5Client from './V5Client'

export const metadata = {
  title: 'Maquette v5 · une scène, trois onglets | Empire Internet',
  robots: { index: false, follow: false },
}

export default function MaquetteV5Page() {
  return <V5Client />
}
