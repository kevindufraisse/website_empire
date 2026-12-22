import type { Profile, ProfilePost } from './profile'
import { CLIENTS_MIN_FOLLOWERS, IDEES_MAX, SELLS, type OfferId } from './offers'

export const channels = {
  instagram:'Instagram', linkedin:'LinkedIn', tiktok:'TikTok', youtube:'YouTube',
  threads:'Threads', twitter:'X', facebook:'Facebook',
}
export type Channel = keyof typeof channels
export type CheckResult = { net: Channel; handle: string; count:number; covered:boolean; enough:boolean }
export type Answers = {
  checked?: CheckResult[]
  rhythm?: 'rare' | 'weekly' | 'often'
  active?: Channel[]
  greeting?: 'yes' | 'no'
  help?: 'ideas' | 'time' | 'routine'
}
export type Focus = 'interview' | 'ideas' | 'routine' | 'formats' | 'welcome' | 'keyword' | 'publish' | 'repeat' | 'offer'
export type Priority = {
  key: Focus; chapter: number; offer: OfferId; title: string; why: string; action: string; feature: string
}
const day = 86400000
export const number = (n: number) => n.toLocaleString('fr-FR')
const list = (items: string[]) => items.length < 2 ? items.join('') : items.slice(0,-1).join(', ')+' et '+items.at(-1)

export function cadence(p: Profile) {
  // Fenêtres glissantes à la date du relevé. Le lot a pu être tronqué, épinglé ou partiellement daté.
  const source = p.activity?.times ?? p.posts.map(x => x.publishedAt)
  const ages = source.flatMap(t => t && Number.isFinite(t) && t <= p.fetchedAt ? [p.fetchedAt - t] : [])
  const weeks = [0,0,0,0]
  for (const age of ages) if (age < 28 * day) weeks[3 - Math.floor(age / (7*day))]++
  const days = ages.length ? Math.floor(Math.min(...ages) / day) : null
  const active = weeks.filter(Boolean).length
  const count = weeks.reduce((a,b) => a+b, 0)
  const covered = ages.length >= 3 && ages.length === (p.activity?.sample ?? p.posts.length)
    && ages.some(a => a >= 28 * day)
  const enough = covered || active === 4
  const label = !ages.length ? 'Dates indisponibles'
    : !enough ? ages.length+' publication'+(ages.length===1?'':'s')+' datée'+(ages.length===1?'':'s')
    : (covered?'':'Au moins ')+count+' post'+(count===1?'':'s')+' sur 28 jours'
  return { weeks, count, days, active, covered, enough, label, irregular: covered && (active <= 2 || (days ?? 0) >= 14) }
}

const targets: Record<Channel, Channel[]> = {
  instagram:['linkedin','threads','twitter'], linkedin:['instagram','youtube'],
  youtube:['instagram','linkedin'], tiktok:['instagram','youtube','linkedin'],
  twitter:['instagram','youtube'], threads:['instagram','youtube'], facebook:['instagram','linkedin'],
}
const purpose: Record<Channel,string> = {
  instagram:'montre les coulisses en Reel', youtube:'explique ta méthode en vidéo',
  linkedin:'publie un cas client', threads:'ouvre la discussion avec une question',
  twitter:'partage une idée forte', tiktok:'teste une accroche vidéo', facebook:'reprends ton meilleur extrait',
}

function reach(p: Profile, posts: ProfilePost[]) {
  // Sur LinkedIn les impressions sont estimées, sur Instagram certaines vues le sont aussi.
  const linked = p.net === 'linkedin'
  const score = (x: ProfilePost) => linked ? (x.likes ?? 0) + (x.comments ?? 0) : x.views
  const measured = posts.filter(x => linked ? x.likes != null && x.comments != null && score(x)>0 :
    x.views > 0 && !x.viewsEstimated && (p.net !== 'instagram' || x.viewsEstimated === false))
    .sort((a,b) => score(b)-score(a))
  // Comparer avec le relevé entier comme dans l’app. Les vignettes ne sont qu’une sélection.
  const observed = (p.observations || []).flatMap(x => linked ?
    (x.likes != null && x.comments != null ? [x.likes + x.comments] : []) :
    (x.views != null ? [x.views] : [])).sort((a,b)=>b-a)
  const scores = linked && observed.length && !observed.some(x=>x>0) ? [] : observed.length ? observed : measured.map(score)
  const n = scores.length
  const median = n < 5 ? null : (scores[Math.floor((n-1)/2)]+scores[Math.floor(n/2)])/2
  const top = measured.length ? score(measured[0]) : 0
  return { n, top, best: measured[0], median, unit:linked?'interactions':'vues', linked,
    breakout: median && top >= median*3 ? Math.floor(top/median) : 0 }
}

