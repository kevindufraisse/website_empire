'use client'

/**
 * MAQUETTE V5 (pas branchée) : une phrase, un champ, une scène.
 * La scène reprend le langage du site : un grand titre en deux tons, un grand téléphone à écran clair,
 * rien d'autre. Trois onglets, un par transformation. Un seul bouton par zone.
 */

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import {
  ArrowRight, Camera, Check, ChevronDown, Clapperboard, Eye, Film, FlaskConical, Hand, LayoutGrid, Link as LinkIcon,
  Mail, MessageSquare, Monitor, Plus, RefreshCw, Rocket, Share2, ShoppingBag, Smartphone, Sparkles, Trophy, Users,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import FeaturedInSection from '@/components/FeaturedInSection'
import { StateProvider, useEmpire } from '../maquette-v2/state'
import { NetIcon, type Net } from '../maquette-v2/ui'
import { type Ask, BetaGate, LaunchedSheet, PLANS5, type Plan5Id, PayGate, SignupGate, WELCOME_FIRST_MONTH, WELCOME_OFFER_MS, type WelcomeOffer, euro } from './gates'
import { ToolSheet } from './tools5'
import { D_WELCOME, Phone, WelcomeScene, total } from './phone'
import { D_KEYWORD, D_LINK, D_MAIL, D_SALES, KeywordScene, LinkScene, MailScene, SalesScene } from './scenes3'
import { D_LONG, D_POD, D_TOP, LongScene, PodScene, TopScene } from './scenes4'
import {
  CloneScene, CopyScene, D_CLONE, D_COPY, D_FORMATS, D_NETS, D_REPOST, D_SHOOT, D_TRIAL, D_WATCH,
  FormatsScene, NetworksScene, RepostScene, ShootScene, TrialScene, WatchScene,
  ClipScene, D_CLIP,
} from './scenes2'
import { type Profile, ProfileProvider, fetchProfile, loadProfile, saveProfile, fmtViews } from './profile'

const CaseStudiesSection = dynamic(() => import('@/components/sections/CaseStudiesSection'))
const FAQSection = dynamic(() => import('@/components/sections/FAQSection'))

const ease = [0.22, 1, 0.36, 1] as const
const display = 'font-semibold tracking-[-0.045em] leading-[1.04]'

/* ------------------------------------------------------------------ */
/* Contenu                                                             */
/* ------------------------------------------------------------------ */

type Line = {
  id: string
  /** Le nom court de la fonctionnalité, dans l'index sous le titre. */
  label: string
  /** L'icône, dans le menu Fonctionnalités du header. */
  icon: ComponentType<{ className?: string }>
  /** Le titre en deux tons : ce qu'il fait, puis ce qu'il obtient. */
  a: string
  b: string
  usage: string
  /** Le bouton dit l'action, pas « essayer ». */
  cta: string
  /** Le résultat, sur la carte posée contre le téléphone. */
  result: string
  /** L'ancien identifiant d'outil de la maquette v2 : sans effet ici, gardé pour mémoire. */
  tool?: string
  payload?: Record<string, string>
  durations: number[]
  Scene: ComponentType<{ play: boolean; onDone: () => void }>
}

type TabId = 'temps' | 'statut' | 'argent' | 'pod'
/** Une fonctionnalité choisie dans le menu du header : la scène s'ouvre dessus. `k` force la relance sur le même choix. */
type Jump = { tab: TabId; line: string; k: number }
type Tab = { id: TabId; title: string; short?: string; soon?: boolean; lines: Line[] }

const TABS: Tab[] = [
  {
    id: 'temps', title: 'Idées en vues',
    lines: [
      { id: 'copy', cta: 'Copier un reel qui a percé', label: 'Viral Reel Remake', icon: Clapperboard, a: 'Colle un reel qui a fait un million de vues.', b: 'Empire te donne son script, plan par plan, pour le tourner avec tes mots.', usage: 'Empire n’invente rien. Il relève l’accroche, le rythme et le montage d’un reel qui a marché. Toi, tu dis le texte avec tes mots.', result: 'Même montage, tes mots', durations: D_COPY, Scene: CopyScene },
      { id: 'clone', cta: 'Cloner un reel', label: 'AI Video Clone', icon: Sparkles, a: 'Envoie un reel et une photo de toi.', b: 'Il ressort avec ton visage et ta voix, sans que tu allumes la caméra.', usage: 'Tu colles le lien d’un reel. Il ressort avec ton visage et ta voix, sans allumer la caméra.', result: 'Aucune caméra allumée', durations: D_CLONE, Scene: CloneScene },
      { id: 'formats', cta: 'Trouver mes formats', label: 'Format Engine', icon: LayoutGrid, a: 'Une idée en vrac devient une réaction, un classement et une FAQ.', b: 'Tu parles 20 secondes par format, Empire monte.', usage: 'Une idée seule ne se regarde pas. Empire en tire trois formats : une réaction, un classement, une fausse FAQ. Tu choisis ceux que tu veux et tu parles 20 secondes par format. Empire monte et publie.', result: '3 reels publiés, zéro montage', tool: 'formats', payload: { id: 'reaction' }, durations: D_FORMATS, Scene: FormatsScene },
      { id: 'long', cta: 'Envoyer à ma monteuse', label: 'Long-Form Studio', icon: Film, a: 'Tu filmes 30 minutes.', b: 'Une monteuse et un rédacteur en tirent une vingtaine de contenus, prêts dans ton calendrier.', usage: 'Interview, face caméra, classement long ou cours en slides : tu filmes 20 à 40 minutes et tu envoies. Une vraie personne, ta monteuse, découpe tes reels ; un rédacteur écrit tes posts LinkedIn et ta newsletter ; une relectrice vérifie tout. Tout arrive dans ton calendrier, il ne reste qu’à valider.', result: '19 contenus, faits par des humains', durations: D_LONG, Scene: LongScene },
      { id: 'watch', cta: 'Suivre mes concurrents', label: 'Competitor Intelligence', icon: Eye, a: 'Chaque matin, les posts qui ont percé chez les comptes que tu suis, et pourquoi.', b: 'Tu choisis lesquels refaire.', usage: 'Tu suis qui tu veux, sur Instagram, LinkedIn ou X. Empire te montre ce qui a pris chez eux, à côté de tes propres idées. Pour chacune, tu choisis un format : réaction, classement, fausse FAQ… Ça part dans ta liste, et tu lances tout d’un coup.', result: '2 idées, 2 formats, prêts à filmer', tool: 'spy', durations: D_WATCH, Scene: WatchScene },
    ],
  },
  {
    id: 'statut', title: 'Vues en abonnés',
    lines: [
      { id: 'nets', cta: 'Publier sur mes 7 réseaux', label: 'Content Cascade', icon: Share2, a: 'Tu valides un contenu une fois.', b: 'Il part adapté sur Instagram, TikTok, YouTube, LinkedIn, X, Threads et Facebook.', usage: 'Tu pars d’une vidéo : Empire en tire le post LinkedIn, la version courte et la newsletter. Tu pars d’un texte : Empire trouve tout seul le reel viral qui l’illustre et monte ta vidéo. Tu valides une fois, tout part sur 7 réseaux.', result: '175 127 vues, 1 validation', tool: 'cascade', durations: D_NETS, Scene: NetworksScene },
      { id: 'repost', cta: 'Republier mes meilleurs posts', label: 'Best Content Recycling', icon: RefreshCw, a: 'Tes posts qui ont le mieux marché repartent une fois par semaine.', b: 'Ceux qui ne t’ont jamais vu les découvrent.', usage: 'Tu fixes la règle une fois, par exemple « plus de 10 000 vues ». Tous les posts qui l’ont dépassé partent en file, et Empire en republie un par semaine.', result: '206 647 vues à la republication', tool: 'repost', durations: D_REPOST, Scene: RepostScene },
      { id: 'trial', cta: 'Lancer un reel d’essai', label: 'Trial Reels Recycling', icon: FlaskConical, a: 'Tes meilleurs reels sont montrés à des gens qui ne te suivent pas.', b: 'Sans apparaître sur ton profil.', usage: 'Tu fixes la règle une fois, par exemple « plus de 10 000 vues ». Tous les reels qui l’ont dépassé partent en file, un essai par semaine : Instagram les montre à des gens qui ne te suivent pas.', result: '3 400 inconnus touchés', tool: 'trial', durations: D_TRIAL, Scene: TrialScene },
      { id: 'clip', cta: 'Ouvrir le repartage', label: 'Team Amplification', icon: Users, a: 'Ton équipe et tes clients repartagent chaque post sur leurs comptes.', b: 'Sans que tu aies à le demander.', usage: 'Tu ouvres le repartage à ton équipe, à tes clients, à qui tu veux. Dès que tu publies, Empire republie ton post sur leur compte LinkedIn, Instagram ou TikTok, avec ton lien.', result: '15 000 vues de plus', durations: D_CLIP, Scene: ClipScene },
      { id: 'shoot', cta: 'Créer mes photos', label: 'AI Photo Shooting', icon: Camera, a: 'Une photo de toi au téléphone suffit.', b: 'Empire crée l’image de chaque post, la miniature YouTube et la couverture du reel.', usage: 'Tu ajoutes une photo de toi, prise au téléphone. Sur chaque post, Empire crée la photo qui va avec : l’image du post LinkedIn, la miniature YouTube, la couverture du reel Instagram.', result: '4 images créées, sans photographe', durations: D_SHOOT, Scene: ShootScene },
    ],
  },
  {
    id: 'argent', title: 'Abonnés en clients',
    lines: [
      { id: 'link', cta: 'Activer la promotion automatique', label: 'Tracked Links', icon: LinkIcon, a: 'Ton lien finit chaque post.', b: 'Tu sais quel contenu a amené le clic, le rendez-vous et la vente.', usage: 'Tu actives la promotion automatique une fois. Empire ajoute ton lien à la fin de chaque post, et chaque clic est compté, jusqu’au rendez-vous et à la vente que ça te rapporte.', result: '37 clics, 3 rendez-vous, 1 vente', tool: 'link', durations: D_LINK, Scene: LinkScene },
      { id: 'keyword', cta: 'Choisir mon mot-clé', label: 'Keyword Auto-DM', icon: MessageSquare, a: 'Quelqu’un commente un mot sous ton post.', b: 'Empire lui envoie ta ressource en privé et récupère son email.', usage: 'Tu choisis un mot-clé. Dès que quelqu’un le commente, Empire répond sous le commentaire, vérifie l’abonnement, demande l’email et envoie ta ressource en privé.', result: '214 messages envoyés, 0 à la main', tool: 'magnet', payload: { keyword: 'PROMPT' }, durations: D_KEYWORD, Scene: KeywordScene },
      { id: 'welcome', cta: 'Écrire mon bonjour', label: 'Followers Welcome', icon: Hand, a: 'Chaque nouvel abonné reçoit un message de toi.', b: 'Sa réponse arrive rangée dans tes leads.', usage: 'Tu écris ton message une fois. Empire l’envoie à chaque nouvel abonné, et sa réponse crée un lead rangé pour toi.', result: '263 abonnés accueillis ce mois', tool: 'welcome', durations: D_WELCOME, Scene: WelcomeScene },
      { id: 'mail', cta: 'Écrire ma newsletter', label: 'Sales Newsletter', icon: Mail, a: 'Ton meilleur reel devient une newsletter.', b: 'Publiée sur Substack en un clic, avec ton lien suivi.', usage: 'Empire écrit ta newsletter à partir de ton reel. Tu la sélectionnes dans ton calendrier, tu cliques Publier : elle part sur Substack, gratuit, avec ton lien suivi jusqu’au rendez-vous.', result: '64 clics, 4 rendez-vous', durations: D_MAIL, Scene: MailScene },
      { id: 'sales', cta: 'Lancer mes posts de vente', label: 'Sales Content Recycling', icon: ShoppingBag, a: 'Tes carrousels, reels et stories de vente reviennent chaque semaine sur tous tes réseaux.', b: 'Sans que tu les reprogrammes.', usage: 'Tu choisis ce qu’Empire publie pour vendre : carrousel, reel, post ou story de vente, avec ton mot à commenter. Empire les range dans ton calendrier et les republie chaque semaine, sur tous tes réseaux.', result: '3 démos réservées', tool: 'salesrepost', durations: D_SALES, Scene: SalesScene },
    ],
  },
  {
    id: 'pod', title: 'Empire Community', short: 'Community', soon: true,
    lines: [
      { id: 'pod', cta: 'Rejoindre la bêta', label: 'Empire Pod', icon: Rocket, a: 'Dès que tu publies, des membres d’Empire likent et commentent dans la première heure.', b: 'Celle qui décide de ta portée.', usage: 'Bientôt. Chaque membre d’Empire est prévenu quand tu publies : il like et commente ton post dans la première heure, celle qui décide de sa portée. Tu fais pareil pour eux.', result: 'Bientôt dans Empire', durations: D_POD, Scene: PodScene },
      { id: 'top', cta: 'Rejoindre la bêta', label: 'Empire Top Posts', icon: Trophy, a: 'Chaque semaine, les posts qui ont le plus percé chez les membres.', b: 'Avec le format à reprendre en un clic.', usage: 'Bientôt. Chaque semaine, Empire te montre les posts qui ont le plus percé chez les membres, avec le format qui a marché. Un clic, il est dans ta liste.', result: 'Bientôt dans Empire', durations: D_TOP, Scene: TopScene },
    ],
  },
]

/* ------------------------------------------------------------------ */
/* Le champ : le seul geste de la page                                 */
/* ------------------------------------------------------------------ */

/** Le compte donné : on le garde sur cet appareil, la personne le retrouve en revenant. */
type AccNet = 'instagram' | 'linkedin' | 'tiktok' | 'youtube'
type Account = { handle: string; net: AccNet }
const ACC_KEY = 'empire_v5_account'
const ACC_NETS: { n: AccNet; hint: string }[] = [
  { n: 'instagram', hint: '@toncompte' },
  { n: 'linkedin', hint: 'linkedin.com/in/toi' },
  { n: 'tiktok', hint: '@toncompte' },
  { n: 'youtube', hint: 'youtube.com/@tachaine' },
]
/** Un lien collé dit tout seul de quel réseau il vient. */
function netOf(raw: string): AccNet | null {
  if (/linkedin\.|\/in\//i.test(raw)) return 'linkedin'
  if (/tiktok\./i.test(raw)) return 'tiktok'
  if (/youtu\.?be/i.test(raw)) return 'youtube'
  if (/instagram\.|instagr\.am/i.test(raw)) return 'instagram'
  return null
}
function handleOf(raw: string) {
  const t = raw.trim().replace(/[?#].*$/, '').replace(/\/+$/, '')
  return (t.split('/').pop() || t).replace(/^@/, '').slice(0, 40)
}
function loadAccount(): Account | null {
  try {
    const a = JSON.parse(localStorage.getItem(ACC_KEY) || 'null')
    return a && typeof a.handle === 'string' && a.handle ? a : null
  } catch { return null }
}

/** La flèche dessinée à la main qui montre où commencer. Ordinateur seulement. */
function StartHint() {
  return (
    <div aria-hidden className="pointer-events-none absolute right-full top-1/2 mr-2 hidden -translate-y-[78%] items-end gap-1 xl:flex">
      <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay: 2.3 }} className="mb-7 block w-[7.5rem] -rotate-6 text-right text-[13px] font-medium leading-tight text-neutral-400">Colle ton @<br />ou ton lien ici</motion.span>
      <svg width="74" height="58" viewBox="0 0 74 58" fill="none" className="text-empire">
        <motion.path d="M4 6 C 30 2, 54 14, 62 44" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease, delay: 2.5 }} />
        <motion.path d="M51 37 L 62.5 45 L 68 32" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.3, ease, delay: 3.15 }} />
      </svg>
    </div>
  )
}

