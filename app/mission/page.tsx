import MissionAncienne from './MissionAncienne'
import MissionClient from './MissionClient'

/** true remet l'ancienne page (l'échec scolaire, les obsessions), remplacée le 23 décembre 2026. */
const ANCIENNE_PAGE: boolean = false

export const metadata = {
  title: 'Notre mission et l’équipe | Empire Internet',
  description:
    'Aider ceux qui ont un bon produit ou de vraies compétences à être vus partout, sans devenir influenceur. La mission d’Empire et l’équipe.',
  robots: { index: true, follow: true },
}

export default function MissionPage() {
  return ANCIENNE_PAGE ? <MissionAncienne /> : <MissionClient />
}
