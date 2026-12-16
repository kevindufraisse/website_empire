/**
 * Les 3 offres d'Empire, telles que validées par Kevin le 16 décembre 2026 (board « 05 · Tarifs »).
 * La page montre des fonctionnalités, jamais des crédits : les crédits vivent dans l'app, comme les messages sur Claude.
 */

export type OfferId = 'idees' | 'vues' | 'clients'
export type ClientsTier = 499 | 799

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
    id: 'idees', name: 'Idées en vues', tagline: 'Pour faire tes premières vues', price: 49, firstMonth: 29, heading: 'Inclus',
    rows: [
      { label: 'Ce qui marche dans ta niche', desc: 'Les posts à +1 million de vues, sur 20+ réseaux' },
      { label: 'Envoie tes idées à Empire', desc: 'Un reel, une note, un vocal, connecté à tes idées' },
      { label: 'Copier un reel viral', desc: 'Script et montage d’un reel à 1 million de vues' },
      { label: 'Tes idées en formats viraux', desc: 'Mets tes idées dans les formats les plus viraux' },
      { label: 'Clone IA', desc: 'Ton visage sur les vidéos virales, sans te filmer' },
    ],
  },
  {
    id: 'vues', name: 'Vues en abonnés', tagline: 'Pour être partout et gagner des abonnés', price: 199, firstMonth: 99, heading: 'Tout Idées en vues, plus',
    rows: [
      { label: 'Contenus en cascade', desc: 'Ta vidéo devient un post, et l’inverse' },
      { label: 'Repartage automatique', desc: 'Tes posts à +10 000 vues, republiés' },
      { label: 'Reels d’essai automatiques', desc: 'Partagés tout seuls sur Instagram' },
      { label: 'Clipping par ton équipe', desc: 'Elle repartage tes posts automatiquement' },
      { label: 'Shooting photo IA', desc: 'Des photos pro de toi, sans photographe' },
      { label: 'Live chaque semaine', desc: 'Et la communauté WhatsApp' },
    ],
  },
  {
    id: 'clients', name: 'Abonnés en clients', tagline: 'Pour transformer ton audience en ventes', price: 499, tiers: [499, 799], heading: 'Tout Vues en abonnés, plus',
    rows: [
      { label: 'Message automatique aux abonnés', desc: 'Sa réponse devient un lead' },
      { label: 'Posts de vente automatiques', desc: 'Stories, carrousels, reels, chaque semaine' },
      { label: 'Commentaire vers DM', desc: 'Un mot commenté, ta ressource en DM' },
      { label: 'Newsletter de vente', desc: 'Ton meilleur reel devient une newsletter' },
      { label: 'Montage de tes vidéos longues', desc: 'Notre équipe monte tes vidéos longues' },
      { label: 'Tes vidéos longues en formats viraux', desc: 'Découpées dans les formats qui marchent' },
    ],
  },
]

/** Ce qui existe dans les 3 offres mais change de l'une à l'autre (la bande « Ce qui change »). */
export const CHANGES: readonly { label: string; desc: string; values: readonly [string, string, string] }[] = [
  { label: 'Montage livré en', desc: 'Ta vidéo prête à publier', values: ['1 à 3 h', 'moins d’1 h', 'instantané'] },
  { label: 'Publication automatique', desc: 'Instagram, TikTok, YouTube et plus', values: ['1 réseau', '7 réseaux', '7 réseaux'] },
  { label: 'Liens suivis', desc: 'Sache quel post te rapporte des clients', values: ['Non', '1 lien', 'illimités'] },
]

export const offerById = (id: OfferId) => OFFERS.find((o) => o.id === id)!

/** Chaque action de la page d'accueil ouvre l'offre qui la contient. */
export const ACTION_OFFER: Record<string, OfferId> = {
  copy: 'idees', clone: 'idees', watch: 'idees', formats: 'idees', mcp: 'idees',
  nets: 'vues', repost: 'vues', trial: 'vues', shoot: 'vues', link: 'vues',
  welcome: 'clients', sales: 'clients', keyword: 'clients', mail: 'clients', long: 'clients',
}

/** À partir de là, on recommande Abonnés en clients : il a déjà une audience à transformer. */
export const CLIENTS_MIN_FOLLOWERS = 10_000
export function recommendOffer(followers: number | null | undefined): OfferId {
  return (followers ?? 0) >= CLIENTS_MIN_FOLLOWERS ? 'clients' : 'vues'
}

/**
 * Les cadeaux, choisis pour son compte. Leurs délais sont vrais : ils démarrent à sa première analyse,
 * restent enregistrés sur l'appareil, et ne repartent jamais à zéro.
 */
export const GIFTS = {
  vues: { title: '7 jours de message automatique aux abonnés', days: 14, lead: 'Offert pour' },
  clients: { title: 'Une vidéo Loom privée, faite pour ton compte', days: 7, lead: 'En bonus pour' },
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

/** « 13 j 23 h », « 5 h 12 min », rendu jusqu'à la fin exacte. */
export function fmtLeft(ms: number): string {
  if (ms <= 0) return 'terminé'
  const d = Math.floor(ms / 86_400_000)
  const h = Math.floor((ms % 86_400_000) / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  return d > 0 ? `${d} j ${h} h` : `${h} h ${String(m).padStart(2, '0')} min`
}

const EMAIL_KEY = 'empire_v5_email'
export function savedEmail(): string {
  try { return localStorage.getItem(EMAIL_KEY) || '' } catch { return '' }
}
export function saveEmail(e: string) {
  try { localStorage.setItem(EMAIL_KEY, e) } catch { /* l'email vaut pour cette visite */ }
}
