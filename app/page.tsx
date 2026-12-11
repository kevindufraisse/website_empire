import V5Client from './maquette-v5/V5Client'

/**
 * La page d'accueil est la maquette v5 (Kevin, 11 décembre 2026 : « je veux remplacer l'index par la maquette »).
 * L'ancien accueil (HeroSection, TopCreators, démo, FAQ…) reste dans components/sections et dans l'historique git.
 */
export const metadata = {
  title: 'Empire Internet · Turn content into customers',
  description: 'Empire helps you discover what works, create content, grow your audience and convert attention into customers.',
}

export default function Page() {
  return <V5Client />
}
