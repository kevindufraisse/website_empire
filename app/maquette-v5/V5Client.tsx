'use client'

/**
 * MAQUETTE V5 (pas branchée) : une phrase, un champ, une scène.
 * La scène reprend le langage du site : un grand titre en deux tons, un grand téléphone à écran clair,
 * rien d'autre. Trois onglets, un par transformation. Un seul bouton par zone.
 */

import { createContext, useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { AnimatePresence, MotionConfig, motion, useInView, useIsPresent, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import {
  ArrowDown, ArrowRight, Bot, Camera, Check, ChevronDown, Clapperboard, Film, Hand, LayoutGrid, Link as LinkIcon,
  Mail, MessageSquare, Pencil, Plus, RefreshCw, RotateCw, Search, Share2, ShoppingBag, Sparkles, Users, X,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import FeaturedInSection from '@/components/FeaturedInSection'
import { MonthlyEstimate, Savings } from './savings'
import { StateProvider, useEmpire } from '../maquette-v2/state'
import { NetIcon, type Net } from '../maquette-v2/ui'
import { type Ask, BetaGate, LaunchedSheet, Modal, OfferGate, TrialGate, PLANS5, type Plan5Id, PayGate, SignupGate, WELCOME_FIRST_MONTH, WELCOME_OFFER_MS, type WelcomeOffer, euro } from './gates'

/** Un seul prix sur le site : « Tout Empire pendant 7 jours, 49 € au lieu de 499 € » (Kevin, 16 décembre 2026). false remet la grille des 3 offres. */
const SINGLE_PRICE = true
import { FilmSheet, type FilmAsk } from './film'
import { ACTION_FEATURE, contextOffer, maxOffer, savedEmail, seasonOfferEmoji, seasonOfferName, toolAction, type ActionKey, type OfferId } from './offers'
import { OPEN_TOOL_EVENT, ToolSheet, seedReel } from './tools5'
import { median } from './insight'
import { AnalysisSheet, LiveReveal, ReelWall } from './reveal'
import { MonthBeforeAfter } from './month'
import { ChainCtx, Phone, SpeedCtx } from './phone'
import { D_KEYWORD, D_LINK, D_MAIL, D_SALES, D_WELCOME, KeywordScene, LinkScene, MailScene, SalesScene, WelcomeScene } from './simple3'
import { CloneScene, CopyScene, D_CLONE, D_COPY, D_FORMATS, D_LONG, FormatsScene, LongScene } from './simple1'
import { AutoReactHomeScene, D_AUTOREAC_HOME } from './simple4'
import { Distribution } from './distribution'
import { SearchShowcase, Showcase } from './showcase'
import { D_MCP, D_NETS, D_RECYCLE, D_SHOOT, D_TRIAL, McpScene, NetworksScene, RecycleScene, ShootScene, TrialScene } from './simple2'
import { NetDot } from './scenes2'
import {
  type AutoCompetitor, type CompetitorsState, type Profile, CompetitorsProvider, EXAMPLE_COMPETITORS, EXAMPLE_PROFILE, NicheAsk, ProfileProvider,
  fetchInsight, fetchProfile, fetchQuickNiche, warmProfile, findCompetitors, fmtViews, InsightProvider, loadProfile, needsNiche, saveProfile,
  type Insight, type InsightState, type QuickNiche, type Reel, useInsight, useCompetitors, useProfile,
} from './profile'


const ease = [0.22, 1, 0.36, 1] as const
const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'

/** Un bloc qui monte doucement en fondu quand il arrive à l'écran. */
function Rise({ children, className = '' }: { children: ReactNode; className?: string }) {
  const still = useReducedMotion()
  if (still) return <div className={className}>{children}</div>
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.7, ease }}>
      {children}
    </motion.div>
  )
}
const display = 'font-semibold tracking-[-0.045em] leading-[1.04]'

/* ------------------------------------------------------------------ */
/* Contenu                                                             */
/* ------------------------------------------------------------------ */

type Line = {
  id: string
  /** Le nom court de la fonctionnalité, dans l'index sous le titre. */
  label: string
  /** Ce que ça lui apporte, en une phrase : le gros titre du bloc. On comprend sans regarder l'animation. */
  gain: string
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
      { id: 'search', gain: 'Trouve ce qui devient viral dans ta niche', cta: 'Explorer la recherche virale', label: 'Recherche virale', icon: Search, a: 'Classe les posts viraux et suis les prochaines publications de leurs créateurs.', b: 'Retrouve les contenus qui marchent et ajoute tes préférés à tes idées.', usage: 'Tape un sujet pour explorer les réseaux. Compare les reels, les comptes et les publicités, puis ajoute un résultat à tes idées.', result: 'Une recherche, plusieurs réseaux', durations: [2300, 2300, 3200, 3200, 3000], Scene: SearchShowcase },
      { id: 'copy', gain: 'Copie ce qui a déjà fait 1 million de vues', cta: 'Copier un reel qui a percé', label: 'Refaire un reel viral', icon: Clapperboard, a: 'Reprends son montage avec tes mots et tes images.', b: 'Empire te donne son script, plan par plan, pour le tourner avec tes mots.', usage: 'Empire n’invente rien. Il relève l’accroche, le rythme et le montage d’un reel qui a marché. Toi, tu dis le texte avec tes mots.', result: 'Même montage, tes mots', durations: D_COPY, Scene: CopyScene },
      { id: 'clone', gain: 'Publie un reel sans allumer ta caméra', cta: 'Cloner un reel', label: 'Clone vidéo IA', icon: Sparkles, a: 'Envoie un reel et une photo de toi.', b: 'Il ressort avec ton visage et ta voix, sans que tu allumes la caméra.', usage: 'Tu colles le lien d’un reel. Il ressort avec ton visage et ta voix, sans allumer la caméra.', result: 'Aucune caméra allumée', durations: D_CLONE, Scene: CloneScene },
      { id: 'autoreact', gain: 'Filme-toi une fois, sois sur toutes les vidéos virales d’Internet', cta: 'Automatiser mes réactions', label: 'Réaction automatique', icon: RotateCw, a: 'Empire réutilise ta prise au-dessus de chaque reel.', b: 'Empire pose cette prise enregistrée sur chaque vidéo virale que tu choisis, sans refilmer.', usage: 'Tu filmes une seule prise de 2 minutes en regardant ton téléphone. Ensuite, chaque vidéo virale que tu envoies à Empire devient une réaction : ta tête en haut, la vidéo en bas, montée toute seule et rangée dans ton calendrier. Inclus dans Vues en abonnés.', result: 'Une prise, toutes les vidéos', durations: D_AUTOREAC_HOME, Scene: AutoReactHomeScene },
      { id: 'formats', gain: 'Une idée, quatre Reels', cta: 'Décliner mon idée', label: 'Formats qui percent', icon: LayoutGrid, a: 'Empire reprend le sujet d’un Reel viral et le décline en FAQ, tier list, « pour ou contre » et post illustré.', b: 'Tu parles 20 secondes, Empire monte.', usage: 'Empire prend ton idée, ou ton post qui a le plus marché, et la met dans les formats qui font le plus de vues sur Internet. Tu choisis, tu parles 20 secondes par format, Empire monte et publie.', result: '4 formats viraux, zéro montage', tool: 'formats', payload: { id: 'reaction' }, durations: D_FORMATS, Scene: FormatsScene },
      { id: 'long', gain: 'Fais-toi interviewer par l’IA', cta: 'Envoyer une vidéo en montage', label: 'Studio vidéo longue', icon: Film, a: 'Tu préfères un autre format long ? Notre équipe s’occupe du montage et découpe les meilleurs moments.', b: 'Montage et découpage inclus : une vingtaine de contenus, prêts dans ton calendrier.', usage: 'L’IA te pose les questions. Tu peux aussi envoyer une vidéo déjà tournée, une tier list, une réaction ou un cours. Une vraie personne, ta monteuse, découpe tes reels ; un rédacteur écrit tes posts LinkedIn et ta newsletter ; une relectrice vérifie tout. Tout arrive dans ton calendrier, il ne reste qu’à valider.', result: '19 contenus, faits par des humains', durations: D_LONG, Scene: LongScene },
      { id: 'mcp', gain: 'Pilote Empire en une phrase, depuis Claude', cta: 'Prendre Empire MCP', label: 'Empire MCP', icon: Bot, a: 'Tu parles à Claude, il pilote Empire.', b: 'Écrire un post, le programmer, voir tes leads : une phrase suffit.', usage: 'Tu connectes Empire à Claude une fois (connecteur MCP). Ensuite tu lui écris comme à un assistant : « écris un post sur mon dernier reel et programme-le demain 8 h », « combien de leads cette semaine ? ». Claude le fait dans ton compte Empire, et te demande ton accord avant de publier.', result: '1 phrase, 1 post programmé', durations: D_MCP, Scene: McpScene },
    ],
  },
  {
    id: 'statut', title: 'Vues en abonnés',
    lines: [
      { id: 'nets', gain: 'Sois omniprésent sur 7 réseaux, sans rien refaire', cta: 'Publier sur mes 7 réseaux', label: 'Multidiffusion', icon: Share2, a: 'Chaque jour, Empire publie ta vidéo sur 4 réseaux et en tire 3 posts pour LinkedIn, Threads et X.', b: 'Il part adapté sur Instagram, TikTok, YouTube, LinkedIn, X, Threads et Facebook.', usage: 'Tu pars d’une vidéo : Empire en tire le post LinkedIn, la version courte et la newsletter. Tu pars d’un texte : Empire trouve tout seul le reel viral qui l’illustre et monte ta vidéo. Tu valides une fois, tout part sur 7 réseaux.', result: '175 127 vues, 1 validation', tool: 'cascade', durations: D_NETS, Scene: NetworksScene },
      { id: 'repost', gain: 'Tes meilleurs posts repartent chercher des vues', cta: 'Relancer mes meilleurs posts', label: 'Recyclage automatique', icon: RefreshCw, a: 'Empire republie tes meilleurs posts, tout seul.', b: 'Ceux qui ont marché repartent chercher des vues des mois plus tard.', usage: 'Tu fixes la règle une fois, par exemple « plus de 10 000 vues ». Empire republie ces posts tout seul, au bon moment, sans que tu les reprogrammes.', result: '98 400 vues de plus', tool: 'repost', durations: D_RECYCLE, Scene: RecycleScene },
      { id: 'trial', gain: 'Republie tes Reels en mode essai', cta: 'Lancer mes reels d’essai', label: 'Reels d’essai', icon: Users, a: 'Empire publie tes Reels en essai auprès des non-abonnés. Suis les vues et les abonnements gagnés.', b: 'Suis les vues et les nouveaux abonnés.', usage: 'Instagram a un mode « essai » : le reel est montré seulement à des gens qui ne te suivent pas, sans apparaître sur ton profil. Empire y publie tes meilleurs reels tout seul.', result: '108 247 vues de nouveaux gens', tool: 'trial', durations: D_TRIAL, Scene: TrialScene },
      { id: 'shoot', gain: 'Une image pro sur chaque post, sans photographe', cta: 'Créer mes photos', label: 'Shooting photo IA', icon: Camera, a: 'Une photo de toi au téléphone suffit.', b: 'Empire crée l’image de chaque post, la miniature YouTube et la couverture du reel.', usage: 'Tu ajoutes une photo de toi, prise au téléphone. Sur chaque post, Empire crée la photo qui va avec : l’image du post LinkedIn, la miniature YouTube, la couverture du reel Instagram.', result: '4 images créées, sans photographe', durations: D_SHOOT, Scene: ShootScene },
    ],
  },
  {
    id: 'argent', title: 'Abonnés en clients',
    lines: [
      { id: 'welcome', gain: 'Un message automatique à chaque nouvel abonné', cta: 'Accueillir mes nouveaux abonnés', label: 'Bienvenue aux abonnés', icon: Hand, a: 'Empire envoie ton message et classe les réponses dans tes prospects.', b: 'Sa réponse arrive rangée dans tes leads.', usage: 'Tu écris ton message une fois. Empire l’envoie à chaque nouvel abonné, et sa réponse crée un lead rangé pour toi.', result: '263 abonnés accueillis ce mois', tool: 'welcome', durations: D_WELCOME, Scene: WelcomeScene },
      { id: 'sales', gain: 'Automatise tes posts de vente', cta: 'Lancer mes posts de vente', label: 'Posts de vente automatiques', icon: ShoppingBag, a: 'Un post a généré des ventes ? Programme-le chaque semaine, en story, en carrousel ou sur LinkedIn.', b: 'Sans que tu les reprogrammes.', usage: 'Tu choisis ce qu’Empire publie pour vendre : carrousel, reel, post ou story de vente, avec ton mot à commenter. Empire les range dans ton calendrier et les republie chaque semaine, sur tous tes réseaux.', result: '3 republications programmées', tool: 'salesrepost', durations: D_SALES, Scene: SalesScene },
      { id: 'keyword', gain: 'Un commentaire, un message privé', cta: 'Choisir mon mot-clé', label: 'Commentaire vers DM', icon: MessageSquare, a: 'Un mot-clé en commentaire déclenche un DM. Empire envoie ta ressource et ajoute le contact à tes prospects.', b: 'Empire lui envoie ta ressource en privé et récupère son email.', usage: 'Tu choisis un mot-clé. Dès que quelqu’un le commente, Empire répond sous le commentaire, vérifie l’abonnement, demande l’email et envoie ta ressource en privé.', result: '214 messages envoyés, 0 à la main', tool: 'magnet', payload: { keyword: 'PROMPT' }, durations: D_KEYWORD, Scene: KeywordScene },
      { id: 'mail', gain: 'Transforme ton meilleur reel en newsletter', cta: 'Écrire ma newsletter', label: 'Newsletter de vente', icon: Mail, a: 'Ton meilleur reel devient une newsletter.', b: 'Publiée sur Substack en un clic, avec ton lien suivi.', usage: 'Empire écrit ta newsletter à partir de ton reel. Tu la sélectionnes dans ton calendrier, tu cliques Publier : elle part sur Substack, gratuit, avec ton lien suivi jusqu’au rendez-vous.', result: '64 clics, 4 rendez-vous', durations: D_MAIL, Scene: MailScene },
      { id: 'link', gain: 'Chaque lien suivi, tes posts les plus rentables republiés', cta: 'Activer la promotion automatique', label: 'Liens suivis', icon: LinkIcon, a: 'Ton lien finit chaque post, chaque clic est compté.', b: 'Empire republie les posts qui ont le plus cliqué et le plus vendu.', usage: 'Tu actives la promotion automatique une fois. Empire ajoute ton lien à la fin de chaque post, et chaque clic est compté, jusqu’au rendez-vous et à la vente que ça te rapporte.', result: '37 clics, 3 rendez-vous, 1 vente', tool: 'link', durations: D_LINK, Scene: LinkScene },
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

/** Au-dessus du champ du Hero, à la main : « Ajoute ton compte pour voir comment on fait », et une flèche vers le champ. */
function AddAccountArrow() {
  const still = useReducedMotion()
  return (
    <div aria-hidden className="pointer-events-none -mt-2 mb-1 flex items-end justify-center gap-1 text-empire">
      <motion.span initial={still ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay: 1.4 }} className="-rotate-3 whitespace-nowrap text-[1.08rem] leading-none sm:text-[1.85rem]" style={{ fontFamily: 'var(--font-caveat)' }}>Ajoute ton compte pour voir comment on fait</motion.span>
      <svg width="44" height="46" viewBox="0 0 44 46" fill="none" className="mb-[-14px] h-[34px] w-[32px] shrink-0 sm:h-[46px] sm:w-[44px]">
        <motion.path d="M4 6 C 26 4, 36 16, 32 40" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease, delay: 1.8 }} />
        <motion.path d="M24 32 L 32 41 L 39 31" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" initial={still ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.3, ease, delay: 2.35 }} />
      </svg>
    </div>
  )
}