function AccountField({ onGo, cta = 'Voir sur mon compte', hint = false }: { onGo: (a: Account | null) => void; cta?: string; hint?: boolean }) {
  const [h, setH] = useState('')
  const [net, setNet] = useState<AccNet>('instagram')
  const type = (v: string) => { setH(v); const n = netOf(v); if (n) setNet(n) }
  const submit = () => { const handle = handleOf(h); onGo(handle ? { handle, net } : null) }
  return (
    <div className="relative w-full max-w-xl">
      {hint && <StartHint />}
      <p className="mb-2.5 text-sm font-medium text-neutral-300">Donne ton compte Instagram, LinkedIn, TikTok ou YouTube : tu vois Empire tourner dessus.</p>
      <form onSubmit={(e) => { e.preventDefault(); submit() }} className="flex w-full flex-col gap-2 rounded-2xl border border-white/15 bg-[#101012] p-2 text-left focus-within:border-empire/60 sm:flex-row sm:items-center">
        <div role="radiogroup" aria-label="Ton réseau" className="flex items-center gap-1 pl-1">
          {ACC_NETS.map(({ n }) => (
            <button key={n} type="button" role="radio" aria-checked={n === net} onClick={() => setNet(n)} className={`rounded-lg p-0.5 transition ${n === net ? 'ring-2 ring-empire' : 'opacity-45 hover:opacity-80'}`}><NetIcon n={n as Net} /></button>
          ))}
        </div>
        <input value={h} onChange={(e) => type(e.target.value)} aria-label="Ton compte" placeholder={ACC_NETS.find((x) => x.n === net)!.hint} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent px-2 py-3 text-base text-white placeholder:text-neutral-500 focus:outline-none sm:text-lg" />
        <button type="submit" className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-empire px-5 py-3 font-semibold text-black transition hover:brightness-110">{cta} <ArrowRight className="h-4 w-4" /></button>
      </form>
      <p className="mt-3 text-center text-sm text-neutral-500">Gratuit, sans carte. <button type="button" onClick={() => onGo(null)} className="text-neutral-300 underline decoration-neutral-600 underline-offset-4 hover:text-white">Je n’ai pas encore de compte</button></p>
    </div>
  )
}

