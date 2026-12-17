import V5Client from './maquette-v5/V5Client'

/**
 * La page d'accueil est la maquette v5 (Kevin, 11 décembre 2026 : « je veux remplacer l'index par la maquette »).
 * L'ancien accueil (HeroSection, TopCreators, démo, FAQ…) reste dans components/sections et dans l'historique git.
 */
export const metadata = {
  title: 'Empire Internet · Transforme tes idées en vues, tes vues en abonnés et tes abonnés en clients',
  description: 'Empire te montre ce qui marche, crée tes contenus, fait grandir ton audience et transforme l’attention en clients.',
}

export default function Page() {
  return <V5Client />
}