export function profilePlan(p: Profile, answers: Answers = {}) {
  const net = p.net
  const network = channels[net]
  const rhythm = cadence(p)
  const posts = p.posts.filter(Boolean)
  const metrics = reach(p, posts)
  const followers = p.followers ?? 0
  const sales = posts.filter(x => SELLS.test(x.caption || '')).length
  const withText = posts.filter(x => x.caption?.trim()).length
  const keyword = posts.filter(x => /\b(?:commente[rz]?|en commentaire[s]?)\b/i.test(x.caption||''))
  const checked = Array.isArray(answers.checked) ? answers.checked : []
  const dormant = checked.filter(c=>c.covered && !c.count).map(c=>c.net)
  const targetsInOrder = [...new Set([...dormant,...targets[net], ...Object.keys(channels) as Channel[]])]
  const active = new Set([net,...(answers.active ?? [])])
  const next = targetsInOrder.filter(n => !active.has(n)).slice(0,targets[net].length)
  const networkPlan = next.length ? next.map(n=>'Sur '+channels[n]+', '+purpose[n]+'.').join(' ') :
    'Regroupe tes sept publications dans un seul calendrier et compare les demandes reçues.'
  const canGreet = (net === 'instagram' || net === 'linkedin') && answers.greeting !== 'yes' && followers>0
  const irregular = answers.rhythm ? answers.rhythm === 'rare' : rhythm.irregular
  const candidates: Priority[] = []
  const add = (plan: Priority) => candidates.push(plan)
  if (irregular || answers.help) {
    const why = answers.rhythm==='rare' ? 'Tu publies moins d’une fois par semaine.' :
      irregular ? (4-rhythm.active)+' semaines sur 4 sans publication repérée sur '+network+'.' :
      answers.help==='ideas' ? 'Tu cherches de nouveaux sujets à traiter.' :
      answers.help==='time' ? 'Le temps de préparation te freine.' : 'Tu veux tenir un rythme plus régulier.'
    if (answers.help === 'ideas') add({key:'ideas',chapter:0,offer:'idees',title:'Prépare ta semaine avec trois idées de ta niche',why,
      action:'Repère trois posts qui marchent, garde leurs sujets et transforme chacun en un script à ton image.', feature:'Recherche virale et scripts'})
    else if (answers.help === 'routine') add({key:'routine',chapter:1,offer:'vues',title:'Garde un rendez-vous de publication chaque semaine',why,
      action:'Prépare tes sujets avec la communauté au live hebdomadaire, puis bloque deux créneaux dans le calendrier.',feature:'Live hebdomadaire et communauté'})
    else add({key:'interview',chapter:0,offer:'clients',title:'Une interview pour préparer plusieurs semaines de posts',why,
      action:'Réponds aux questions de l’IA en une prise. L’équipe découpe les meilleurs moments. Programme un extrait par semaine et retrouve la communauté au live.',feature:'Interview IA et découpage par l’équipe'})
  }
  if (metrics.breakout && metrics.best) {
    add({key:'repeat',chapter:0,offer:'idees',title:'Fais de ce post une série.',
      why:number(metrics.top)+' '+metrics.unit+' sur ce post, soit '+metrics.breakout+' fois ta médiane.',
      action:'Reprends une question sous ce post et réponds en vidéo.',feature:'Formats de Reels'})
  } else if (!metrics.linked && metrics.median !== null && metrics.median < IDEES_MAX) {
    add({key:'formats',chapter:0,offer:'idees',title:'Teste trois formats sur le même sujet',
      why:'La moitié des '+metrics.n+' posts mesurés ne dépasse pas '+number(metrics.median)+' vues. Essaie de changer la forme en gardant le fond.',
      action:'Reprends ton sujet le plus vu en FAQ, en classement et en « pour ou contre ». Compare les vues avant de choisir la suite.',feature:'Formats de Reels'})
  }
  if (net==='instagram' && keyword.length) add({key:'keyword',chapter:2,offer:'clients',
    title:'Transforme un commentaire en conversation privée', why:keyword.length+' de tes '+posts.length+' posts lus '+(keyword.length===1?'invite':'invitent')+' à commenter.',
    action:'Choisis un mot à commenter. Empire envoie ton lien en privé et garde les réponses au même endroit.',feature:'Envoi automatique en message privé'})
  if (canGreet && (followers < 1000 || followers >= CLIENTS_MIN_FOLLOWERS || answers.greeting === 'no' || sales>0)) {
    const large = followers >= CLIENTS_MIN_FOLLOWERS
    add({key:'welcome',chapter:2,offer:'clients',
      title:large?'Repère les futurs clients parmi tes nouveaux abonnés':'Ouvre une conversation dès le premier abonnement',
      why:number(followers)+' abonné'+(followers===1?'':'s')+' sur '+network+'. '+(large?'Un message d’accueil peut faire remonter les demandes sans les chercher une par une.':'Un premier échange peut t’apprendre pourquoi on te suit.'),
      action:'Demande à chaque nouvel abonné ce qu’il cherche. Retrouve ceux qui répondent dans tes prospects.',feature:'Accueil quotidien des nouveaux abonnés'})
  }
  if (withText>=4 && sales===0 && (metrics.linked || (metrics.median ?? 0)>=1000))
    add({key:'offer',chapter:2,offer:'clients',title:'Invite tes lecteurs à demander un devis',why:'Aucune invitation à réserver ou à te contacter repérée dans les '+withText+' légendes lues.',
      action:'Ajoute une invitation à demander ton offre et suis les clics. Reprogramme les posts qui déclenchent des demandes.',feature:'Posts de vente et liens suivis'})
  if (posts.length || (p.activity?.sample ?? 0)>0) add({key:'publish',chapter:1,offer:'vues',
    title:next.length?'Décline ton contenu sur '+list(next.slice(0,2).map(n=>channels[n])):'Gagne du temps sur la publication',
    why:dormant.length && next.includes(dormant[0]) ? 'Sur '+channels[dormant[0]]+', aucune publication repérée dans les 28 derniers jours du relevé.' :
      active.size>1 ? 'Tu publies sur '+active.size+' réseaux d’après ton analyse et tes indications.' :
      checked.length ? 'Ton compte '+network+' peut alimenter tes autres réseaux.' :
        'Seul ton compte '+network+' a été analysé. '+(net==='youtube'?'Tes vidéos longues peuvent alimenter des formats courts.':
        net==='tiktok'?'Prolonge la découverte par une démonstration de ton savoir-faire.':
        net==='linkedin'?'Une démonstration vidéo permet de voir comment tu travailles.':
        'Un cas client peut aider tes lecteurs à se projeter avant de te contacter.'),
    action:networkPlan,feature:'Publication sur sept réseaux'})
  return { primary:candidates[0] as Priority|undefined, candidates, rhythm, metrics, followers:p.followers, network, next, networkPlan, canGreet, irregular }
}