/** Le compte à rebours de l'offre de bienvenue, rendu mm:ss. */
function useCountdown(until: number | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { if (!until) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [until])
  const left = until ? Math.max(0, until - now) : 0
  return { left, text: `${String(Math.floor(left / 60000)).padStart(2, '0')}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}` }
}

/**
 * L'offre qui apparaît dès que son compte est lu : ce qu'Empire a trouvé chez lui (ses vrais chiffres),
 * puis le premier mois de Growth à prix réduit, 15 minutes, jamais rouvert pour ce compte.
 */
function WelcomeOfferCard({ profile, offer, onTake }: { profile: Profile; offer: WelcomeOffer; onTake: () => void }) {
  const { left, text } = useCountdown(offer.until)
  const top = profile.posts[0]
  const above = profile.posts.filter((x) => x.views >= 10000).length
  const growth = PLANS5.find((x) => x.id === offer.plan)!
  if (left <= 0) return null
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease, delay: 0.15 }} className="mt-3 w-full max-w-xl rounded-2xl border border-white/15 bg-[#101012] p-4 text-left">
      <p className="text-sm text-neutral-400">Sur ton compte, Empire a déjà trouvé</p>
      <div className="mt-2 flex items-center gap-3">
        {top?.thumb && <img src={top.thumb} alt="" className="h-14 w-11 shrink-0 rounded-lg object-cover" />}
        <p className="text-[15px] leading-snug text-neutral-200">
          {top ? <>Ton post le plus vu : <b className="tabular-nums text-white">{fmtViews(top.views)} vues</b>.</> : 'Tes derniers posts.'}
          {above > 0 ? <> {above} de tes posts dépassent 10 000 vues : ils peuvent repartir chaque semaine.</> : <> Empire en tire tes prochains formats.</>}
        </p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/10 pt-4">
        <p className="min-w-0 flex-1 text-[15px] text-neutral-200">Ton premier mois de <b className="text-white">{growth.name}</b> à <b className="text-white">{offer.firstMonth} €</b> <span className="text-neutral-500 line-through">{growth.price} €</span></p>
        <span className="rounded-md bg-white/[0.06] px-2 py-1 font-mono text-sm tabular-nums text-neutral-300">{text}</span>
        <button type="button" onClick={onTake} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-2.5 font-semibold text-black transition hover:brightness-110 sm:w-auto">Prendre l’offre <ArrowRight className="h-4 w-4" /></button>
      </div>
    </motion.div>
  )
}