function AccountField({ onGo, cta = 'Analyser mon compte', hint = false, stacked = false, big = false }: { onGo: (a: Account | null) => void; cta?: string; hint?: boolean; stacked?: boolean; big?: boolean }) {
  const [h, setH] = useState('')
  // Le réseau se devine tout seul : un lien dit d'où il vient, un @ seul est un Instagram. Les icônes ne servent qu'à corriger.
  const [picked, setPicked] = useState<AccNet | null>(null)
  const net: AccNet = netOf(h) || picked || 'instagram'
  const typed = !!handleOf(h)
  // Dès qu'il s'arrête de taper (ou colle son lien), Empire commence à lire son compte : le clic ne fait plus attendre.
  const pasted = useRef(false)
  useEffect(() => {
    const handle = handleOf(h)
    if (!/^[A-Za-z0-9._-]{3,60}$/.test(handle)) return
    const t = setTimeout(() => warmProfile(net, handle), pasted.current ? 100 : 800)
    pasted.current = false
    return () => clearTimeout(t)
  }, [h, net])
  const submit = () => { const handle = handleOf(h); onGo(handle ? { handle, net } : null) }
  return (
    <div data-account-field className="relative w-full max-w-2xl">
      {hint && <StartHint />}
      <form onSubmit={(e) => { e.preventDefault(); submit() }} className={`flex w-full flex-col gap-2 rounded-2xl border border-empire/50 bg-[#101012] p-2 text-left shadow-[0_0_0_5px_rgba(218,252,104,0.07),0_24px_60px_rgba(0,0,0,0.55)] focus-within:border-empire ${stacked ? '' : 'sm:flex-row sm:items-center'}`}>
        <div className="flex min-w-0 flex-1 items-center gap-2 pl-2">
          <input value={h} aria-label="Ton compte Instagram, TikTok, LinkedIn ou YouTube" onPaste={() => { pasted.current = true }} onChange={(e) => { setH(e.target.value); if (netOf(e.target.value)) setPicked(null) }} placeholder="@toncompte ou ton lien" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="url" enterKeyHint="go" className="min-w-0 flex-1 bg-transparent py-3 text-base text-white placeholder:text-neutral-500 focus:outline-none sm:text-lg" />
          <span role="radiogroup" aria-label="Réseau" className="flex shrink-0 items-center gap-0.5 [&_svg]:h-5 [&_svg]:w-5">
            {ACC_NETS.map(({ n }) => (
              <button key={n} type="button" role="radio" aria-checked={typed && n === net} aria-label={n} onClick={() => setPicked(n)} className={`rounded-md p-0.5 transition ${typed && n === net ? 'opacity-100 ring-2 ring-empire' : typed ? 'opacity-25 hover:opacity-70' : 'opacity-60'}`}><NetIcon n={n as Net} /></button>
            ))}
          </span>
        </div>
        <button type="submit" className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-empire font-bold text-black transition hover:brightness-110 ${big ? 'px-7 py-4 text-lg shadow-[0_0_40px_-6px_rgba(218,252,104,0.75)]' : 'px-6 py-3.5 text-base'}`}>{cta} <ArrowRight className="h-4 w-4" /></button>
      </form>
    </div>
  )
}

/**
 * Quand on clique un outil sans avoir mis son compte : une popup qui le demande, pour tester l'outil sur ses vrais posts.
 * Sans compte réseau, on laisse son email et on voit l'outil sur un exemple. Pendant la lecture du compte, sa photo dans un anneau.
 */
type GateState = { id: string; label: string; Icon: ComponentType<{ className?: string }>; waiting?: boolean; account?: Account }
function TryGate({ gate, profile, steps, onAccount, onEmail, onClose }: { gate: GateState; profile: Profile | null; steps: { label: string; done: boolean }[]; onAccount: (a: Account) => void; onEmail: (email: string) => void; onClose: () => void }) {
  const still = useReducedMotion()
  const [mode, setMode] = useState<'account' | 'email'>('account')
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const { Icon } = gate
  const nets: Net[] = ['instagram', 'tiktok', 'linkedin', 'youtube']
  const sendEmail = async () => {
    const e = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(e)) return
    setSending(true)
    try { await fetch('/api/maquette/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, feature: gate.label }) }) } catch { /* le test s'ouvre quand même */ }
    onEmail(e)
  }
  return (
    <Modal onClose={onClose}>
      {/* L'outil au centre, ses réseaux qui tournent autour. */}
      <div className="relative mx-auto mb-5 mt-1 h-28 w-28">
        <motion.div className="absolute inset-0" animate={still ? undefined : { rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}>
          {nets.map((n, i) => {
            const a = (i / nets.length) * Math.PI * 2
            return <span key={n} className="absolute left-1/2 top-1/2 -ml-3.5 -mt-3.5 flex h-7 w-7 items-center justify-center rounded-lg bg-[#16161a] ring-1 ring-white/10 [&_svg]:h-4 [&_svg]:w-4" style={{ transform: `translate(${Math.cos(a) * 50}px, ${Math.sin(a) * 50}px)` }}><motion.span animate={still ? undefined : { rotate: -360 }} transition={{ duration: 14, repeat: Infinity, ease: 'linear' }} className="flex"><NetIcon n={n} /></motion.span></span>
          })}
        </motion.div>
        {gate.waiting && <motion.span aria-hidden className="absolute inset-[18px] rounded-[1.4rem] border-2 border-transparent border-t-empire border-r-empire/40" animate={{ rotate: 360 }} transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }} />}
        <span className="absolute inset-[26px] flex items-center justify-center overflow-hidden rounded-2xl bg-empire text-black shadow-[0_0_40px_rgba(218,252,104,0.45)]">
          {gate.waiting
            ? (profile?.photo ? <img src={profile.photo} alt="" className="h-full w-full object-cover" /> : <span className="text-2xl font-bold uppercase">{(gate.account?.handle || '?')[0]}</span>)
            : <Icon className="h-7 w-7" />}
        </span>
      </div>
      <p className="text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-empire">{gate.label}</p>
      {gate.waiting ? (
        <div className="text-center">
          <h2 className={`${display} mt-2 text-balance text-2xl sm:text-3xl`}>On prépare l'outil sur @{gate.account?.handle}</h2>
          <p className="mt-2 text-sm text-neutral-400">Il s'ouvre avec tes vrais posts dans quelques secondes.</p>
          <ul className="mx-auto mt-5 w-fit space-y-2 text-left">
            {steps.map((st, k) => {
              const cur = !st.done && steps.slice(0, k).every((x) => x.done)
              return (
                <li key={st.label} className={`flex items-center gap-2.5 text-sm transition ${st.done ? 'text-white' : cur ? 'text-neutral-200' : 'text-neutral-600'}`}>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full ${st.done ? 'bg-empire text-black' : 'bg-white/10'}`}>
                    {st.done ? <Check className="h-3 w-3" strokeWidth={3.5} /> : cur ? <motion.span className="h-2.5 w-2.5 rounded-full border-2 border-white/30 border-t-white" animate={{ rotate: 360 }} transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }} /> : null}
                  </span>
                  {st.label}
                </li>
              )
            })}
          </ul>
        </div>
      ) : mode === 'account' ? (
        <div className="text-center">
          <h2 className={`${display} mt-2 text-balance text-2xl sm:text-3xl`}>Teste-le sur ton compte.</h2>
          <p className="mx-auto mt-2 max-w-sm text-balance text-sm text-neutral-400">Colle ton Instagram, TikTok, LinkedIn ou YouTube : Empire prépare l'outil avec tes vrais posts.</p>
          <div className="mt-5 flex justify-center"><AccountField stacked onGo={(a) => (a ? onAccount(a) : setMode('email'))} /></div>
        </div>
      ) : (
        <div className="text-center">
          <h2 className={`${display} mt-2 text-balance text-2xl sm:text-3xl`}>Pas encore de compte ?</h2>
          <p className="mx-auto mt-2 max-w-sm text-balance text-sm text-neutral-400">Laisse ton email : tu vois l'outil sur un exemple, et on te garde ta place.</p>
          <form onSubmit={(e) => { e.preventDefault(); sendEmail() }} className="mx-auto mt-5 flex max-w-sm flex-col gap-2">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="ton@email.fr" className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base text-white placeholder:text-neutral-600 focus:border-empire/60 focus:outline-none" />
            <button type="submit" disabled={sending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-3 font-bold text-black hover:brightness-110 disabled:opacity-60">Voir l'outil <ArrowRight className="h-4 w-4" /></button>
          </form>
          <button type="button" onClick={() => setMode('account')} className="mt-3 text-sm text-neutral-400 underline decoration-neutral-600 underline-offset-4 hover:text-white">J'ai un compte, je le mets</button>
        </div>
      )}
    </Modal>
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
 * L'offre qui apparaît dès que son compte est lu : le premier mois de Growth à prix réduit, 15 minutes.
 * Le compte à rebours fini, elle ne disparaît pas : elle repasse au prix normal, le bouton reste.
 */
