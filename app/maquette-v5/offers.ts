/**
 * Les 3 offres d'Empire, telles que validées par Kevin le 16 décembre 2026 (board « 05 · Tarifs »).
 * La page montre des fonctionnalités, jamais des crédits : les crédits vivent dans l'app, comme les messages sur Claude.
 */

export type OfferId = 'idees' | 'vues' | 'clients'
export type ClientsTier = 499 | 799
/** Kevin, 23 décembre 2026 : sur le site, le choix 499 / 799 € reste en haut de l'offre (l'app, elle, ne montre que 199 et 499 €). false le retire. */
const MONTRER_799: boolean = true

export type OfferRow = { label: string; desc: string }
export type Offer = {
  id: OfferId
  name: string
  tagline: string
  price: number
  /** Prix du premier mois, une seule fois, puis `price`. */
  firstMonth?: number
  tiers?: readonly ClientsTier[]
  /** « Inclus », puis « Tout X, plus » : chaque offre ne liste que ce qu'elle ajoute. */
  heading: string
  rows: readonly OfferRow[]
}

export const OFFERS: readonly Offer[] = [
  {
    id: 'idees', name: 'Idées en vues', tagline: 'Pour faire tes premières vues', price: 49, heading: 'Inclus',
    rows: [
      { label: 'Ce qui marche dans ta niche', desc: 'Repère les sujets qui attirent déjà des vues et garde les meilleurs pour tes prochains Reels.' },
      { label: 'Envoie tes idées à Empire', desc: 'Envoie un vocal, un lien ou une capture d’écran. Retrouve tout dans « Mes idées » au moment de filmer.' },
      { label: 'Copier un reel viral', desc: 'Reprends le script et les coupes d’un Reel à 1 million de vues pour gagner du temps au montage.' },
      { label: 'Tes idées en formats viraux', desc: 'Teste une question, un classement ou un débat sans chercher un nouveau sujet.' },
      { label: 'Clone IA', desc: 'Apparais dans une vidéo sans avoir à refaire une prise.' },
    ],
  },
  {
    id: 'vues', name: 'Vues en abonnés', tagline: 'Pour être partout et gagner des abonnés', price: 199, firstMonth: 99, heading: 'Tout Idées en vues, plus',
    rows: [
      { label: 'Contenus en cascade', desc: 'Transforme une vidéo en post LinkedIn sans tout réécrire.' },
      { label: 'Repartage automatique', desc: 'Redonne de la visibilité à tes meilleurs posts sans les reprogrammer à la main.' },
      // Kevin (17 décembre 2026) : la réaction auto et l'écran « Abonne-toi » sont dans la 2e offre, pas la 1re.
      { label: 'Réaction automatique', desc: 'Filme une seule réaction et réutilise-la sur plusieurs vidéos.' },
      { label: 'Écran de fin « Abonne-toi »', desc: 'Invite ceux qui regardent jusqu’au bout à te suivre.' },
      { label: 'Reels d’essai automatiques', desc: 'Touche des personnes qui ne te suivent pas encore sur Instagram.' },
      { label: 'Repartage automatique par ton équipe', desc: 'Touche aussi le public de tes collègues quand ils relaient tes posts.' },
      { label: 'Shooting photo IA', desc: 'Illustre tes posts avec de nouvelles photos de toi sans organiser de séance.' },
      { label: 'Live chaque semaine', desc: 'Pose tes questions à Kevin et prépare tes prochains posts avec la communauté.' },
      { label: 'API Empire', desc: 'Envoie tes contenus dans tes outils sans copier-coller.' },
    ],
  },
  {
    id: 'clients', name: 'Abonnés en clients', tagline: 'Pour transformer ton audience en ventes', price: 499, tiers: MONTRER_799 ? [499, 799] : undefined, heading: 'Tout Vues en abonnés, plus',
    rows: [
      { label: 'Message automatique aux abonnés', desc: 'Repère les abonnés intéressés grâce à leurs réponses au message de bienvenue.' },
      { label: 'Posts de vente automatiques', desc: 'Remets en avant chaque semaine les stories et les posts qui ont déjà fait vendre.' },
      { label: 'Commentaire vers DM', desc: 'Un abonné commente un mot. Il reçoit ton lien en privé sans attendre ta réponse.' },
      { label: 'Newsletter de vente', desc: 'Propose ton offre par e-mail en reprenant un Reel qui a plu.' },
      { label: 'Montage de tes vidéos longues', desc: 'Fais-toi interviewer par l’IA ou envoie une vidéo déjà tournée. Notre équipe en tire des reels montés sous 48 heures.' },
      { label: 'Tes vidéos longues en formats viraux', desc: 'Tire plusieurs vidéos courtes d’une interview, d’un classement ou d’une réaction.' },
    ],
  },
]