/** Une fois le compte donné : il est là, comme s'il était branché. Les autres réseaux demandent de s'inscrire. */
function ConnectedCard({ account, profile, loading, onChange, onMore, onSee }: { account: Account; profile: Profile | null; loading: boolean; onChange: () => void; onMore: () => void; onSee: () => void }) {
  const others = ACC_NETS.filter((x) => x.n !== account.net)
  const [photoBroken, setPhotoBroken] = useState(false)
  const photo = profile?.photo && !photoBroken ? profile.photo : null
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }} className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#101012] p-3 text-left">
      <div className="flex items-center gap-3">
        {/* Sa vraie photo dès qu'on l'a ; son initiale en attendant, ou si le réseau n'en rend pas. */}
        <span className={`relative flex h-12 w-12 shrink-0 items-center justify-center overflow-visible rounded-full text-xl font-bold uppercase text-black ${photo ? '' : 'bg-empire'} ${loading ? 'animate-pulse' : ''}`}>
          {photo ? <img src={photo} alt="" onError={() => setPhotoBroken(true)} className="h-12 w-12 rounded-full object-cover" /> : account.handle[0]}
          <span className="absolute -bottom-1.5 -right-1.5 origin-bottom-right scale-[0.62] rounded-md bg-[#101012] ring-[3px] ring-[#101012]"><NetIcon n={account.net as Net} /></span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold">{profile?.name || `@${account.handle}`}</p>
          <p className="flex items-center gap-1.5 truncate text-sm text-neutral-400">
            <span className={`h-2 w-2 shrink-0 rounded-full ${loading ? 'animate-pulse bg-neutral-500' : 'bg-empire'}`} />
            {loading
              ? <span>On regarde ton compte…</span>
              : <span className="truncate">{profile ? `@${profile.handle}` : 'Compte relié'}{profile?.followers ? ` · ${fmtViews(profile.followers)} abonnés` : ''}</span>}
            <span>·</span>
            <button type="button" onClick={onChange} className="shrink-0 underline decoration-neutral-600 underline-offset-4 hover:text-white">changer</button>
          </p>
        </div>
        <button type="button" onClick={onSee} className="hidden shrink-0 items-center gap-2 rounded-xl bg-empire px-4 py-2.5 font-semibold text-black transition hover:brightness-110 sm:inline-flex">Voir sur mon compte <ArrowRight className="h-4 w-4" /></button>
      </div>
      <button type="button" onClick={onMore} className="mt-3 flex w-full items-center gap-2 rounded-xl border border-dashed border-white/15 px-3 py-2.5 text-left text-sm text-neutral-300 transition hover:border-empire/60 hover:text-white">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10"><Plus className="h-3.5 w-3.5" /></span>
        Connecter mes autres réseaux
        <span className="ml-auto flex items-center gap-1 opacity-70">{others.map((x) => <NetIcon key={x.n} n={x.n as Net} />)}</span>
      </button>
      <button type="button" onClick={onSee} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-3 font-semibold text-black sm:hidden">Voir sur mon compte <ArrowRight className="h-4 w-4" /></button>
    </motion.div>
  )
}

/**
 * Le hero : les têtes des plus grands créateurs, puis la promesse (H1), puis la chaîne (H2).
 * Le bandeau de créateurs reprend celui du site Empire : mêmes visages, même « Inspiré des plus grands créateurs ».
 */
const HERO_CREATORS = [
  { name: 'Alex Hormozi', img: '/creators/hormozi.jpg' },
  { name: 'Matt Gray', img: '/creators/gray.jpg' },
  { name: 'Ali Abdaal', img: '/creators/abdaal.webp' },
  { name: 'Justin Welsh', img: '/creators/welsh.webp' },
  { name: 'Dan Koe', img: '/creators/koe.webp' },
  { name: 'Chris Williamson', img: '/creators/williamson.webp' },
]

function CreatorPill() {
  const still = useReducedMotion()
  return (
    <motion.div initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }} className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/[0.11] bg-[#121216] py-1 pr-3.5 pl-1.5">
      <div className="flex shrink-0 -space-x-2">
        {HERO_CREATORS.map((c) => (
          <img key={c.name} src={c.img} alt={c.name} title={c.name} className="h-6 w-6 rounded-full border-2 border-[#121216] bg-neutral-800 object-cover sm:h-7 sm:w-7" loading="eager" width={28} height={28} />
        ))}
      </div>
      <span className="text-left text-xs leading-snug text-neutral-300 sm:text-[13px]">Inspiré des plus grands créateurs</span>
    </motion.div>
  )
}

/** Le H1 : la promesse, en deux tons. Les mots arrivent nets après un léger flou. */
function HeroH1() {
  const still = useReducedMotion()
  let n = 0
  const word = (w: string, cls = '') => {
    const i = n++
    return <motion.span key={i} initial={still ? false : { opacity: 0, y: 18, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.55, ease, delay: i * 0.08 }} className={`inline-block whitespace-pre ${cls}`}>{w} </motion.span>
  }
  return (
    <h1 className={`${display} mt-6 text-[2.75rem] sm:text-7xl xl:text-[5rem]`}>
      <span className="block">{'Turn content'.split(' ').map((w) => word(w))}</span>
      <span className="block text-empire">{'into customers.'.split(' ').map((w) => word(w))}</span>
    </h1>
  )
}