function WelcomeOfferCard({ offer, onTake }: { offer: WelcomeOffer; onTake: () => void }) {
  const { left, text } = useCountdown(offer.until)
  const growth = PLANS5.find((x) => x.id === offer.plan)!
  const live = left > 0
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease, delay: 0.15 }} className="mt-3 flex w-full max-w-xl flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-white/15 bg-[#101012] p-3 pl-4 text-left">
      <p className="min-w-0 flex-1 text-[15px] text-neutral-200">
        {live
          ? <>Tout débloquer : ton 1er mois de <b className="text-white">{growth.name}</b> à <b className="text-white">{offer.firstMonth} €</b> <span className="text-neutral-500 line-through">{growth.price} €</span></>
          : <>Tout débloquer avec <b className="text-white">{growth.name}</b> · <b className="text-white">{growth.price} €</b>/mois, sans engagement</>}
      </p>
      {live && <span className="rounded-md bg-white/[0.06] px-2 py-1 font-mono text-sm tabular-nums text-neutral-300">{text}</span>}
      <button type="button" onClick={onTake} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-2.5 font-semibold text-black transition hover:brightness-110 sm:w-auto">{live ? 'Prendre l’offre' : 'Commencer'} <ArrowRight className="h-4 w-4" /></button>
    </motion.div>
  )
}

/**
 * Une fois le compte donné : une ligne, qui dit clairement qu'il est connecté. Les autres réseaux tiennent dans un petit bouton.
 * Le bouton « Voir sur mon compte » n'est qu'en bas de page : en haut, c'est le scan qui mène à la suite.
 */
function ConnectedCard({ account, profile, loading, onChange, onMore, onSee, seeButton = false }: { account: Account; profile: Profile | null; loading: boolean; onChange: () => void; onMore: () => void; onSee: () => void; seeButton?: boolean }) {
  const others = ACC_NETS.filter((x) => x.n !== account.net)
  const ins = useInsight()
  const comp = useCompetitors()
  const loadCtx = useContext(LoadCtx)
  const [fix, setFix] = useState(false)
  const tagline = profile ? (ins.value?.tagline || '').trim() : ''
  const [photoBroken, setPhotoBroken] = useState(false)
  const photo = profile?.photo && !photoBroken ? profile.photo : null
  // La première fois que son compte est lu : une petite fête, pour qu'il sache sans hésiter qu'il est connecté.
  const still = useReducedMotion()
  const [party, setParty] = useState(false)
  useEffect(() => {
    if (!profile) return
    const k = `empire_v5_connected_${profile.handle.toLowerCase()}`
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1') } catch { /* fête quand même */ }
    setParty(true)
    const t = setTimeout(() => setParty(false), 2600)
    return () => clearTimeout(t)
  }, [profile?.handle]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={party && !still ? { opacity: 1, y: 0, scale: [1, 1.025, 1] } : { opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }}
      className={`relative w-full max-w-xl rounded-2xl border bg-[#101012] px-3 py-2.5 text-left transition-shadow duration-700 ${profile ? 'border-empire/40' : 'border-white/15'} ${party ? 'shadow-[0_0_0_4px_rgba(218,252,104,0.18),0_0_60px_rgba(218,252,104,0.25)]' : ''}`}>
      <AnimatePresence>{party && !still && <ConnectBurst key="burst" />}</AnimatePresence>
      <div className="flex items-center gap-3">
        {/* Sa vraie photo dès qu'on l'a ; son initiale en attendant, ou si le réseau n'en rend pas. */}
        <span className={`relative flex h-10 w-10 shrink-0 items-center justify-center overflow-visible rounded-full text-lg font-bold uppercase text-black ${photo ? '' : 'bg-empire'} ${loading ? 'animate-pulse' : ''}`}>
          {photo ? <img src={photo} alt="" onError={() => setPhotoBroken(true)} className="h-10 w-10 rounded-full object-cover" /> : account.handle[0]}
          <span className="absolute -bottom-1.5 -right-1.5 origin-bottom-right scale-[0.55] rounded-md bg-[#101012] ring-[3px] ring-[#101012]"><NetIcon n={account.net as Net} /></span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-tight">{profile?.name || `@${account.handle}`}</p>
          {/* Ce qu'Empire a compris de lui, comme sous un nom de profil. Corrigeable d'un clic. */}
          {tagline ? (
            <motion.button type="button" initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} onClick={() => setFix((v) => !v)} disabled={!comp.askNiche} title={comp.askNiche ? 'Corriger' : undefined}
              className="group mt-0.5 flex max-w-full items-center gap-1 text-[13px] text-neutral-300 enabled:hover:text-white">
              <span className="truncate">{tagline}</span>{comp.askNiche && <Pencil className="h-3 w-3 shrink-0 opacity-0 transition group-hover:opacity-100" />}
            </motion.button>
          ) : profile && ins.loading ? <span className="mt-1 block h-3 w-40 animate-pulse rounded bg-white/10" /> : null}
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-neutral-400">
            {loading
              ? <><span className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-empire border-t-transparent" /><span>On lit ton compte{SHOW_SECONDS ? <> · <span className="text-empire"><LeftText until={loadCtx.until} on={loading} /></span></> : '…'}</span></>
              : profile
                ? <><motion.span initial={party && !still ? { scale: 0, rotate: -90 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 14, delay: 0.15 }} className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-empire"><Check className="h-3 w-3 text-black" strokeWidth={3.5} /></motion.span><span className="font-semibold text-empire">Connecté</span><span className="truncate">· @{profile.handle}{profile.followers ? ` · ${fmtViews(profile.followers)} abonnés` : ''}</span></>
                : <span className="truncate">@{account.handle} · compte illisible</span>}
          </p>
        </div>
        {/* Un seul compte suffit pour essayer : pas d'appel à connecter les autres réseaux ici. Changer de compte reste possible, discret. */}
        <button type="button" onClick={onChange} className="shrink-0 self-start text-[11px] text-neutral-600 transition hover:text-neutral-300">changer</button>
      </div>
      {fix && comp.askNiche && <NicheAsk className="mt-2.5" onAsk={(n) => { comp.askNiche?.(n); setFix(false) }} />}
      {/* Compte illisible : il peut toujours regarder sur un exemple, comme avant de l'avoir tapé. */}
      {seeButton && <button type="button" onClick={onSee} className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-2.5 font-semibold text-black transition hover:brightness-110">Voir sur mon compte <ArrowRight className="h-4 w-4" /></button>}
    </motion.div>
  )
}

/** Des confettis qui partent de sa photo, une seule fois : « c'est bon, on a ton compte ». */
const BURST = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2 + (i % 2 ? 0.2 : 0)
  const d = 46 + (i % 3) * 22
  return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.7, c: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#dafc68' : '#a3e635', s: 4 + (i % 3) * 2, r: i * 37 }
})
function ConnectBurst() {
  return (
    <span aria-hidden className="pointer-events-none absolute left-8 top-1/2 z-10">
      <motion.span initial={{ scale: 0.4, opacity: 0.9 }} animate={{ scale: 3.2, opacity: 0 }} transition={{ duration: 0.9, ease: 'easeOut' }} className="absolute -left-5 -top-5 h-10 w-10 rounded-full border-2 border-empire" />
      {BURST.map((b, i) => (
        <motion.span key={i} initial={{ x: 0, y: 0, opacity: 1, scale: 0.6, rotate: 0 }} animate={{ x: b.x, y: b.y, opacity: 0, scale: 1, rotate: b.r }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.05 + (i % 4) * 0.03 }}
          className="absolute rounded-[2px]" style={{ width: b.s, height: b.s * (i % 2 ? 1 : 2), background: b.c, left: -b.s / 2, top: -b.s / 2 }} />
      ))}
    </span>
  )
}

/** La photo d'un concurrent ; son initiale si le CDN la refuse (les avatars TikTok expirent vite). */
function CompDot({ photo, handle }: { photo: string | null; handle: string }) {
  const [bad, setBad] = useState(false)
  if (photo && !bad) return <img src={photo} alt="" onError={() => setBad(true)} className="h-7 w-7 rounded-full border-2 border-[#101012] object-cover" />
  return <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#101012] bg-white/15 text-[10px] font-bold uppercase">{handle[0]}</span>
}

/** Un nombre qui monte jusqu'à `to` à l'affichage. */
function CountUp({ to, ms = 1200 }: { to: number; ms?: number }) {
  const still = useReducedMotion()
  const [v, setV] = useState(still ? to : 0)
  useEffect(() => {
    if (still) { setV(to); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms))
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, ms, still])
  return <span className="tabular-nums">{fmtViews(v)}</span>
}

type Scan = { profile: Profile; example: boolean; failed: boolean }

/**
 * Sous sa carte : ce qui perce en ce moment chez les comptes comme lui, en vraies vignettes, avec leurs vues.
 * Pas ses propres posts (il les connaît) : les reels qu'Empire va l'aider à refaire. Un bouton descend vers les scènes.
 */
function ScanReveal({ scan, comp, failedNet }: { scan: Scan; comp: CompetitorsState; onFormats?: () => void; onWatch: (r?: Reel) => void; failedNet?: string }) {
  const { profile, example, failed } = scan
  return (
    <motion.div id="scan" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }} className="relative mt-4 w-full max-w-3xl text-left">
      {example && (
        <div className="mx-auto mb-3 flex max-w-xl items-center gap-2.5">
          {profile.photo && <img src={profile.photo} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />}
          <p className="text-[13px] text-neutral-300">
            {failed ? (failedNet === 'linkedin' ? 'LinkedIn ne laisse pas lire ce profil sans connexion. Essaie ton Instagram, ton TikTok ou ta chaîne YouTube. ' : 'On n’a pas pu lire ce compte (privé ou introuvable). ') : ''}
            <span className="font-semibold text-white">Exemple sur le compte de Kevin</span>, fondateur d’Empire. Colle ton @ pour voir le tien.
          </p>
        </div>
      )}
      {comp.needNiche && comp.askNiche && <NicheAsk className="mx-auto max-w-xl" onAsk={comp.askNiche} />}
    </motion.div>
  )
}