/** Ce qui existe dans les 3 offres mais change de l'une à l'autre (la bande « Ce qui change »). */
export const CHANGES: readonly { label: string; desc: string; values: readonly [string, string, string] }[] = [
  { label: 'Montage d’une vidéo courte', desc: 'Ta vidéo prête à publier', values: ['1 à 3 heures', 'moins d’une heure', 'instantané'] },
  { label: 'Publication automatique', desc: 'Instagram, TikTok, YouTube et plus', values: ['1 réseau', '7 réseaux', '7 réseaux'] },
  { label: 'Liens suivis', desc: 'Sache quel post te rapporte des clients', values: ['Non', '1 lien', 'illimités'] },
]

export const offerById = (id: OfferId) => OFFERS.find((o) => o.id === id)!

/** Chaque action de la page d'accueil ouvre l'offre qui la contient. */
export const ACTION_OFFER: Record<string, OfferId> = {
  copy: 'idees', clone: 'idees', image: 'idees', watch: 'idees', formats: 'idees',
  nets: 'vues', repost: 'vues', trial: 'vues', shoot: 'vues', link: 'vues', mcp: 'vues',
  welcome: 'clients', sales: 'clients', keyword: 'clients', mail: 'clients', long: 'clients',
}

const RANK: Record<OfferId, number> = { idees: 0, vues: 1, clients: 2 }
/** La plus avancée des deux offres. */
export const maxOffer = (a: OfferId, b: OfferId): OfferId => (RANK[a] >= RANK[b] ? a : b)

/** Un lien, une promo ou un appel à commenter : ce qui fait d'un post un post qui vend. */
export const SELLS = /https?:\/\/|lien en bio|link in bio|lien dans|commente|en dm|\bdm\b|inscris|réserve|clique/i

/** Les seuils, en un seul endroit. */
export const CLIENTS_MIN_FOLLOWERS = 10_000
export const CLIENTS_SELLS_MIN_FOLLOWERS = 5_000
export const VUES_REPOST_MIN_VIEWS = 10_000
export const IDEES_MAX = 1_000

const NET_NAME: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', linkedin: 'LinkedIn' }
const n = (v: number) => new Intl.NumberFormat('fr-FR').format(v)

export type OfferContext = { offer: OfferId; why: string }
type ContextInput = { net?: string; followers?: number | null; bio?: string; posts?: readonly { views: number; caption?: string }[]; example?: boolean }

/**
 * L'offre qu'on conseille, d'après son compte lu (jamais d'après le compte d'exemple),
 * et la raison en une phrase, tirée de ses chiffres et d'une ligne de l'offre.
 */
export function contextOffer(p?: ContextInput | null): OfferContext {
  if (!p || p.example) return { offer: 'vues', why: 'Idées en vues publie sur 1 réseau. Vues en abonnés publie sur 7, et ton montage arrive en moins d’une heure.' }
  const f = p.followers ?? 0
  const posts = p.posts ?? []
  const best = posts.reduce((m, x) => Math.max(m, x.views || 0), 0)
  const sells = posts.some((x) => SELLS.test(x.caption || '')) || /https?:\/\//i.test(p.bio || '')
  if (f >= CLIENTS_MIN_FOLLOWERS) return { offer: 'clients', why: `Tu as ${n(f)} abonnés. Abonnés en clients écrit à chaque nouvel abonné, et sa réponse devient un lead.` }
  if (sells && f >= CLIENTS_SELLS_MIN_FOLLOWERS) return { offer: 'clients', why: 'Tu vends déjà dans tes posts. Avec le commentaire vers DM, chaque personne qui commente reçoit ton lien.' }
  if (best >= VUES_REPOST_MIN_VIEWS) return { offer: 'vues', why: `Ton meilleur post a fait ${n(best)} vues. Vues en abonnés republie tout seul tes posts à +10 000 vues.` }
  if (posts.length >= 3 && best < IDEES_MAX && f < IDEES_MAX) return { offer: 'idees', why: 'Tes posts font encore moins de 1 000 vues. On commence par les idées qui en font, prises sur des posts à +1 million de vues.' }
  if (p.net === 'linkedin') return { offer: 'vues', why: 'Tu publies sur LinkedIn. Avec Vues en abonnés, chaque post devient aussi une vidéo, publiée sur 7 réseaux.' }
  return { offer: 'vues', why: `On a lu ton ${NET_NAME[p.net || ''] || 'compte'}. Avec Vues en abonnés, chaque vidéo devient aussi un post LinkedIn, et part sur 7 réseaux.` }
}

/**
 * Les cadeaux, choisis pour son compte. Leurs délais sont vrais : ils démarrent à sa première analyse,
 * restent enregistrés sur l'appareil, et ne repartent jamais à zéro.
 */