/**
 * Le H2 : la phrase que Kevin a retenue (« Empire helps you discover what works… »), d'un seul ton.
 * Le vert est déjà dans le H1 : ici rien n'est surligné.
 */
const SUB = 'Empire helps you discover what works, create content, grow your audience and convert attention into customers.'.split(' ')
function HeroSub() {
  const still = useReducedMotion()
  return (
    <h2 className={`${display} mt-5 max-w-3xl text-balance text-[1.2rem] leading-snug text-neutral-300 sm:text-2xl xl:text-[1.75rem]`}>
      {SUB.map((w, i) => (
        <motion.span key={i} initial={still ? false : { opacity: 0, y: 10, filter: 'blur(5px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.45, ease, delay: 0.3 + i * 0.035 }} className="inline-block whitespace-pre">{w} </motion.span>
      ))}
    </h2>
  )
}

type AccountApi = { account: Account | null; profile: Profile | null; profileLoading: boolean; offer?: WelcomeOffer | null; onTakeOffer?: () => void; onGo: (a: Account | null) => void; onChange: () => void; onMore: () => void; onSee: () => void }

function Hero({ account, profile, profileLoading, offer, onTakeOffer, onGo, onChange, onMore, onSee }: AccountApi) {
  return (
    <section className="px-4 pb-14 pt-12 text-center sm:px-6 md:pb-20 md:pt-20">
      <div className="mx-auto flex max-w-5xl flex-col items-center">
        <CreatorPill />
        <HeroH1 />
        <HeroSub />
        <div className="mt-9 flex w-full flex-col items-center">
          {account ? <ConnectedCard account={account} profile={profile} loading={profileLoading} onChange={onChange} onMore={onMore} onSee={onSee} /> : <AccountField onGo={onGo} />}
          {account && profile && offer && onTakeOffer && <WelcomeOfferCard profile={profile} offer={offer} onTake={onTakeOffer} />}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* La scène                                                            */
/* ------------------------------------------------------------------ */

/** Le titre arrive mot par mot, net après un léger flou. */
function Words({ text, className = '', delay = 0 }: { text: string; className?: string; delay?: number }) {
  return (
    <span className={`block ${className}`}>
      {text.split(' ').map((w, i) => (
        <motion.span key={i} initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.5, ease, delay: delay + i * 0.055 }} className="inline-block whitespace-pre">{w}{' '}</motion.span>
      ))}
    </span>
  )
}

/** Le téléphone flotte, et se tourne un peu vers la souris sur ordinateur. */
function Tilt({ children }: { children: ReactNode }) {
  const rx = useSpring(useMotionValue(0), { stiffness: 120, damping: 18 })
  const ry = useSpring(useMotionValue(0), { stiffness: 120, damping: 18 })
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const move = (e: MouseEvent) => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 520))
      const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 420))
      ry.set(dx * 7)
      rx.set(-dy * 5)
    }
    window.addEventListener('mousemove', move)
    return () => window.removeEventListener('mousemove', move)
  }, [rx, ry])
  return (
    <motion.div ref={ref} style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100 }}>
      <motion.div animate={{ y: [0, -7, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}>{children}</motion.div>
    </motion.div>
  )
}

/** Le halo derrière le téléphone : deux lueurs qui dérivent lentement. */
function Aura() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <motion.span animate={{ x: [0, 26, 0], y: [0, 34, 0], scale: [1, 1.18, 1] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }} className="absolute left-0 top-12 h-56 w-56 rounded-full bg-empire/[0.16] blur-3xl lg:-left-20" />
      <motion.span animate={{ x: [0, -22, 0], y: [0, -30, 0], scale: [1.1, 0.95, 1.1] }} transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }} className="absolute bottom-10 right-0 h-52 w-52 rounded-full bg-empire/[0.10] blur-3xl lg:-right-16" />
    </div>
  )
}