export type Plan = ReturnType<typeof profilePlan>

// Les montants sont des hypothèses de délégation, jamais une perte attribuée au compte.
export function benefit(focus: Focus) {
  switch(focus) {
    case 'ideas': return 'Si tu passes de 30 à 10 minutes de veille par jour, tu récupères 10 heures sur 30 jours.'
    case 'routine': return 'Un rendez-vous chaque semaine pour obtenir un avis et choisir ton prochain sujet.'
    case 'interview': return 'Avec trois extraits et une publication par semaine, ton calendrier est prêt pour trois semaines.'
    case 'formats': return 'À 50\u00a0€ par montage, faire monter trois versions te coûterait 150\u00a0€.'
    case 'publish': return 'À 4 minutes par mise en ligne, diffuser sur 7 réseaux représente 28 minutes de travail manuel.'
    case 'repeat': return 'Un sujet qui a déjà attiré ton public te donne le point de départ des deux prochains posts.'
    case 'keyword': return 'À une minute par envoi, 60 réponses manuelles représentent une heure de travail.'
    case 'welcome': return 'À une minute par message, accueillir 100 abonnés à la main prend 1 heure 40.'
    case 'offer': return 'Compare les clics et les demandes de rendez-vous pour savoir quelle offre remettre en avant.'
  }
}