export const GIFTS = {
  vues: { title: '7 jours de message automatique aux abonnés', days: 14, lead: 'En bonus :' },
  clients: { title: 'Une vidéo Loom privée, faite pour ton compte', days: 7, lead: 'En bonus :' },
} as const
export type GiftOffer = keyof typeof GIFTS

const giftKey = (handle: string) => `empire_gift_start_${handle.toLowerCase()}`
/** Le début de ses cadeaux pour ce compte : posé une seule fois, à la première lecture. */
export function giftStart(handle: string): number {
  try {
    const k = giftKey(handle)
    const v = Number(localStorage.getItem(k)) || 0
    if (v) return v
    const now = Date.now()
    localStorage.setItem(k, String(now))
    return now
  } catch {
    return Date.now()
  }
}
export const giftDeadline = (handle: string, offer: GiftOffer) => giftStart(handle) + GIFTS[offer].days * 86_400_000

/** « 13 jours 23 heures », « 5 heures 12 minutes », « 12 minutes », rendu jusqu'à la fin exacte. Mots entiers, jamais « j » ni « h ». */
export function fmtLeft(ms: number): string {
  if (ms <= 0) return 'terminé'
  const d = Math.floor(ms / 86_400_000)
  const h = Math.floor((ms % 86_400_000) / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  const days = `${d} ${d > 1 ? 'jours' : 'jour'}`
  const hours = `${h} ${h > 1 ? 'heures' : 'heure'}`
  const minutes = `${m} ${m > 1 ? 'minutes' : 'minute'}`
  if (d > 0) return h > 0 ? `${days} ${hours}` : days
  if (h > 0) return m > 0 ? `${hours} ${minutes}` : hours
  return minutes
}

const EMAIL_KEY = 'empire_v5_email'
export function savedEmail(): string {
  try { return localStorage.getItem(EMAIL_KEY) || '' } catch { return '' }
}
export function saveEmail(e: string) {
  markEmailSeen(e)
  try { localStorage.setItem(EMAIL_KEY, e) } catch { /* l'email vaut pour cette visite */ }
}

/**
 * Les 48 heures de « tout Empire pendant 7 jours » (la même durée que l'app : src/lib/trialOffer.ts, OFFER_HOURS).
 * Le compte naît quand il donne son email à l'analyse. Le site garde deux heures, email par email, jamais remises à zéro :
 * celle de la première saisie, puis celle où le serveur a confirmé la création du compte (elle seule permet de dire que
 * l'offre est finie). Aucune question au serveur : une route qui répond sur un email dirait à n'importe qui si un compte
 * existe. Au paiement, c'est le serveur qui décide avec la vraie date du compte.
 */
export const OFFER_HOURS = 48
const EMAIL_AT_KEY = 'empire_v5_email_at'
const ACCOUNT_AT_KEY = 'empire_v5_account_at'
/** L'âge du compte n'est pas connu : email gardé avant ce changement, ou compte déjà existant. */
const AGE_UNKNOWN = 0
function readDates(key: string): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch { return {} }
}
function setDate(key: string, e: string, at: number) {
  try { localStorage.setItem(key, JSON.stringify({ ...readDates(key), [e]: at })) } catch { /* sans date, l'offre n'est plus promise */ }
}
const createdAt = (e: string) => Number(readDates(ACCOUNT_AT_KEY)[e]) || 0
function markEmailSeen(e: string) {
  if (Object.prototype.hasOwnProperty.call(readDates(EMAIL_AT_KEY), e)) return
  // Déjà gardé sans date : on ne sait pas depuis quand, on ne repart donc pas pour 48 heures.
  setDate(EMAIL_AT_KEY, e, savedEmail() === e ? AGE_UNKNOWN : Date.now())
}
/** Le serveur vient de créer son compte : ses 48 heures partent d'ici, une seule fois. */
export function markAccountCreated(e: string) {
  if (!createdAt(e)) setDate(ACCOUNT_AT_KEY, e, Date.now())
}
/** Son compte existait déjà. Sauf si le site l'a vu naître, son âge n'est pas connu, même après un premier essai en panne. */
export function markAccountOlder(e: string) {
  if (!createdAt(e)) setDate(EMAIL_AT_KEY, e, AGE_UNKNOWN)
}

/** `ouverte` : 49 € ouvre tout Empire 7 jours. `finie` : 48 heures passées depuis la création du compte. `inconnue` : on ne sait pas, donc on ne promet rien et on n'annonce pas de fin. */
export type TrialState = 'ouverte' | 'finie' | 'inconnue'
export function trialState(now = Date.now()): TrialState {
  const e = savedEmail()
  if (!e) return 'ouverte'
  const open = (at: number) => now - at < OFFER_HOURS * 3_600_000
  const created = createdAt(e)
  if (created) return open(created) ? 'ouverte' : 'finie'
  const seen = Number(readDates(EMAIL_AT_KEY)[e]) || AGE_UNKNOWN
  return seen && open(seen) ? 'ouverte' : 'inconnue'
}