/** Au-dessus du téléphone : Empire travaille, puis c'est fait. */
function AgentChip({ done, doneLabel = 'Fait, sans toi' }: { done: boolean; doneLabel?: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 -top-10 z-10 flex justify-center">
      <motion.div layout transition={{ duration: 0.3, ease }} className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11.5px] font-medium backdrop-blur transition-colors duration-300 ${done ? 'border-empire/40 bg-empire/15 text-empire' : 'border-white/10 bg-white/[0.06] text-neutral-300'}`}>
        {done ? <Check className="h-3.5 w-3.5" /> : <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-empire opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-empire" /></span>}
        <motion.span layout="position">{done ? doneLabel : 'Empire travaille pour toi'}</motion.span>
        {!done && <span className="flex gap-[3px]">{[0, 1, 2].map((k) => <motion.i key={k} animate={{ opacity: [0.25, 1, 0.25] }} transition={{ duration: 1.1, repeat: Infinity, delay: k * 0.18 }} className="block h-1 w-1 rounded-full bg-neutral-300" />)}</span>}
      </motion.div>
    </div>
  )
}

/** Le bouton d'une scène : voir est gratuit, lancer passe par la porte (compte puis formule). L'onglet Community passe par la bêta. */
type Launch = (ask: Ask) => void
function Scene({ onTry, jump }: { onTry: (id: string, beta: boolean) => void; jump: Jump | null }) {
  const [tabId, setTabId] = useState<TabId>("temps")
  const [i, setI] = useState(0)
  const [auto, setAuto] = useState(true)
  const [run, setRun] = useState(0)
  const [shown, setShown] = useState(false)
  const [note, setNote] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const play = useInView(ref, { amount: 0.35 })
  const tab = TABS.find((t) => t.id === tabId)!
  const line = tab.lines[i]
  const key = `${tabId}-${line.id}-${run}`
  const last = line.durations[line.durations.length - 1]

  // La carte de résultat arrive avec la dernière étape de la scène.
  useEffect(() => {
    setShown(false)
    if (!play) return
    // Jamais plus de 3,6 s avant la fin : une dernière étape longue (la copie côte à côte) ne dit pas « fait » trop tôt.
    const t = setTimeout(() => setShown(true), total(line.durations) - Math.min(last, 3600) + 500)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, play])

  const bring = () => {
    const el = document.getElementById('scene')
    if (!el) return
    const top = el.getBoundingClientRect().top
    if (Math.abs(top - 56) > 24) window.scrollTo({ top: window.scrollY + top - 56, behavior: 'smooth' })
  }
  const pick = (k: number) => { setI(k); setAuto(false); setRun((r) => r + 1); setNote(false) }
  const pickTab = (id: TabId) => { setTabId(id); setI(0); setAuto(false); setRun((r) => r + 1); setNote(false); bring() }
  // Une fonctionnalité choisie dans le menu du header : on ouvre sa scène et on l'amène à l'écran.
  useEffect(() => {
    if (!jump) return
    const t = TABS.find((x) => x.id === jump.tab) ?? TABS[0]
    const k = Math.max(0, t.lines.findIndex((l) => l.id === jump.line))
    setTabId(t.id); setI(k); setAuto(false); setRun((r) => r + 1); setNote(false)
    requestAnimationFrame(bring)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jump])
  const onDone = () => {
    window.setTimeout(() => {
      if (auto) setI((x) => (x + 1) % tab.lines.length)
      setRun((r) => r + 1)
    }, 700)
  }
  const tryIt = () => onTry(line.id, !!tab.soon)

  return (
    <section id="scene" className="scroll-mt-16 px-4 pb-24 sm:px-6 md:pb-32">
      <div ref={ref} className="mx-auto max-w-6xl">
        {/* Les quatre transformations, en pilules : une seule chose bouge ici, la pilule. La progression, c'est la petite barre de chaque fonctionnalité. */}
        <div className="sticky top-[56px] z-30 -mx-4 bg-[#090909]/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0">
          <div role="tablist" className="mx-auto flex w-fit max-w-full gap-1 overflow-x-auto rounded-2xl bg-white/[0.06] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((t) => {
              const on = t.id === tabId
              return (
                <button key={t.id} role="tab" aria-selected={on} type="button" onClick={() => pickTab(t.id)} className={`relative shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-[13px] font-medium transition sm:px-5 sm:py-2.5 sm:text-base ${on ? 'text-black' : 'text-neutral-400 hover:text-white'}`}>
                  {on && <motion.span layoutId="scene-tab-pill" className="absolute inset-0 rounded-xl bg-empire" transition={{ duration: 0.35, ease }} />}
                  <span className="relative">
                    <span className="sm:hidden">{t.short ?? t.title}</span><span className="hidden sm:inline">{t.title}</span>
                    {t.soon && <span className={`ml-1.5 rounded-full px-1.5 py-0.5 align-middle text-[9px] font-semibold sm:text-[11px] ${on ? 'bg-black/15 text-black' : 'bg-white/10 text-neutral-400'}`}>Bêta</span>}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-8 grid items-center gap-y-6 lg:mt-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8">
          {/* Sur téléphone : titre, repères, téléphone, puis le bouton. Sur ordinateur : une colonne de texte à gauche. */}
          <div className="contents lg:block">
            <AnimatePresence mode="wait">
              <motion.div key={`${tabId}-${line.id}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease }} className="order-1 min-h-[10rem] sm:min-h-0 lg:min-h-[17rem]">
                {/* Le nom de la fonctionnalité est le titre ; la promesse en deux tons l'explique dessous. Pas de paragraphe. */}
                <h2 className={`${display} text-balance text-4xl sm:text-5xl lg:text-6xl`}>
                  <Words text={line.label} />
                </h2>
                <p className="mt-5 max-w-md text-balance text-lg leading-snug text-neutral-300 sm:text-xl lg:text-2xl">
                  <Words text={line.a} delay={0.25} className="inline" /> <Words text={line.b} className="inline text-neutral-400" delay={0.4} />
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="order-2 flex w-full max-w-xl items-start gap-1.5 sm:gap-2 lg:mt-10">
              {tab.lines.map((l, k) => {
                const on = k === i
                return (
                  <button key={l.id} type="button" onClick={() => pick(k)} aria-pressed={on} className="group min-w-0 flex-1 basis-0 text-left">
                    <span className="block h-0.5 w-full overflow-hidden rounded-full bg-white/15">
                      {on && <motion.i key={key} className="block h-full bg-empire" initial={{ width: 0 }} animate={{ width: play ? '100%' : 0 }} transition={{ duration: total(l.durations) / 1000, ease: 'linear' }} />}
                    </span>
                    <span className={`mt-2.5 block min-h-[2.5em] text-[11px] leading-tight transition sm:text-[13px] ${on ? 'text-white' : 'text-neutral-500 group-hover:text-neutral-300'}`}>{l.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="order-4 flex flex-wrap items-center justify-center gap-4 lg:mt-10 lg:justify-start">
              <button type="button" onClick={tryIt} className="inline-flex items-center gap-2 rounded-xl bg-empire px-5 py-3 font-semibold text-black transition hover:brightness-110">{line.cta} <ArrowRight className="h-4 w-4" /></button>
              <span className="inline-flex items-center gap-2 text-sm text-neutral-500"><Monitor className="h-4 w-4" /><Smartphone className="h-4 w-4" /> Sur ordinateur et sur téléphone</span>
            </div>
          </div>

          <div className="relative isolate order-3 mx-auto mb-16 mt-8 w-fit lg:mb-0 lg:mt-0">
            <Aura />
            <AgentChip done={shown} doneLabel={tab.soon ? 'En bêta' : undefined} />
            <Tilt><Phone><line.Scene key={key} play={play} onDone={onDone} /></Phone></Tilt>
            <div className="pointer-events-none absolute inset-x-0 top-full mt-4 flex justify-center lg:inset-x-auto lg:bottom-16 lg:right-[calc(100%-22px)] lg:top-auto lg:mt-0">
              <AnimatePresence>
                {shown && (
                  <motion.div key={key} initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease }} className="flex items-center gap-2.5 rounded-2xl bg-white px-4 py-3 text-black shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
                    <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-[#111]">
                      <motion.i initial={{ scale: 0.6, opacity: 0.8 }} animate={{ scale: 3, opacity: 0 }} transition={{ duration: 0.9, delay: 0.3, ease: 'easeOut' }} className="absolute inset-0 rounded-full bg-empire" />
                      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => <motion.i key={deg} initial={{ x: 0, y: 0, opacity: 0 }} animate={{ x: Math.cos((deg * Math.PI) / 180) * 26, y: Math.sin((deg * Math.PI) / 180) * 26, opacity: [0, 1, 0] }} transition={{ duration: 0.7, delay: 0.35, ease: 'easeOut' }} className="absolute left-1/2 top-1/2 -ml-[2px] -mt-[2px] block h-1 w-1 rounded-full bg-empire" />)}
                      <Check className="relative h-3.5 w-3.5 text-empire" />
                    </span>
                    <span className="whitespace-nowrap text-sm font-semibold">{line.result}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
        <p className="mt-12 text-center text-xs text-neutral-600">Les vidéos sont celles du compte de Kevin, fondateur d’Empire, avec leurs vues sur Instagram, TikTok, Threads, X et YouTube. Les autres chiffres sont des exemples.</p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Le reste de la page                                                 */
/* ------------------------------------------------------------------ */

/**
 * Les prix : trois formules côte à côte, à la Gumroad. La grille est celle de Kevin (9 décembre) : 49 / 199 / 599.
 * Le contenu de chaque carte vit dans `PLANS5` (gates.tsx), le même que la porte de paiement : une seule liste à tenir à jour.
 */
function Prices({ onPick }: { onPick: (plan: Plan5Id) => void }) {
  return (
    <section id="prix" className="scroll-mt-16 px-4 py-24 sm:px-6 md:py-32">
      <div className="mx-auto max-w-5xl">
        <h2 className={`${display} text-balance text-center text-4xl sm:text-5xl lg:text-6xl`}>
          <span className="block">Tu choisis ton rythme.</span><span className="block text-empire">Le prix suit.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-center text-neutral-400">Pas de plan gratuit : tu vois tout ici, tu lances avec une formule. Sans engagement, satisfait ou remboursé.</p>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {PLANS5.map((p) => {
            const hot = 'featured' in p && p.featured
            return (
              <div key={p.id} className={`relative flex flex-col rounded-3xl p-7 ${hot ? 'bg-empire text-black' : 'bg-[#0f0f10]'}`}>
                <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${hot ? 'text-black/60' : 'text-neutral-500'}`}>{p.tag}</p>
                <p className="mt-3 text-lg font-medium">{p.name}</p>
                <p className={`${display} mt-1 text-6xl tabular-nums`}>{p.price} €</p>
                <p className={`mt-1 text-sm ${hot ? 'text-black/70' : 'text-neutral-500'}`}>par mois · {p.rhythm}</p>
                <p className={`mt-5 text-sm ${hot ? 'text-black/80' : 'text-neutral-400'}`}>Environ <b className={hot ? 'text-black' : 'text-white'}>{p.volume} contenus par mois</b>, montés, écrits et publiés.</p>
                <ul className="mt-6 flex-1 space-y-3">
                  {p.items.map((x) => <li key={x} className={`flex items-start gap-3 text-sm ${hot ? 'text-black' : 'text-neutral-300'}`}><span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${hot ? 'bg-black text-empire' : 'bg-empire text-black'}`}><Check className="h-3 w-3" strokeWidth={3} /></span>{x}</li>)}
                </ul>
                <button type="button" onClick={() => onPick(p.id)} className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold transition hover:brightness-110 ${hot ? 'bg-black text-white' : 'bg-white text-black'}`}>Commencer à {euro(p.price)} <ArrowRight className="h-4 w-4" /></button>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function Final({ account, profile, profileLoading, onGo, onChange, onMore, onSee }: AccountApi) {
  return (
    <section className="px-4 py-24 text-center sm:px-6 md:py-32">
      <div className="mx-auto flex max-w-3xl flex-col items-center">
        <h2 className={`${display} text-balance text-4xl sm:text-5xl lg:text-6xl`}>
          <span className="block">Donne ton compte.</span><span className="block text-empire">Regarde ce que ça donne chez toi.</span>
        </h2>
        <div className="mt-10 flex w-full justify-center">
          {account ? <ConnectedCard account={account} profile={profile} loading={profileLoading} onChange={onChange} onMore={onMore} onSee={onSee} /> : <AccountField onGo={onGo} />}
        </div>
      </div>
    </section>
  )
}

/**
 * Le menu Fonctionnalités du header : les quatre transformations, chaque fonctionnalité avec son icône. Un clic ouvre sa scène.
 * Le recentrage du panneau est dans l'animation (`x: '-50%'`) : un `-translate-x-1/2` Tailwind serait écrasé par le transform de framer-motion.
 */
function FeaturesMenu({ onPick }: { onPick: (tab: TabId, line: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <div ref={ref}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-sm font-medium text-neutral-300 hover:text-white md:px-3">
        Fonctionnalités <ChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 6, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 6, x: '-50%' }} transition={{ duration: 0.18, ease }} className="fixed left-1/2 top-[64px] z-50 max-h-[calc(100dvh-80px)] w-[min(64rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-white/10 bg-[#0f0f10] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {TABS.map((t) => (
                <div key={t.id}>
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{t.title}{t.soon && <span className="ml-1.5 normal-case tracking-normal text-neutral-600">· bêta</span>}</p>
                  <ul className="space-y-0.5">
                    {t.lines.map((l) => (
                      <li key={l.id}>
                        <button type="button" onClick={() => { setOpen(false); onPick(t.id, l.id) }} className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm text-neutral-300 transition hover:bg-white/[0.05] hover:text-white">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/[0.06] text-neutral-400 transition group-hover:bg-empire group-hover:text-black"><l.icon className="h-3.5 w-3.5" /></span>
                          {l.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Shell() {
  const { user, paid, reset, setHandle } = useEmpire()
  const [account, setAccount] = useState<Account | null>(null)
  // Le profil réel du visiteur : lu sur son compte dès qu'il donne son @, gardé sur l'appareil, et servi aux scènes.
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const profileReq = useRef(0)
  // La porte : compte, puis formule, puis « c'est lancé ». `ask` dit ce que la personne a demandé, pour le dire dans chaque étape.
  const [step, setStep] = useState<'signup' | 'pay' | 'launched' | 'beta' | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [plan, setPlan] = useState<Plan5Id>('growth')
  // L'offre de bienvenue s'ouvre la première fois qu'un compte est lu sur cet appareil, et ne se rouvre jamais pour ce compte.
  const [offer, setOffer] = useState<WelcomeOffer | null>(null)
  // L'outil ouvert : la personne fait la chose sur ses vraies données, puis paie pour voir le résultat.
  const [tool, setTool] = useState<string | null>(null)
  const toolBeta = useRef(false)
  const openOffer = (handle: string) => {
    const k = `empire_v5_offer_${handle.toLowerCase()}`
    let until = 0
    try { until = Number(localStorage.getItem(k)) || 0 } catch { /* stockage refusé */ }
    if (!until) { until = Date.now() + WELCOME_OFFER_MS; try { localStorage.setItem(k, String(until)) } catch { /* l'offre vaut pour cette visite */ } }
    setOffer(until > Date.now() ? { plan: 'growth', firstMonth: WELCOME_FIRST_MONTH, until } : null)
  }
  const see = () => document.getElementById('scene')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  // Le compte reste sur cet appareil : en revenant, la personne se retrouve reliée.
  useEffect(() => {
    const a = loadAccount()
    if (a) { setAccount(a); setHandle(a.handle) }
    const p = loadProfile()
    if (a && p && p.handle.toLowerCase() === a.handle.toLowerCase()) {
      setProfile(p); openOffer(a.handle)
      // Un profil gardé depuis plus de 6 h est relu en fond : ses vues et ses posts ont bougé.
      if (Date.now() - (p.fetchedAt || 0) > 6 * 3600 * 1000) {
        const req = ++profileReq.current
        fetchProfile(a.net, a.handle).then((np) => { if (np && req === profileReq.current) { setProfile(np); saveProfile(np) } })
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const go = (a: Account | null, scroll = true) => {
    setAccount(a); setHandle(a?.handle || 'toi')
    try { if (a) localStorage.setItem(ACC_KEY, JSON.stringify(a)); else localStorage.removeItem(ACC_KEY) } catch { /* stockage refusé : le compte vaut pour cette visite */ }
    // On va lire son compte. Une réponse d'un @ précédent, arrivée en retard, est ignorée.
    const req = ++profileReq.current
    setProfile(null); saveProfile(null)
    if (a) {
      setProfileLoading(true)
      fetchProfile(a.net, a.handle).then((p) => {
        if (req !== profileReq.current) return
        setProfile(p); saveProfile(p); setProfileLoading(false)
        if (p) openOffer(a.handle)
      })
    } else setProfileLoading(false)
    if (scroll) see()
  }
  const change = () => { setAccount(null); setProfile(null); setOffer(null); setProfileLoading(false); profileReq.current++; try { localStorage.removeItem(ACC_KEY) } catch { /* rien à retirer */ } saveProfile(null) }
  /** Lancer quelque chose : voir était gratuit, obtenir demande un compte, garder demande une formule. Déjà payé : c'est lancé tout de suite. */
  const launch: Launch = (what) => {
    setAsk({ ...what, handle: account?.handle ?? null })
    setStep(!user ? 'signup' : !paid ? 'pay' : 'launched')
  }
  const more = () => launch({ label: 'tes autres réseaux' })
  const takeOffer = () => { setPlan('growth'); launch({ label: 'Empire Growth' }) }
  const acc: AccountApi = { account, profile, profileLoading, offer, onTakeOffer: takeOffer, onGo: go, onChange: change, onMore: more, onSee: see }
  useEffect(() => { document.body.style.overflow = step || tool ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [step, tool])
  const [jump, setJump] = useState<Jump | null>(null)
  const close = () => setStep(null)

  return (
    <main className="min-h-screen bg-[#090909] text-white selection:bg-empire selection:text-black">
      <ProfileProvider profile={profile}>
      <style dangerouslySetInnerHTML={{ __html: '[data-chrome="header"],[data-chrome="header"] *{display:none!important}' }} />

      <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#090909]/90 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 md:gap-6">
            <a href="#top" className="text-lg font-bold tracking-tight md:text-xl">Empire</a>
            <FeaturesMenu onPick={(tab, line) => setJump({ tab, line, k: Date.now() })} />
            <a href="#prix" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-neutral-300 hover:text-white md:block">Tarifs</a>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <button type="button" onClick={() => { reset(); change(); setStep(null); try { Object.keys(localStorage).filter((k) => k.startsWith('empire_v5_offer_')).forEach((k) => localStorage.removeItem(k)) } catch { /* rien */ } window.scrollTo({ top: 0 }) }} className="hidden text-xs text-neutral-600 hover:text-neutral-400 lg:block">Maquette · recommencer</button>
            {account && (
              <a href="#top" className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] py-1 pl-1 pr-3 text-sm font-medium">{profile?.photo ? <img src={profile.photo} alt="" className="h-6 w-6 rounded-full object-cover" /> : <span className="flex h-6 w-6 items-center justify-center rounded-full bg-empire text-xs font-bold uppercase text-black">{account.handle[0]}</span>}<span className="hidden max-w-[9rem] truncate sm:inline">{profile?.firstName || `@${account.handle}`}</span><span className="h-1.5 w-1.5 rounded-full bg-empire" /></a>
            )}
            {paid
              ? <a href="https://app.empire-internet.com/" className="rounded-xl bg-empire px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110">Ouvrir mon Empire</a>
              : <button type="button" onClick={() => launch({ label: 'Empire' })} className="rounded-xl bg-empire px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110">S’inscrire</button>}
          </div>
        </nav>
      </header>

      <div id="top" />
      <Hero {...acc} />
      <div className="px-4 pb-6 sm:px-6 md:pb-10"><div className="mx-auto max-w-5xl"><FeaturedInSection variant="monochrome" /></div></div>
      <Scene jump={jump} onTry={(id, beta) => { toolBeta.current = beta; setTool(id) }} />
      <div data-home-section="results"><CaseStudiesSection includeTestimonials /></div>
      <Prices onPick={(id) => { setPlan(id); launch({ label: `Empire ${PLANS5.find((x) => x.id === id)!.name}` }) }} />
      <Final {...acc} />
      <FAQSection variant="home" />

      {tool && (
        <ToolSheet
          key={tool}
          id={tool}
          onClose={() => setTool(null)}
          requestAccount={(net, handle) => go({ net, handle } as Account, false)}
          onPay={(what) => { if (toolBeta.current) setStep('beta'); else launch(what) }}
        />
      )}
      <AnimatePresence>
        {step === 'signup' && <SignupGate key="signup" ask={ask} onClose={close} onDone={() => setStep('pay')} />}
        {step === 'pay' && <PayGate key="pay" ask={ask} initial={plan} offer={offer} onClose={close} onPaid={(id) => { setPlan(id); setTool(null); setStep('launched') }} />}
        {step === 'launched' && <LaunchedSheet key="launched" ask={ask} plan={plan} onClose={close} />}
        {step === 'beta' && <BetaGate key="beta" onClose={close} />}
      </AnimatePresence>
      </ProfileProvider>
    </main>
  )
}

export default function V5Client() {
  return <StateProvider><Shell /></StateProvider>
}