/** Un reel : sa vignette, et sa vraie vidéo qui joue tant que la souris est dessus (sur téléphone, en boucle quand il est à l'écran). */
function HoverReel({ reel }: { reel: Reel }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [on, setOn] = useState(false)
  const [bad, setBad] = useState(false)
  const play = () => { if (!reel.video || bad) return; setOn(true); requestAnimationFrame(() => ref.current?.play().catch(() => {})) }
  const stop = () => { setOn(false); const v = ref.current; if (v) { v.pause(); v.currentTime = 0 } }
  return (
    <span className="relative block" onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop}>
      <ReelImg src={reel.thumb} />
      {reel.video && !bad && (
        <video ref={ref} src={on ? reel.video : undefined} loop playsInline preload="none" onError={() => setBad(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${on ? 'opacity-100' : 'opacity-0'}`} />
      )}
    </span>
  )
}

/** Une vignette de reel : si le CDN la refuse (les vignettes TikTok expirent vite), un fond sombre plutôt qu'une image cassée. */
function ReelImg({ src }: { src: string }) {
  const [bad, setBad] = useState(false)
  if (!src || bad) return <span className="block aspect-[9/16] w-full bg-gradient-to-b from-white/10 to-white/[0.03]" />
  return <img src={src} alt="" onError={() => setBad(true)} className="aspect-[9/16] w-full object-cover" />
}

/**
 * La barre du bas : tant qu'il n'a pas donné son compte et que le champ n'est plus à l'écran, on lui redit où le coller.
 * Elle disparaît dès qu'un compte est relié, quand un champ est visible, ou s'il la ferme.
 */
function StickyAccountBar({ onGo }: { onGo: (a: Account) => void }) {
  const [show, setShow] = useState(false)
  // Fermée, elle ne revient plus pendant la visite.
  const [closed, setClosed] = useState(() => { try { return sessionStorage.getItem('empire_v5_bar_closed') === '1' } catch { return false } })
  const [h, setH] = useState('')
  useEffect(() => {
    const vis = new Set<Element>()
    let past = window.scrollY > 260
    // Sur téléphone, elle se range pendant les fonctionnalités : elle cachait le téléphone des cartes.
    let inScene = false
    const upd = () => setShow(past && vis.size === 0 && !inScene)
    const io = new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting) vis.add(e.target); else vis.delete(e.target) } upd() })
    document.querySelectorAll('[data-account-field], .empire-month-scene').forEach((el) => io.observe(el))
    const scene = document.getElementById('scene')
    const io2 = new IntersectionObserver((es) => { inScene = es.some((e) => e.isIntersecting); upd() }, { rootMargin: '-20% 0px -20% 0px' })
    if (scene) io2.observe(scene)
    const onScroll = () => { const p = window.scrollY > 260; if (p !== past) { past = p; upd() } }
    window.addEventListener('scroll', onScroll, { passive: true })
    upd()
    return () => { io.disconnect(); io2.disconnect(); window.removeEventListener('scroll', onScroll) }
  }, [])
  const close = () => { setClosed(true); try { sessionStorage.setItem('empire_v5_bar_closed', '1') } catch { /* navigation privée */ } }
  const submit = () => { const handle = handleOf(h); if (handle) onGo({ handle, net: netOf(h) || 'instagram' }) }
  return (
    <AnimatePresence>
      {show && !closed && (
        <motion.div key="sticky-account" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.25, ease }}
          className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:pb-5">
          <div className="mx-auto flex w-full max-w-xl items-center gap-1.5 rounded-2xl border border-empire/50 bg-[#101012]/95 p-1.5 shadow-[0_0_0_4px_rgba(218,252,104,0.08),0_20px_60px_rgba(0,0,0,0.7)]">
            <form onSubmit={(e) => { e.preventDefault(); submit() }} className="flex min-w-0 flex-1 items-center gap-1.5">
              <input value={h} onChange={(e) => setH(e.target.value)} aria-label="Ton compte Instagram, TikTok, LinkedIn ou YouTube" placeholder="Ton @ ou ton lien" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-base text-white placeholder:text-neutral-500 focus:outline-none" />
              <button type="submit" className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-empire px-3.5 py-2 text-sm font-bold text-black transition hover:brightness-110">Analyser mon compte</button>
            </form>
            <button type="button" onClick={close} aria-label="Fermer" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-neutral-400 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Son compte est lu : pendant qu'il scrolle, un bouton en bas le ramène à son analyse. */
function StickyAnalysisBar({ handle, photo, onSee }: { handle: string; photo?: string | null; onSee: () => void }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    let inScene = false
    const on = () => setShow(window.scrollY > 600 && !inScene)
    const visible = new Set<Element>()
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target)
        else visible.delete(entry.target)
      }
      inScene = visible.size > 0
      on()
    })
    document.querySelectorAll('#scene, .empire-month-scene').forEach(el => observer.observe(el))
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => { observer.disconnect(); window.removeEventListener('scroll', on) }
  }, [])
  return (
    <AnimatePresence>
      {show && (
        <motion.div key="sticky-analysis" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.25, ease }} className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:pb-5">
          <button type="button" onClick={onSee} className="mx-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-empire/50 bg-[#101012]/95 p-1.5 pl-2 text-left shadow-[0_0_0_4px_rgba(218,252,104,0.08),0_20px_60px_rgba(0,0,0,0.7)]">
            {photo ? <img src={photo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-empire text-sm font-bold uppercase text-black">{handle[0]}</span>}
            <span className="min-w-0 flex-1 truncate text-sm text-neutral-300">L’analyse de <b className="text-white">@{handle}</b> est prête</span>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-empire px-3.5 py-2 text-sm font-bold text-black">Voir mon analyse <ArrowRight className="h-4 w-4" /></span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/**
 * Pendant que son compte se lit (20 à 40 s) : sa photo, sur le côté, dans un anneau qui se remplit,
 * avec l'étape en cours. Visible où qu'il soit sur la page. Une fois tout prêt, il reste sa photo cochée,
 * qui ramène en haut.
 */
function LoadTracker({ steps, photo, name }: { steps: { label: string; done: boolean; busy: boolean }[]; photo?: string | null; name: string }) {
  const done = steps.filter((x) => x.done).length
  const all = done === steps.length
  // Une fois tout prêt, il disparaît : sa photo cochée recouvrait les boutons sur les petits écrans.
  if (all) return null
  // Plus de message une fois tout prêt (ni au rechargement) : il ne reste que sa photo cochée.
  const small = all
  const cur = steps.find((x) => !x.done)
  const R = 26
  const C = 2 * Math.PI * R
  const pct = Math.max(0.06, done / steps.length)
  const avatar = (
    <span className="relative flex h-[60px] w-[60px] shrink-0 items-center justify-center">
      <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90">
        <circle cx="30" cy="30" r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
        <motion.circle cx="30" cy="30" r={R} fill="none" stroke="#dafc68" strokeWidth="3" strokeLinecap="round" strokeDasharray={C}
          initial={false} animate={{ strokeDashoffset: C * (1 - pct) }} transition={{ duration: 0.8, ease }} />
      </svg>
      {!all && <motion.span className="absolute inset-0 rounded-full border-2 border-transparent border-t-empire/70" animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }} />}
      {photo ? <img src={photo} alt="" className="h-11 w-11 rounded-full object-cover" /> : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-empire text-lg font-bold uppercase text-black">{name[0]}</span>}
      {all && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.55 }} className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#101012] bg-empire"><Check className="h-3 w-3 text-black" strokeWidth={3.5} /></motion.span>}
    </span>
  )
  return (
    <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, ease }} className="fixed bottom-5 left-4 z-40 sm:bottom-8 sm:left-6">
      <motion.button type="button" layout onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior() })} aria-label="Revenir en haut"
        className={`flex items-center gap-3 rounded-[2rem] border border-white/10 bg-[#101012]/85 p-1.5 text-left shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur-xl ${small ? '' : 'pr-5'}`}>
        {avatar}
        <AnimatePresence initial={false}>
          {!small && (
            <motion.span key="txt" initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }} exit={{ opacity: 0, width: 0 }} className="block overflow-hidden">
              <span className="block whitespace-nowrap text-sm font-semibold">{`${cur?.label}…`}</span>
              <span className="mt-1 flex gap-1">
                {steps.map((x, i) => <span key={i} className={`h-1 w-7 rounded-full transition ${x.done ? 'bg-empire' : x === cur ? 'bg-empire/40' : 'bg-white/10'}`} />)}
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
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
        {HERO_CREATORS.map((c, i) => (
          <img key={c.name} src={c.img} alt={c.name} title={c.name} className={`h-6 w-6 rounded-full border-2 border-[#121216] bg-neutral-800 object-cover sm:h-7 sm:w-7 ${i >= 4 ? 'hidden sm:block' : i >= 2 ? 'max-[359px]:hidden' : ''}`} loading="eager" width={28} height={28} />
        ))}
      </div>
      <span className="whitespace-nowrap text-left text-[11px] leading-snug max-[359px]:text-[10px] text-neutral-300 sm:text-[13px]">Le système des plus gros créateurs du monde</span>
    </motion.div>
  )
}

/** Le H1 : la promesse, en deux tons. Les mots arrivent nets après un léger flou. */
function HeroH1() {
  const still = useReducedMotion()
  let n = 0
  const word = (w: string, cls = '') => {
    const i = n++
    return <motion.span key={i} initial={still ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease, delay: i * 0.08 }} className={`inline-block whitespace-pre ${cls}`}>{w} </motion.span>
  }
  return (
    <h1 className={`${display} mt-4 text-balance text-[1.95rem] leading-[1.1] sm:mt-6 sm:text-6xl sm:leading-[1.08] xl:text-[4.25rem]`}>
      {/* Kevin, 17 décembre 2026 : « Transforme tes idées en vues, tes vues en abonnés et tes abonnés en clients ». Les 3 offres, dans l'ordre. */}
      <span className="sm:block">{'Transforme tes idées en'.split(' ').map((w) => word(w))}{word('vues,', 'text-empire')}</span>
      <span className="sm:block">{'tes vues en'.split(' ').map((w) => word(w))}{word('abonnés', 'text-empire')}</span>
      <span className="sm:block">{'et tes abonnés en'.split(' ').map((w) => word(w))}{word('clients.', 'text-empire')}</span>
    </h1>
  )
}

/**
 * Le H2 : la phrase que Kevin a retenue (« Empire helps you discover what works… »), d'un seul ton.
 * Le vert est déjà dans le H1 : ici rien n'est surligné.
 */
// Kevin, 17 décembre 2026 : « en 15 min par semaine (oui oui c'est possible) ». L'ancienne phrase : « Empire te montre ce qui marche, crée tes contenus, fait grandir ton audience et transforme l’attention en clients. »
const SUB = 'En 15 minutes par semaine (oui oui, c’est possible).'.split(' ')
function HeroSub() {
  const still = useReducedMotion()
  return (
    <h2 className={`${display} mt-3 max-w-3xl text-balance text-[1.05rem] leading-snug text-neutral-300 sm:mt-5 sm:text-2xl xl:text-[1.75rem]`}>
      {SUB.map((w, i) => (
        <motion.span key={i} initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease, delay: 0.3 + i * 0.035 }} className="inline-block whitespace-pre">{w} </motion.span>
      ))}
    </h2>
  )
}

type AccountApi = {
  account: Account | null; profile: Profile | null; profileLoading: boolean; offer?: WelcomeOffer | null; onTakeOffer?: () => void
  onGo: (a: Account | null) => void; onChange: () => void; onMore: () => void; onSee: () => void
  scan?: Scan | null; comp?: CompetitorsState; onFormats?: () => void; onWatch?: (r?: Reel) => void
  tagline?: string; onMonth?: () => void
}

function Hero({ account, profile, profileLoading, offer, onTakeOffer, onGo, onChange, onMore, onSee, scan, comp, onFormats, onWatch, tagline, onMonth }: AccountApi) {
  return (
    <section className="px-4 pb-14 pt-6 text-center sm:px-6 sm:pt-12 md:pb-20 md:pt-20">
      <div className="mx-auto flex max-w-5xl flex-col items-center">
        <CreatorPill />
        <HeroH1 />
        <HeroSub />
        <div id="scan-anchor" className="mt-6 flex w-full scroll-mt-24 flex-col items-center sm:mt-9">
          {account ? <ConnectedCard account={account} profile={profile} loading={profileLoading} onChange={onChange} onMore={onMore} onSee={onSee} /> : <><AddAccountArrow /><AccountField onGo={onGo} /><ReelWall /></>}
          {onTakeOffer && <button type="button" onClick={onTakeOffer} suppressHydrationWarning
            className="mt-4 inline-flex min-h-12 max-w-full items-center justify-center gap-2 rounded-xl border border-empire/35 bg-empire/[.08] px-4 text-sm font-semibold text-empire transition hover:bg-empire/15 active:scale-[.98]">
            <span aria-hidden>{seasonOfferEmoji()}</span><span>{seasonOfferName()} · Découvrir</span><ArrowRight size={16} />
          </button>}
          {/* Ce qu'Empire trouve sur son compte, en direct, puis son mois. */}
          {account && (profile || profileLoading) && onMonth && <LiveReveal profile={profile} loading={profileLoading} tagline={tagline} onMonth={onMonth} onSee={onSee} />}
          {scan && comp && onFormats && onWatch && <ScanReveal key={`${scan.profile.handle}-${scan.example ? 'ex' : 'me'}`} scan={scan} comp={comp} onFormats={onFormats} onWatch={onWatch} failedNet={account?.net} />}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* La scène                                                            */
/* ------------------------------------------------------------------ */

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
      {children}
    </motion.div>
  )
}

/** Le halo derrière le téléphone : deux lueurs fixes (les faire dériver fatiguait l'œil). */
function Aura() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <span className="absolute left-0 top-12 h-56 w-56 rounded-full bg-empire/[0.16] blur-3xl lg:-left-20" />
      <span className="absolute bottom-10 right-0 h-52 w-52 rounded-full bg-empire/[0.10] blur-3xl lg:-right-16" />
    </div>
  )
}