/**
 * L'email donné au quiz (Kevin, 17 décembre 2026) : il arrive déjà rempli dans la barre de l'analyse, pour qu'il n'ait
 * pas à le retaper. Ce n'est pas `saveEmail` : un email déjà gardé ouvrirait l'analyse sans créer son compte.
 */
const PREFILL_KEY = 'empire_v5_prefill_email'
export function setPrefillEmail(e: string) {
  try { sessionStorage.setItem(PREFILL_KEY, e) } catch { /* il le retapera */ }
}
export function prefillEmail(): string {
  try { return sessionStorage.getItem(PREFILL_KEY) || '' } catch { return '' }
}
export function clearPrefillEmail() {
  try { sessionStorage.removeItem(PREFILL_KEY) } catch { /* rien à retirer */ }
}
/** Le lien de l'accueil qui lance l'analyse de ce compte (un @ ou un lien de réseau). */
export const analysisHref = (account: string) => `/?compte=${encodeURIComponent(account.trim())}`

/** Les actions de l'analyse : chacune est une ligne d'une offre (ou de la bande « Ce qui change »). */
export type ActionKey = 'copy' | 'clone' | 'format' | 'reaction' | 'watch' | 'cascade' | 'repost' | 'trial' | 'nets' | 'welcome' | 'keyword' | 'sales' | 'mail' | 'long' | 'link' | 'shoot' | 'api' | 'search' | 'face'
export const ACTION_FEATURE: Record<ActionKey, { offer: OfferId; row?: string; change?: string }> = {
  copy: { offer: 'idees', row: 'Copier un reel viral' },
  clone: { offer: 'idees', row: 'Clone IA' },
  format: { offer: 'idees', row: 'Tes idées en formats viraux' },
  reaction: { offer: 'idees', row: 'Tes idées en formats viraux' },
  watch: { offer: 'idees', row: 'Ce qui marche dans ta niche' },
  cascade: { offer: 'vues', row: 'Contenus en cascade' },
  repost: { offer: 'vues', row: 'Repartage automatique' },
  trial: { offer: 'vues', row: 'Reels d’essai automatiques' },
  nets: { offer: 'vues', change: 'Publication automatique' },
  welcome: { offer: 'clients', row: 'Message automatique aux abonnés' },
  keyword: { offer: 'clients', row: 'Commentaire vers DM' },
  sales: { offer: 'clients', row: 'Posts de vente automatiques' },
  mail: { offer: 'clients', row: 'Newsletter de vente' },
  long: { offer: 'clients', row: 'Tes vidéos longues en formats viraux' },
  link: { offer: 'vues', change: 'Liens suivis' },
  shoot: { offer: 'vues', row: 'Shooting photo IA' },
  api: { offer: 'vues', row: 'API Empire' },
  search: { offer: 'idees', row: 'Ce qui marche dans ta niche' },
  face: { offer: 'idees', row: 'Clone IA' },
}
/** L'outil ouvert sur la page d'accueil (son id), et l'action qu'il lance dans les offres. */
const TOOL_ACTION: Record<string, ActionKey> = { formats: 'format', salesrepost: 'sales', mcp: 'api' }
export const toolAction = (id?: string | null): ActionKey | undefined => {
  if (!id) return undefined
  const k = TOOL_ACTION[id] || id
  return k in ACTION_FEATURE ? (k as ActionKey) : undefined
}
const OFFER_INDEX: Record<OfferId, number> = { idees: 0, vues: 1, clients: 2 }
/** L'action dans une offre : incluse ou non, et sa valeur quand elle change d'une offre à l'autre (« 1 réseau », « 7 réseaux »). */
export function actionIn(offer: OfferId, action: ActionKey): { ok: boolean; label: string; value?: string } {
  const f = ACTION_FEATURE[action]
  const ok = RANK[offer] >= RANK[f.offer]
  if (f.change) {
    const c = CHANGES.find((x) => x.label === f.change)!
    return { ok, label: c.label, value: c.values[OFFER_INDEX[offer]] }
  }
  return { ok, label: f.row! }
}

/** Le nom de l'offre du moment, d'après le mois : le même que dans l'app (src/lib/trialOffer.ts, seasonOfferName). */
export function seasonOfferName(d = new Date()): string {
  const m = d.getMonth() + 1
  if (m === 12) return 'Offre de Noël'
  if (m <= 2) return 'Offre d’hiver'
  if (m <= 5) return 'Offre de printemps'
  if (m <= 8) return 'Offre d’été'
  if (m === 9) return 'Offre de rentrée'
  return 'Offre d’automne'
}