/** Le bouton d'une scène : voir est gratuit, lancer passe par la porte (compte puis formule). L'onglet Community passe par la bêta. */
type Launch = (ask: Ask) => void
/**
 * Les quatre transformations (idées en vues, vues en abonnés, abonnés en clients, communauté).
 * Sur ordinateur : une seule scène fixée à l'écran. À gauche la molette liste tout, au milieu la fonctionnalité en cours,
 * à droite son téléphone. Chaque cran de scroll passe à la fonctionnalité suivante : on ne voit jamais la suivante en avance.
 * Sur téléphone : les cartes empilées, transformation par transformation.
 */
function Scene({ onTry, jump }: { onTry: (id: string, beta: boolean) => void; jump: Jump | null }) {
  const desktop = useIsDesktop()
  return (
    <section id="scene" className="scroll-mt-16 px-4 pb-24 sm:px-6 md:pb-32 lg:pt-24">
      <div className="mx-auto max-w-6xl">
        <MonthlyEstimate>{desktop
          ? <DesktopStage onTry={onTry} jump={jump} />
          : <><PartsBar />{TABS.map((t, k) => <TabScene key={t.id} tab={t} n={k + 1} onTry={onTry} jump={jump?.tab === t.id ? jump : null} />)}</>}</MonthlyEstimate>
        <p className="mt-12 text-center text-xs text-neutral-600">Les scènes mêlent des reels publics et des vidéos de Kevin, fondateur d’Empire. Les résultats des simulations sont donnés à titre d’exemple.</p>
      </div>
    </section>
  )
}

/** Toutes les fonctionnalités à la suite, avec leur transformation : l'ordre des crans de la molette. */
const STEPS = TABS.flatMap((tab, t) => tab.lines.map((line) => ({ tab, t, line })))
/** Les lignes de la molette : le titre de chaque transformation, puis ses fonctionnalités. */
const WHEEL = TABS.flatMap((tab, t) => [{ head: true as const, tab, t, step: -1 }, ...tab.lines.map((line) => ({ head: false as const, tab, t, line, step: STEPS.findIndex((x) => x.line.id === line.id) }))])
/** La part de l'écran à scroller pour passer d'une fonctionnalité à la suivante. */
const STEP_VH = 1
/** Sur ordinateur, les scènes du téléphone vont un peu plus vite : on les voit en entier sans attendre. */
const DESKTOP_SPEED = 1
const HEADER = 64

// Les scènes se croisent pendant le défilement dans les deux sens.
const sceneTransition = {
  enter: (direction: number) => ({ opacity: 0, y: direction * 10 }),
  visible: { opacity: 1, y: 0 },
  exit: (direction: number) => ({ opacity: 0, y: -direction * 8 }),
}

function DesktopStage({ onTry, jump }: { onTry: (id: string, beta: boolean) => void; jump: Jump | null }) {
  const scale = useStickyPhoneScale()
  const track = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ index: 0, direction: 1 })
  const g = position.index
  const still = useReducedMotion()
  useEffect(() => {
    let raf = 0
    let previous = 0
    const update = () => {
      raf = 0
      const el = track.current
      if (!el) return
      const step = window.innerHeight * STEP_VH
      const raw = Math.floor((HEADER - el.getBoundingClientRect().top) / step)
      const index = Math.max(0, Math.min(STEPS.length - 1, raw))
      if (index !== previous) {
        const direction = Math.sign(index - previous)
        previous = index
        setPosition({ index, direction })
      }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])
  /** Amène la scène sur une fonctionnalité : au milieu de son cran, pour qu'un petit scroll ne la fasse pas sauter. */
  const goTo = (k: number) => {
    const el = track.current
    if (!el) return
    const top = window.scrollY + el.getBoundingClientRect().top - HEADER + (k + 0.5) * window.innerHeight * STEP_VH
    window.scrollTo({ top, behavior: still ? 'auto' : 'smooth' })
  }
  useEffect(() => {
    if (!jump) return
    const k = STEPS.findIndex((x) => x.line.id === jump.line)
    if (k >= 0) requestAnimationFrame(() => goTo(k))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jump])
  const cur = STEPS[g]
  const l = cur.line
  const beta = !!cur.tab.soon
  // Toute la molette, parties à la suite : sous la dernière fonctionnalité d'une partie, on voit déjà la partie suivante
  // (sinon, sur Empire MCP ou Shooting photo IA, la molette s'arrêtait et la page avait l'air finie).
  const wheel = WHEEL
  const row = wheel.findIndex((w) => !w.head && w.step === g)
  const ROW = 40
  return (
    <div ref={track} id="scene-stage" style={{ height: `calc(${STEPS.length * STEP_VH * 100}svh + 100svh - ${HEADER}px)` }} className="relative">
      <div style={{ top: HEADER, height: `calc(100svh - ${HEADER}px)` }} className={`sticky grid items-center ${l.id === 'search' || l.id === 'autoreact' || l.id === 'formats' ? 'grid-cols-[200px_minmax(0,0.82fr)_minmax(0,1.18fr)] gap-6' : 'grid-cols-[250px_1fr_0.85fr] gap-10'}`}>
        <nav aria-label="Transformations et fonctionnalités" className="relative h-full overflow-hidden [perspective:700px]" style={{ maskImage: 'linear-gradient(180deg, transparent, #000 28%, #000 72%, transparent)', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 28%, #000 72%, transparent)' }}>
          <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 -mt-5 h-10 rounded-xl border border-empire/30 bg-empire/[0.07]" />
          {wheel.map((w, k) => {
            const d = k - row
            const a = Math.abs(d)
            if (a > 9) return null
            const style = {
              transform: `translateY(${d * ROW}px) rotateX(${Math.max(-60, Math.min(60, -d * 9))}deg)`,
              opacity: Math.max(0.12, 1 - a * 0.16),
            }
            const cls = 'absolute inset-x-0 top-1/2 -mt-5 flex h-10 items-center gap-2 whitespace-nowrap px-3 text-left transition-[transform,opacity] duration-500 ease-out'
            if (w.head) return (
              <button key={`h-${w.tab.id}`} type="button" tabIndex={-1} onClick={() => goTo(STEPS.findIndex((x) => x.t === w.t))} style={style} className={`${cls} text-[19px] font-semibold tracking-tight ${w.t === cur.t ? 'text-empire' : 'text-neutral-300'}`}>
                {w.tab.title}
                {w.tab.soon && <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] tracking-normal text-neutral-400">Bêta</span>}
              </button>
            )
            const on = w.step === g
            return (
              <button key={w.line.id} type="button" onClick={() => goTo(w.step)} aria-current={on ? 'step' : undefined} style={style} className={`${cls} pl-5 text-[13px] ${on ? 'font-semibold text-white' : 'text-neutral-500 hover:text-neutral-300'}`}>
                {w.line.label}
              </button>
            )
          })}
        </nav>
        <div className="relative grid">
          <AnimatePresence initial={false} custom={position.direction}>
            <motion.div key={l.id} className="col-start-1 row-start-1" custom={position.direction}
              initial={still ? false : 'enter'} animate="visible" exit={still ? 'visible' : 'exit'}
              variants={sceneTransition} transition={{ duration: 0.28, ease }}>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-empire">{cur.tab.title}</p>
              <h2 className={`${display} text-balance text-[3rem] leading-[1.05]`}>{l.gain}</h2>
              {l.id === 'welcome' && <WelcomeNets className="mt-4" />}
              <p className="mt-5 max-w-md text-balance text-xl leading-snug text-neutral-300">{l.a}</p>
              <Savings ids={STEPS.slice(0,g+1).map(s=>s.line.id)} />
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <button type="button" onClick={() => onTry(l.id, beta)} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-empire px-6 py-3 font-bold text-black transition hover:bg-[#e6ff99] hover:shadow-[0_6px_26px_#dafc6830] active:scale-[.98]">{l.cta} <ArrowRight className="h-4 w-4" /></button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="grid min-w-0 justify-items-center">
          <AnimatePresence initial={false} custom={position.direction}>
            <motion.div key={l.id} className="col-start-1 row-start-1 w-full min-w-0" custom={position.direction}
              initial={still ? false : 'enter'} animate="visible" exit={still ? 'visible' : 'exit'}
              variants={sceneTransition} transition={{ duration: 0.32, ease }}>
              <SpeedCtx.Provider value={DESKTOP_SPEED}>
                <FeatureVisual line={l} scale={scale} beta={beta} />
              </SpeedCtx.Provider>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

/** Sur téléphone, la hauteur de l'en-tête, puis celle de la barre des parties : le haut des cartes empilées. */
const HEADER_H = 64
const PARTS_H = 54
const PIN_TOP = HEADER_H + PARTS_H

/** La phrase d'intro de chaque partie, sur téléphone. */
const PART_LEAD: Record<string, string> = {
  temps: 'Tu sais quoi poster, et ça fait des vues.',
  statut: 'Tes vues deviennent des gens qui te suivent.',
  argent: 'Tes abonnés deviennent des clients.',
}

/** Sur téléphone : la barre collée sous l'en-tête. Les 3 parties, celle en cours en lime, avec sa progression. */
function PartsBar() {
  const [st, setSt] = useState({ on: false, cur: 0 })
  const progress = useMotionValue(0)
  const stateRef = useRef(st)
  useEffect(() => {
    const section = document.getElementById('scene')
    if (!section) return
    let visible = false
    let raf = 0
    const f = () => {
      raf = 0
      const mid = HEADER_H + PARTS_H + 16
      const els = TABS.map((t) => document.getElementById(`scene-${t.id}`))
      if (els.some((e) => !e)) return
      const first = els[0]!.getBoundingClientRect(), last = els[els.length - 1]!.getBoundingClientRect()
      const on = first.top <= mid && last.bottom > mid
      let cur = 0
      els.forEach((e, k) => { if (e!.getBoundingClientRect().top <= mid) cur = k })
      const r = els[cur]!.getBoundingClientRect()
      const frac = Math.max(0, Math.min(1, (mid - r.top) / Math.max(1, r.height - mid)))
      progress.set(frac)
      if (stateRef.current.on !== on || stateRef.current.cur !== cur) {
        stateRef.current = { on, cur }
        setSt(stateRef.current)
      }
    }
    const on = () => { if (visible && !raf) raf = requestAnimationFrame(f) }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) on()
      else if (stateRef.current.on) {
        stateRef.current = { ...stateRef.current, on: false }
        setSt(stateRef.current)
      }
    }, { rootMargin: '100px 0px' })
    observer.observe(section)
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { observer.disconnect(); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf) }
  }, [progress])
  return (
    <div style={{ top: HEADER_H, height: PARTS_H }}
      className={`sticky z-40 -mx-4 flex items-center gap-2 border-b border-white/[0.07] bg-[#090909] px-4 transition-opacity duration-300 sm:-mx-6 sm:px-6 ${st.on ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
      {TABS.map((t, k) => {
        const done = k < st.cur, cur = k === st.cur
        return (
          <button key={t.id} type="button" onClick={() => document.getElementById(`scene-${t.id}`)?.scrollIntoView({ behavior: scrollBehavior() })}
            className="flex min-h-11 min-w-0 flex-1 flex-col justify-center gap-1.5 text-left">
            <span className={`flex min-w-0 items-center gap-1.5 text-[11px] font-semibold leading-none transition-colors ${cur ? 'text-empire' : done ? 'text-neutral-400' : 'text-neutral-300'}`}>
              <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full text-[9.5px] ${cur ? 'bg-empire text-black' : done ? 'bg-neutral-500 text-black' : 'bg-white/10 text-neutral-400'}`}>{k + 1}</span>
              <span className="min-w-0 text-left leading-[1.12]">{t.title}</span>
            </span>
            <span className="h-[3px] overflow-hidden rounded-full bg-white/10">
              <motion.span className="block h-full w-full origin-left rounded-full bg-empire" style={{ scaleX: done ? 1 : cur ? progress : 0, opacity: cur ? 1 : 0.45 }} />
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Ordinateur : le téléphone reste fixé à droite. Téléphone : chaque fonctionnalité a son propre téléphone. */
function useIsDesktop() {
  const [d, setD] = useState(false)
  useEffect(() => {
    const m = window.matchMedia('(min-width: 1024px)')
    const f = () => setD(m.matches)
    f()
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return d
}

/** La taille du téléphone fixé à droite, sur ordinateur : il tient sous l'en-tête. */
function useStickyPhoneScale() {
  const [s, setS] = useState<number | undefined>(undefined)
  useEffect(() => {
    const f = () => setS(Math.max(0.7, Math.min(1.08, (window.innerHeight - HEADER - 130) / 620)))
    f()
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return s
}

/** La dernière scène vue jusqu'au bout. La suivante ne part de son image de fin que dans ce cas. */
let lastDone: string | null = null

/** Le téléphone d'une fonctionnalité : se monte à l'approche, joue quand il est à l'écran, rejoue à la fin. */
function FeaturePhone({ line, scale, active }: { line: Line; scale?: number; beta?: boolean; active?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { amount: 0.35 })
  const present = useIsPresent()
  const still = useReducedMotion()
  const play = (active ?? true) && seen && present
  const playRef = useRef(play)
  playRef.current = play
  const near = useInView(ref, { margin: '600px 0px' })
  const replay = useRef<number | null>(null)
  const prev = STEPS[STEPS.findIndex((x) => x.line.id === line.id) - 1]?.line.id
  const [st, setSt] = useState(() => ({ run: 0, chained: !!prev && lastDone === prev }))
  const next = () => setSt((x) => ({ run: x.run + 1, chained: !!prev && lastDone === prev }))
  const key = `${line.id}-${st.run}`
  const onDone = () => {
    if (!playRef.current || still) return
    lastDone = line.id
    if (replay.current !== null) window.clearTimeout(replay.current)
    replay.current = window.setTimeout(() => {
      replay.current = null
      if (playRef.current) next()
    }, 2500)
  }
  useEffect(() => { if (active) next() }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (play) lastDone = null }, [play, st.run])
  useEffect(() => {
    if (play) return
    if (replay.current !== null) window.clearTimeout(replay.current)
    replay.current = null
  }, [play])
  useEffect(() => () => {
    if (replay.current !== null) window.clearTimeout(replay.current)
  }, [])
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const sync = () => {
      root.querySelectorAll('video').forEach((video) => {
        video.autoplay = false
        video.muted = true
        if (play && !still && !document.hidden) {
          if (!video.getAttribute('src') && video.dataset.previewSrc) {
            video.setAttribute('src', video.dataset.previewSrc)
            video.load()
          }
          void video.play().catch(() => {})
        } else {
          video.pause()
          const src = video.getAttribute('src')
          if (src) {
            video.dataset.previewSrc = src
            video.removeAttribute('src')
            video.load()
          }
        }
      })
    }
    const observer = new MutationObserver((records) => {
      if (records.some((record) => Array.from(record.addedNodes).some((node) =>
        node instanceof Element && (node.matches('video') || !!node.querySelector('video'))
      ))) sync()
    })
    sync()
    observer.observe(root, { childList: true, subtree: true })
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      root.querySelectorAll('video').forEach((video) => video.pause())
    }
  }, [play, still, near])
  return (
    <div ref={ref} className="pointer-events-none relative isolate mx-auto w-fit select-none"
      onPlayCapture={(event) => {
        if ((!play || still || document.hidden) && event.target instanceof HTMLVideoElement) event.target.pause()
      }}>
      <Aura />
      <Tilt><Phone scale={scale}>{near ? (
        <ChainCtx.Provider value={false}>
          <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="absolute inset-0">
            {line.id === 'nets' || line.id === 'repost' || line.id === 'trial'
              ? <Distribution kind={line.id} play={play} onDone={onDone} />
              : <line.Scene play={play} onDone={onDone} />}
          </motion.div>
        </ChainCtx.Provider>
      ) : <div className="h-full w-full bg-[#0b0b0c]" />}</Phone></Tilt>
    </div>
  )
}

/** Les deux scènes de recherche et de réaction montrent le studio sur ordinateur. */
function FeatureVisual({ line, scale, active, beta }: { line: Line; scale?: number; active?: boolean; beta?: boolean }) {
  if (line.id === 'search' || line.id === 'autoreact' || line.id === 'formats') return <Showcase kind={line.id} active={active} />
  return <FeaturePhone line={line} scale={scale} active={active} beta={beta} />
}

/** Les réseaux où part le message de bienvenue. */
function WelcomeNets({ className = '' }: { className?: string }) {
  return <span className={`flex items-center gap-1.5 ${className}`}>{(['instagram', 'tiktok', 'linkedin'] as const).map((n) => <NetDot key={n} n={n} size={26} />)}</span>
}

/** La taille du téléphone dans une carte, sur un écran de téléphone : il tient sous le texte. */
function useCardPhoneScale() {
  const [s, setS] = useState(0.6)
  useEffect(() => {
    // Sur tablette le texte est à gauche : le téléphone a toute la hauteur de la carte.
    const f = () => setS(window.innerWidth >= 768
      ? Math.max(0.5, Math.min(1.2, (window.innerHeight - PIN_TOP - 90) / 640, (window.innerWidth * 0.42) / 300))
      : Math.max(0.54, Math.min(0.8, (window.innerHeight - 366) / 620, (window.innerWidth - 68) / 300)))
    f()
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return s
}

/**
 * Sur téléphone : chaque fonctionnalité est une carte qui monte et se pose sur la précédente.
 * Les cartes déjà vues restent empilées en haut, un peu décalées : on voit qu'on avance.
 */
function StackCard({ line, k, count, beta, onTry, active }: { line: Line; k: number; count: number; beta: boolean; onTry: (id: string, beta: boolean) => void; active: boolean }) {
  const scale = useCardPhoneScale()
  return (
    <article id={`feat-${line.id}`} data-feature={k}
      className="relative mb-6 flex flex-col gap-3 overflow-clip rounded-3xl border border-white/10 bg-[#111113] px-4 py-5 sm:px-6 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-x-8 md:px-10">
      <div className="flex flex-col md:col-start-1 md:row-start-1">
        <div className="-mt-5 -mb-2 md:order-last md:mt-1"><Savings ids={STEPS.slice(0,STEPS.findIndex(s=>s.line.id===line.id)+1).map(s=>s.line.id)} /></div>
        <p className="hidden text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-empire md:block md:text-left">{line.label} <span className="text-neutral-500">· {k + 1}/{count}</span></p>
        <h2 className={`${display} mt-1.5 text-balance text-center text-[clamp(1.45rem,6.8vw,2rem)] leading-[1.05] md:text-left md:text-[2.4rem]`}>{line.gain}</h2>
        {line.id === 'welcome' && <WelcomeNets className="mt-2 justify-center md:justify-start" />}
        <p className="mx-auto mt-2 max-w-sm text-balance text-center text-[14.5px] leading-snug text-neutral-400 md:mx-0 md:text-left md:text-base">{line.a}</p>
      </div>
      <div className="flex min-w-0 items-center justify-center md:col-start-2 md:row-span-2 md:row-start-1">
        <FeatureVisual line={line} scale={scale} active={active} beta={beta} />
      </div>
      <div className={`flex justify-center md:col-start-1 md:row-start-2 md:justify-start ${active ? 'sticky bottom-[max(12px,env(safe-area-inset-bottom))] z-20 md:static' : ''}`}>
        <button type="button" onClick={() => onTry(line.id, beta)} className="inline-flex min-h-[54px] w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-empire px-3 py-2 text-[15px] font-bold text-black shadow-[0_4px_15px_#0006] active:brightness-90 md:w-auto">{line.cta} <ArrowRight className="h-4 w-4" /></button>
      </div>
    </article>
  )
}

/** Sur téléphone, une transformation : ses fonctionnalités en cartes empilées, qu'on découvre en scrollant. */
function TabScene({ tab, n, onTry, jump }: { tab: Tab; n: number; onTry: (id: string, beta: boolean) => void; jump: Jump | null }) {
  const ref = useRef<HTMLDivElement>(null)
  // La carte devant toi, celle dont le haut a passé le milieu de l'écran. Elle seule joue son animation.
  const [front, setFront] = useState(-1)
  const frontRef = useRef(-1)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    let visible = false
    let raf = 0
    const updateFront = (k: number) => {
      if (frontRef.current !== k) { frontRef.current = k; setFront(k) }
    }
    const f = () => {
      raf = 0
      const box = ref.current
      if (!box) return
      const r = box.getBoundingClientRect()
      if (r.bottom < PIN_TOP + 80 || r.top > window.innerHeight) { updateFront(-1); return }
      const cards = Array.from(box.querySelectorAll<HTMLElement>('[data-feature]'))
      const middle = (window.innerHeight + PIN_TOP) / 2
      let k = -1
      let distance = Infinity
      cards.forEach((el, j) => {
        const rect = el.getBoundingClientRect()
        const d = Math.abs((rect.top + rect.bottom) / 2 - middle)
        if (d < distance) { distance = d; k = j }
      })
      updateFront(k)
    }
    const on = () => { if (visible && !raf) raf = requestAnimationFrame(f) }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) on()
      else updateFront(-1)
    }, { rootMargin: '100px 0px' })
    observer.observe(element)
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { observer.disconnect(); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf) }
  }, [])
  // Une fonctionnalité choisie dans le menu du header : on scrolle jusqu'à elle.
  useEffect(() => {
    if (!jump) return
    requestAnimationFrame(() => {
      const el = document.getElementById(`feat-${jump.line}`)
      if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - PIN_TOP - 6, behavior: scrollBehavior() })
    })
  }, [jump])
  return (
    <div id={`scene-${tab.id}`} ref={ref} className="pt-20" style={{ scrollMarginTop: PIN_TOP }}>
      <Rise className="flex flex-col items-center pb-10 text-center">
        <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Partie {n}/{TABS.length}</p>
        <p className="inline-flex items-center gap-2.5 rounded-full bg-empire py-1.5 pl-1.5 pr-5 text-[15px] font-bold uppercase tracking-[0.1em] text-black shadow-[0_0_40px_-8px_rgba(218,252,104,0.6)] md:text-lg">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-black text-[14px] tracking-normal text-empire md:h-8 md:w-8 md:text-base">{n}</span>
          {tab.title}
        </p>
        {PART_LEAD[tab.id] && <p className={`${display} mt-5 max-w-sm text-balance text-[1.75rem] leading-[1.1] text-white`}>{PART_LEAD[tab.id]}</p>}
      </Rise>
      <div>
        {tab.lines.map((l, k) => <StackCard key={l.id} line={l} k={k} count={tab.lines.length} beta={!!tab.soon} onTry={onTry} active={k === front} />)}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Le reste de la page                                                 */
/* ------------------------------------------------------------------ */

/**
 * Les prix : trois formules côte à côte (non affichée sur la page, les prix sont dans la porte de paiement).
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
        <Rise>
          <h2 className={`${display} text-balance text-4xl sm:text-5xl lg:text-6xl`}>
            <span className="block">Donne ton compte.</span><span className="block text-empire">Regarde ce que ça donne chez toi.</span>
          </h2>
        </Rise>
        <Rise className="relative mt-10 flex w-full justify-center">
          <span aria-hidden className="pointer-events-none absolute -inset-x-10 -inset-y-16 -z-10 blur-2xl" style={{ background: 'radial-gradient(closest-side, rgba(218,252,104,0.22), transparent)' }} />
          {account ? <ConnectedCard account={account} profile={profile} loading={profileLoading} onChange={onChange} onMore={onMore} onSee={onSee} seeButton /> : <AccountField onGo={onGo} big />}
        </Rise>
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
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 py-2 text-sm font-medium text-neutral-300 hover:text-white md:px-3">
        <span className="max-[400px]:sr-only">Fonctionnalités</span><LayoutGrid className="h-5 w-5 min-[401px]:hidden" /> <ChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 6, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 6, x: '-50%' }} transition={{ duration: 0.18, ease }} className="fixed left-1/2 top-[64px] z-50 max-h-[calc(100dvh-80px)] w-[min(64rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-white/10 bg-[#0f0f10] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
            <a className="mb-4 flex min-h-11 items-center justify-between rounded-lg bg-white/5 px-3 text-sm font-semibold text-empire md:hidden" href="/tarifs">Tarifs <ArrowRight size={16}/></a>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
              {TABS.map((t) => (
                <div key={t.id}>
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{t.title}{t.soon && <span className="ml-1.5 normal-case tracking-normal text-neutral-600">· bêta</span>}</p>
                  <ul className="space-y-0.5">
                    {t.lines.map((l) => (
                      <li key={l.id}>
                        <button type="button" onClick={() => { setOpen(false); onPick(t.id, l.id) }} className="group flex min-h-12 w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm text-neutral-300 transition hover:bg-white/[0.05] hover:text-white">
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

/**
 * Le chargement de son compte, partagé par les illustrations : rien n'est bloqué, on dit seulement
 * ce qu'Empire fait et combien de secondes il reste (estimation).
 */
type LoadState = { busy: boolean; label: string; until: number }
const LoadCtx = createContext<LoadState>({ busy: false, label: '', until: 0 })
// Lire un compte, comprendre ce qu’il fait, trouver ses concurrents : ~40 s en tout (mesuré le 11 décembre 2026).
const LOAD_ESTIMATE_MS = 40000
// Le compte à rebours sous son compte : retiré (Kevin, 17 décembre 2026 : « tu me dis 37 secondes, ça va beaucoup plus vite »).
const SHOW_SECONDS = false

/** Les secondes qui restent avant `until`, mises à jour chaque seconde. */
function useSecondsLeft(until: number, on: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!on) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [on, until])
  return Math.ceil((until - now) / 1000)
}

/** « encore 12 s », puis « presque fini » si l'estimation est dépassée. */
function LeftText({ until, on }: { until: number; on: boolean }) {
  const left = useSecondsLeft(until, on)
  return <span className="tabular-nums">{left > 0 ? `encore ${left} s` : 'presque fini'}</span>
}

function Shell() {
  const { paid, reset, setHandle } = useEmpire()
  const [account, setAccount] = useState<Account | null>(null)
  // Le profil réel du visiteur : lu sur son compte dès qu'il donne son @, gardé sur l'appareil, et servi aux scènes.
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const profileReq = useRef(0)
  // La porte : compte, puis formule, puis « c'est lancé ». `ask` dit ce que la personne a demandé, pour le dire dans chaque étape.
  const [step, setStep] = useState<'signup' | 'pay' | 'launched' | 'beta' | null>(null)
  // Un outil cliqué sans compte : la popup qui le demande (et l'outil à ouvrir une fois le compte lu).
  const [gate, setGate] = useState<GateState | null>(null)
  // Son mois de contenus, ouvert depuis le récap en direct.
  const [month, setMonth] = useState(false)
  // Les recommandations de son analyse, à débloquer : la fenêtre des 3 offres.
  const [unlock, setUnlock] = useState<{ label: string; action?: ActionKey; offer?: OfferId; take?: string } | null>(null)
  // Se filmer sur son téléphone : la demande (depuis une reco) ou la prise rouverte par le lien ?take=.
  const [film, setFilm] = useState<{ ask?: FilmAsk; takeId?: string } | null>(null)
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('take')
    if (t && /^[A-Za-z0-9_-]{22,40}$/.test(t)) setFilm({ takeId: t })
  }, [])

  const [ask, setAsk] = useState<Ask | null>(null)
  const [plan, setPlan] = useState<Plan5Id>('growth')
  // L'offre de bienvenue s'ouvre la première fois qu'un compte est lu sur cet appareil, et ne se rouvre jamais pour ce compte.
  const [offer, setOffer] = useState<WelcomeOffer | null>(null)
  // L'outil ouvert : la personne fait la chose sur ses vraies données, puis paie pour voir le résultat.
  const [tool, setTool] = useState<string | null>(null)
  const [seasonOpen, setSeasonOpen] = useState(false)
  const toolBeta = useRef(false)
  const openOffer = (handle: string) => {
    const k = `empire_v5_offer_${handle.toLowerCase()}`
    let until = 0
    try { until = Number(localStorage.getItem(k)) || 0 } catch { /* stockage refusé */ }
    if (!until) { until = Date.now() + WELCOME_OFFER_MS; try { localStorage.setItem(k, String(until)) } catch { /* l'offre vaut pour cette visite */ } }
    setOffer(until > Date.now() ? { plan: 'growth', firstMonth: WELCOME_FIRST_MONTH, until } : null)
  }
  const see = () => document.getElementById('scene')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
  // Sans compte (« je n'ai pas encore de compte ») : le scan tourne sur le compte de Kevin, dit tel quel.
  const [exampleMode, setExampleMode] = useState(false)
  // Le début du chargement de son compte : sert à dire combien de secondes il reste.
  const [loadStart, setLoadStart] = useState(0)
  // Le scan d'ouverture : son compte, sinon l'exemple (aussi quand son compte n'a rien rendu).
  const failed = !!account && !profileLoading && !profile
  const scan: Scan | null = profile ? { profile, example: false, failed: false } : (exampleMode || failed) ? { profile: EXAMPLE_PROFILE, example: true, failed } : null
  // Ses concurrents, trouvés tout seuls à partir de sa niche : lus une fois, servis au scan et aux outils.
  const [comp, setComp] = useState<CompetitorsState>({ list: [], loading: false, example: false })
  const compBase = scan?.profile ?? null
  // Ce qu'il a dit vendre, gardé par compte : sans métier lisible, c'est la seule façon de trouver ses vrais concurrents.
  const nicheKey = compBase ? `empire_v5_niche_${compBase.handle.toLowerCase()}` : ''
  const [niche, setNiche] = useState('')
  useEffect(() => {
    if (!nicheKey) { setNiche(''); return }
    try { setNiche(localStorage.getItem(nicheKey) || '') } catch { setNiche('') }
  }, [nicheKey])
  const askNiche = (n: string) => {
    setNiche(n)
    try { if (nicheKey) localStorage.setItem(nicheKey, n) } catch { /* vaut pour cette visite */ }
    // Il vient de dire ce qu'il fait : on descend sur les illustrations, qui cherchent ses concurrents.
    setTimeout(see, 300)
  }
  // Ce qu'Empire tire de ses posts (Render) : sa niche, ses recherches de concurrents, son post refait, sa newsletter.
  // Le post refait est son meilleur, ou celui qu'il touche dans le scan.
  const [picked, setPicked] = useState<string | undefined>(undefined)
  const [insight, setInsight] = useState<{ value: Insight | null; loading: boolean; postId?: string }>({ value: null, loading: false })
  useEffect(() => { setPicked(undefined) }, [profile?.handle])
  useEffect(() => {
    if (!profile) { setInsight({ value: null, loading: false }); return }
    const c = new AbortController()
    setInsight((x) => ({ value: picked ? x.value : null, loading: true, postId: picked ?? x.postId }))
    fetchInsight(profile.net, profile.handle, picked, c.signal).then(({ insight: v, postId }) => {
      if (!c.signal.aborted) setInsight((x) => ({ value: v ?? (picked ? x.value : null), loading: false, postId: postId ?? picked }))
    })
    return () => c.abort()
  }, [profile?.handle, profile?.fetchedAt, picked]) // eslint-disable-line react-hooks/exhaustive-deps
  const insightValue: InsightState = { ...insight, pick: setPicked }
  // L'analyse rapide (niche + recherches) arrive avant l'analyse complète : c'est elle qui lance la recherche des concurrents.
  const [quick, setQuick] = useState<{ handle: string; value: QuickNiche | null; loading: boolean }>({ handle: '', value: null, loading: false })
  useEffect(() => {
    if (!profile) { setQuick({ handle: '', value: null, loading: false }); return }
    const c = new AbortController()
    setQuick({ handle: profile.handle, value: null, loading: true })
    fetchQuickNiche(profile.net, profile.handle, c.signal).then((v) => { if (!c.signal.aborted) setQuick({ handle: profile.handle, value: v, loading: false }) })
    return () => c.abort()
  }, [profile?.handle, profile?.fetchedAt]) // eslint-disable-line react-hooks/exhaustive-deps
  // La niche lue dans ses posts ne change pas d'un post choisi à l'autre : on cherche ses concurrents une fois,
  // avec l'analyse rapide si elle a répondu (on ne refait pas la recherche quand l'analyse complète arrive), sinon l'analyse complète.
  const quickQueries = quick.value?.competitorQueries?.join('|') || ''
  const insightQueries = quickQueries || (quick.loading ? '' : insight.value?.competitorQueries?.join('|') || '')
  const analysing = quick.loading || insight.loading
  useEffect(() => {
    if (!compBase) { setComp({ list: [], loading: false, example: false }); return }
    const ex = !!compBase.example
    // Empire lit encore ses posts : on attend ses recherches plutôt que de lui poser la question.
    if (!ex && !niche && !insightQueries && analysing) { setComp({ list: [], loading: true, example: ex }); return }
    // Rien de lisible dans ses posts ni dans son titre : on ne montre pas de médias pris pour des concurrents, on lui demande ce qu'il vend.
    const read = insightQueries ? ({ ...(insight.value || {}), competitorQueries: insightQueries.split('|') } as Insight) : insight.value
    if (needsNiche(compBase, niche, read)) { setComp({ list: [], loading: false, example: ex, needNiche: true }); return }
    const c = new AbortController()
    const found = niche || quick.value?.niche || insight.value?.niche
    setComp({ list: [], loading: true, example: ex, niche: found })
    findCompetitors(compBase, c.signal, niche, insightQueries ? insightQueries.split('|') : undefined).then((list) => {
      if (c.signal.aborted) return
      setComp({ list: list.length ? list : ex ? EXAMPLE_COMPETITORS : [], loading: false, example: ex, niche: found })
    }).catch(() => { if (!c.signal.aborted) setComp({ list: ex ? EXAMPLE_COMPETITORS : [], loading: false, example: ex, niche }) })
    return () => c.abort()
  }, [compBase?.handle, compBase?.fetchedAt, niche, insightQueries, analysing && !insightQueries]) // eslint-disable-line react-hooks/exhaustive-deps
  const compValue: CompetitorsState = { ...comp, askNiche }
  /** Amène le scan à l'écran (depuis le bas de page, ou la barre collante). */
  const bringScan = () => requestAnimationFrame(() => {
    const el = document.getElementById('scan-anchor')
    if (el && Math.abs(el.getBoundingClientRect().top) > window.innerHeight * 0.6) el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
  })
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
    setExampleMode(!a)
    setAccount(a); setHandle(a?.handle || 'toi')
    try { if (a) localStorage.setItem(ACC_KEY, JSON.stringify(a)); else localStorage.removeItem(ACC_KEY) } catch { /* stockage refusé : le compte vaut pour cette visite */ }
    // On va lire son compte. Une réponse d'un @ précédent, arrivée en retard, est ignorée.
    const req = ++profileReq.current
    // Le même compte, lu il y a moins de 6 h : on le reprend tel quel, sans relancer de recherche.
    const kept = a ? loadProfile() : null
    if (a && kept && kept.handle.toLowerCase() === a.handle.toLowerCase() && kept.net === a.net && Date.now() - (kept.fetchedAt || 0) < 6 * 3600 * 1000) {
      setProfile(kept); setProfileLoading(false); openOffer(a.handle)
      if (scroll) bringScan()
      return
    }
    setProfile(null); saveProfile(null)
    if (a) {
      setProfileLoading(true)
      setLoadStart(Date.now())
      fetchProfile(a.net, a.handle).then((p) => {
        if (req !== profileReq.current) return
        // Une chaîne YouTube donnée par son identifiant (UC…) revient avec son vrai @ : on le garde comme compte.
        if (p && p.handle.toLowerCase() !== a.handle.toLowerCase()) {
          const real = { ...a, handle: p.handle }
          setAccount(real); setHandle(p.handle)
          try { localStorage.setItem(ACC_KEY, JSON.stringify(real)) } catch { /* vaut pour cette visite */ }
        }
        setProfile(p); saveProfile(p); setProfileLoading(false)
        if (p) openOffer(a.handle)
      })
    } else setProfileLoading(false)
    // On reste sur sa carte : ce qu'Empire trouve s'y affiche en direct (la barre du bas y ramène).
    if (scroll) bringScan()
  }
  // Venu du quiz avec son lien (`/?compte=`) : l'analyse de ce compte démarre tout de suite, sans qu'il le recolle.
  useEffect(() => {
    const url = new URL(window.location.href)
    const raw = url.searchParams.get('compte')
    if (!raw) return
    url.searchParams.delete('compte')
    window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    const h = handleOf(raw)
    if (/^[^\s/]{2,60}$/.test(h)) go({ handle: h, net: netOf(raw) || 'instagram' })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const change = () => { setLoadStart(0); setExampleMode(false); setAccount(null); setProfile(null); setOffer(null); setProfileLoading(false); profileReq.current++; try { localStorage.removeItem(ACC_KEY) } catch { /* rien à retirer */ } saveProfile(null) }
  /** Lancer quelque chose : voir était gratuit, obtenir demande un compte, garder demande une formule. Déjà payé : c'est lancé tout de suite. */
  const launch: Launch = (what) => {
    setAsk({ ...what, handle: account?.handle ?? null })
    if (paid) { setStep('launched'); return }
    // Pas d'email redemandé : il paie pour qu'Empire le fasse, dans les 3 offres côte à côte.
    const action = toolAction(tool)
    setTool(null)
    setUnlock({ label: what.label.charAt(0).toLowerCase() + what.label.slice(1), action })
  }
  const more = () => launch({ label: 'tes autres réseaux' })
  const takeOffer = () => setSeasonOpen(true)
  const openTool = (id: string) => { toolBeta.current = false; setTool(id) }
  // Ce qui charge encore, dit dans les illustrations (jamais un écran qui bloque).
  const loadBusy = !!account && (profileLoading || (!!profile && (insight.loading || comp.loading)))
  const loadLabel = profileLoading ? 'Empire lit ton compte' : insight.loading ? 'Empire comprend ce que tu fais' : 'Empire trouve tes concurrents'
  // La popup « teste-le sur ton compte » attend que tout soit prêt (compte, analyse, concurrents) avant d'ouvrir l'outil :
  // sinon il s'ouvre vide. 30 s au plus, puis il s'ouvre quand même.
  const gateSteps = [
    { label: 'Empire lit ton compte', done: !profileLoading },
    { label: 'Empire comprend ce que tu fais', done: !profileLoading && !insight.loading },
    { label: 'Empire trouve tes concurrents', done: !profileLoading && !insight.loading && !comp.loading },
  ]
  useEffect(() => {
    if (!gate?.waiting) return
    const open = () => { const id = gate.id; setGate(null); setTool(id) }
    if (!loadBusy) { const t = setTimeout(open, profile ? 600 : 0); return () => clearTimeout(t) }
    const cap = setTimeout(open, 30000)
    return () => clearTimeout(cap)
  }, [gate, loadBusy, profile]) // eslint-disable-line react-hooks/exhaustive-deps
  const busySince = useRef(0)
  if (loadBusy && !busySince.current) busySince.current = loadStart || Date.now()
  if (!loadBusy) busySince.current = 0
  const loadValue: LoadState = { busy: loadBusy, label: loadLabel, until: (busySince.current || Date.now()) + LOAD_ESTIMATE_MS }
  // Un outil en ouvre un autre (« Le copier », « Le cloner » depuis le récap des concurrents).
  useEffect(() => {
    const on = (e: Event) => { const id = (e as CustomEvent<string>).detail; if (id) { toolBeta.current = false; setTool(id) } }
    window.addEventListener(OPEN_TOOL_EVENT, on)
    return () => window.removeEventListener(OPEN_TOOL_EVENT, on)
  }, [])
  // Dans l'analyse, chaque recommandation montre l'animation et le texte de sa fonctionnalité sur le site.
  const featureView = (id: string) => {
    const l = TABS.flatMap((t) => t.lines).find((x) => x.id === id)
    return l ? { usage: l.usage, phone: <FeatureVisual line={l} scale={0.56} /> } : null
  }
  const acc: AccountApi = { account, profile, profileLoading, offer, onTakeOffer: paid ? undefined : takeOffer, onGo: go, onChange: change, onMore: more, onSee: see, scan, comp: compValue, onFormats: () => openTool('formats'), onWatch: (r?: Reel) => { if (r) seedReel(r); openTool('clone') }, tagline: quick.value?.tagline || quick.value?.niche, onMonth: () => setMonth(true) }
  useEffect(() => { document.body.style.overflow = step || tool || month || seasonOpen || unlock || gate || film ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [step, tool, month, seasonOpen, unlock, gate, film])
  const [jump, setJump] = useState<Jump | null>(null)
  const close = () => setStep(null)

  return (
    <main className="min-h-screen overflow-x-clip bg-[#090909] text-white selection:bg-empire selection:text-black">
      <ProfileProvider profile={profile}>
      <CompetitorsProvider value={compValue}>
      <InsightProvider value={insightValue}>
      <LoadCtx.Provider value={loadValue}>
      <style dangerouslySetInnerHTML={{ __html: '[data-chrome="header"],[data-chrome="header"] *,[data-chrome="footer"],[data-chrome="footer"] *{display:none!important}' }} />

      <header className="sticky top-0 z-50 h-16 border-b border-white/[0.07] bg-[#090909]">
        <nav className="mx-auto flex h-full max-w-6xl items-center justify-between gap-1 px-3 sm:px-6">
          <div className="flex items-center gap-1 md:gap-6">
            <a href="#top" className="text-lg font-bold tracking-tight md:text-xl">Empire</a>
            <div className="min-w-0"><FeaturesMenu onPick={(tab, line) => setJump({ tab, line, k: Date.now() })} /></div>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            {account && (
              <a href="#top" className="hidden shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] py-1 pl-1 pr-3 text-sm font-medium lg:flex">{profile?.photo ? <img src={profile.photo} alt="" className="h-6 w-6 rounded-full object-cover" /> : <span className="flex h-6 w-6 items-center justify-center rounded-full bg-empire text-xs font-bold uppercase text-black">{account.handle[0]}</span>}<span className="hidden max-w-[9rem] truncate sm:inline">{profile?.firstName || `@${account.handle}`}</span>{profile ? <span className="flex items-center gap-0.5 text-[11px] font-semibold text-empire"><Check className="h-3 w-3" strokeWidth={3} /><span className="hidden sm:inline">Connecté</span></span> : <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neutral-500" />}</a>
            )}
            {paid
              ? <a href="https://app.empire-internet.com/" className="rounded-xl bg-empire px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110">Ouvrir mon Empire</a>
              : <>
                <a href="https://app.empire-internet.com/login" className="hidden whitespace-nowrap text-sm font-medium text-neutral-300 hover:text-white sm:inline">Se connecter</a>
                <a href="/tarifs" className="hidden whitespace-nowrap text-sm font-medium text-neutral-300 hover:text-white md:inline">Tarifs</a>
                <button type="button" onClick={takeOffer} suppressHydrationWarning className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl bg-empire px-3 text-sm font-bold text-black transition hover:brightness-110 active:scale-[.98] sm:px-4">
                  <span aria-hidden>{seasonOfferEmoji()}</span>{seasonOfferName()}
                </button>
              </>}
          </div>
        </nav>
      </header>

      <div id="top" />
      <Hero {...acc} />
      <div className="px-4 pb-12 sm:px-6 md:pb-16"><Rise className="mx-auto max-w-5xl"><FeaturedInSection variant="monochrome" /></Rise></div>
      <Scene jump={jump} onTry={(id, beta) => {
        toolBeta.current = beta
        if (id === 'search') { launch({ label: 'la recherche virale' }); return }
        if (id === 'top') { if (beta) setStep('beta'); else launch({ label: 'Top des posts Empire' }); return }
        if (id === 'mcp' && !beta) { launch({ label: 'Empire MCP' }); return }
        // Pas d'outil à essayer pour la réaction automatique : elle se règle dans l'app (une prise filmée), donc l'offre.
        if (id === 'autoreact') { launch({ label: 'la réaction automatique' }); return }
        // Pas encore de compte : on le demande d'abord, pour que l'outil s'ouvre sur ses vrais posts.
        if (!account) { const l = TABS.flatMap((t) => t.lines).find((x) => x.id === id); setGate({ id, label: l?.label || 'Empire', Icon: l?.icon || Sparkles }); return }
        setTool(id)
      }} />
      {/* Le calendrier du mois tout en bas, en dernière chance avant de donner son compte : en haut, il ralentissait l'arrivée. */}
      <MonthBeforeAfter />
      <Final {...acc} />
      <AnimatePresence>
        {gate && (
          <TryGate key="gate" gate={gate} profile={profile} steps={gateSteps}
            onAccount={(a) => { setGate({ ...gate, waiting: true, account: a }); go(a, false) }}
            onEmail={() => { const id = gate.id; setGate(null); setTool(id) }}
            onClose={() => setGate(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {seasonOpen && <TrialGate key="season" ask={null} handle={profile?.handle ?? account?.handle}
          email={savedEmail()} onClose={() => setSeasonOpen(false)} />}
      </AnimatePresence>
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
        {month && profile && !step && !unlock && !film && <AnalysisSheet key="analysis" profile={profile} feature={featureView} tagline={quick.value?.tagline || quick.value?.niche} onOffer={(label, action, offer) => setUnlock({ label, action, offer })} onFilm={(a) => setFilm({ ask: a })} onClose={() => setMonth(false)} />}
        {film && !unlock && <FilmSheet key="film" ask={film.ask} takeId={film.takeId} onPay={(id) => { setUnlock({ label: 'monter et publier ta vidéo', action: film.ask?.kind === 'format' ? 'format' : 'copy', take: id }); }} onClose={() => setFilm(null)} />}
        {unlock && (() => {
          const ctx = contextOffer(profile)
          const rec = unlock.offer ?? (unlock.action ? maxOffer(ACTION_FEATURE[unlock.action].offer, ctx.offer) : ctx.offer)
          if (SINGLE_PRICE) return <TrialGate key="unlock" ask={{ label: unlock.label }} handle={profile?.handle ?? account?.handle} email={savedEmail()} take={unlock.take} onClose={() => setUnlock(null)} />
          return <OfferGate key="unlock" ask={{ label: unlock.label }} action={unlock.action} recommended={rec} why={rec === ctx.offer ? ctx.why : undefined} handle={profile?.handle ?? account?.handle} email={savedEmail()} take={unlock.take} onClose={() => setUnlock(null)} />
        })()}
      </AnimatePresence>
      <AnimatePresence>
        {step === 'signup' && <SignupGate key="signup" ask={ask} onClose={close} onDone={() => setStep('pay')} />}
        {step === 'pay' && <PayGate key="pay" ask={ask} initial={plan} offer={offer} onClose={close} onPaid={(id) => { setPlan(id); setTool(null); setStep('launched') }} />}
        {step === 'launched' && <LaunchedSheet key="launched" ask={ask} plan={plan} onClose={close} />}
        {step === 'beta' && <BetaGate key="beta" onClose={close} />}
      </AnimatePresence>
      {!account && !tool && !step && !gate && !seasonOpen && !unlock && <StickyAccountBar onGo={(a) => go(a)} />}
      {account && profile && !month && !tool && !step && !gate && !unlock && !film && !seasonOpen && <StickyAnalysisBar handle={profile.handle} photo={profile.photo} onSee={() => setMonth(true)} />}
      </LoadCtx.Provider>
      </InsightProvider>
      </CompetitorsProvider>
      </ProfileProvider>
    </main>
  )
}

export default function V5Client() {
  return <MotionConfig reducedMotion="user"><StateProvider><Shell /></StateProvider></MotionConfig>
}
