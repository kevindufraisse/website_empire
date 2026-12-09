'use client'

/**
 * MAQUETTE V2 (pas branchée) : le site est l'outil.
 * État partagé : compte du visiteur, crédits offerts, espace invité, portes (compte, 1 €).
 * Toutes les données sont des exemples ; aucun appel serveur.
 */

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export type Cat = 'ideas' | 'views' | 'clients'
export type ToolId =
  | 'spy' | 'niche' | 'reel2post' | 'post2reel' | 'journal' | 'formats'
  | 'repost' | 'cascade' | 'trial'
  | 'link' | 'magnet' | 'welcome' | 'salesrepost'

export type Tool = {
  id: ToolId
  cat: Cat
  name: string
  verb: string            // ce qu'il fait, en une ligne
  input: string           // ce que le visiteur donne
  cost: number            // crédits pour l'action principale (0 = gratuit)
  paidAction: string      // ce qui exige le paiement
  star?: boolean          // coup d'essai mis en avant
}

export const CATS: Record<Cat, { n: string; title: string; short: string; promise: string }> = {
  ideas: { n: '01', title: 'Idées en vues', short: 'Idées → vues', promise: 'Tu n’as plus à chercher quoi dire, ni comment le dire.' },
  views: { n: '02', title: 'Vues en abonnés', short: 'Vues → abonnés', promise: 'Chaque vue que tu fais une fois, tu la refais sur 7 réseaux.' },
  clients: { n: '03', title: 'Abonnés en clients', short: 'Abonnés → clients', promise: 'Chaque abonné reçoit un message, un lien, une page. Pas seulement un like.' },
}

export const TOOLS: Tool[] = [
  { id: 'reel2post', cat: 'ideas', name: 'Ce reel en post LinkedIn', verb: 'Colle un reel, on écrit ton post avec ton avis dedans.', input: 'Le lien d’un reel', cost: 85, paidAction: 'Publier sur LinkedIn', star: true },
  { id: 'post2reel', cat: 'ideas', name: 'Ce post en reel illustré', verb: 'Colle un post, on monte le reel avec le texte gravé.', input: 'Un post LinkedIn', cost: 40, paidAction: 'Télécharger ou publier', star: true },
  { id: 'spy', cat: 'ideas', name: 'Espionner un concurrent', verb: 'Ses posts qui ont le mieux marché ce mois, et pourquoi.', input: 'Son compte', cost: 10, paidAction: 'Alerte chaque semaine' },
  { id: 'niche', cat: 'ideas', name: 'Les posts viraux de ta niche', verb: 'Ce que ton audience regarde en ce moment.', input: 'Ton métier', cost: 10, paidAction: 'En faire mon post' },
  { id: 'journal', cat: 'ideas', name: 'Journal d’idées', verb: 'Une note dictée devient 3 contenus prêts à filmer.', input: 'Une note', cost: 20, paidAction: 'Le bot Telegram' },
  { id: 'formats', cat: 'ideas', name: 'Formats prouvés', verb: 'Réaction, classement, fausse FAQ : filme 20 s, on monte.', input: 'Ta caméra', cost: 30, paidAction: 'Ta vidéo sans filigrane' },
  { id: 'repost', cat: 'views', name: 'Republier tes meilleurs posts', verb: 'Tes posts qui dorment, et les vues qu’ils laissent sur la table.', input: 'Ton compte', cost: 0, paidAction: 'Activer la republication', star: true },
  { id: 'cascade', cat: 'views', name: 'Multidiffusion en cascade', verb: 'Un post devient 7 posts, un par réseau.', input: 'Un post', cost: 15, paidAction: 'Publier sur 7 réseaux' },
  { id: 'trial', cat: 'views', name: 'Reels d’essai', verb: 'Ton reel montré aux non-abonnés, invisible sur ton profil.', input: 'Rien', cost: 0, paidAction: 'Activer sur Instagram' },
  { id: 'link', cat: 'clients', name: 'Lien tracké', verb: 'Un lien qui sort d’Instagram et compte chaque clic.', input: 'Ta destination', cost: 0, paidAction: 'Le garder plus de 48 h', star: true },
  { id: 'magnet', cat: 'clients', name: 'Page lead magnet', verb: 'Ta ressource contre un email, à tes couleurs.', input: 'Ta ressource', cost: 0, paidAction: 'Récupérer les emails' },
  { id: 'welcome', cat: 'clients', name: 'Bonjour aux nouveaux abonnés', verb: 'Un message de toi à chacun, dès qu’il s’abonne.', input: 'Ton compte', cost: 0, paidAction: 'Envoyer' },
  { id: 'salesrepost', cat: 'clients', name: 'Republier tes posts de vente', verb: 'Tes posts avec un lien, remis en ligne toutes les 3 semaines.', input: 'Ton compte', cost: 0, paidAction: 'Activer' },
]

export const toolsOf = (c: Cat) => TOOLS.filter((t) => t.cat === c)
export const toolById = (id: ToolId) => TOOLS.find((t) => t.id === id)!

export const FREE_CREDITS = 500

export const PLANS = [
  { id: 'essentiel', name: 'Essentiel', monthly: 39, nets: 2, tag: 'Pour démarrer', items: ['Espionner 3 concurrents', 'Reel en post, post en reel', 'Publication sur 2 réseaux', 'Usage limité par jour'] },
  { id: 'pro', name: 'Pro', monthly: 99, nets: 7, featured: true, tag: 'Le plus choisi', items: ['Tous les formats prouvés', 'Publication sur 7 réseaux', 'Republication des meilleurs posts', 'Reels d’essai, liens trackés', 'Usage limité par jour'] },
  { id: 'business', name: 'Business', monthly: 249, nets: 7, tag: 'Pour vendre', items: ['Tout Pro', 'Bonjour aux nouveaux abonnés', 'DM sur un mot commenté', 'Pages lead magnet', 'Republication des posts de vente', 'Usage étendu par jour'] },
  { id: 'club', name: 'Club', monthly: 499, nets: 7, tag: 'Avec Kevin', items: ['Tout Business, sans limite', 'Live chaque lundi + replays', 'Groupe WhatsApp privé', 'Onboarding 1-1'] },
] as const
export type PlanId = typeof PLANS[number]['id']

export type SpaceItem = { id: string; tool: ToolId; label: string; at: number }

type Gate = 'account' | 'paid' | 'credits' | null

type State = {
  handle: string
  network: 'instagram' | 'linkedin'
  clientValue: number | null
  credits: number
  user: string | null
  paid: boolean
  /** L'identifiant de la formule choisie : ceux de PLANS ici, ou ceux d'une autre maquette (v5 a sa propre grille). */
  plan: string
  items: SpaceItem[]
  gate: Gate
  gateReason: string
  spaceOpen: boolean
}

type Api = State & {
  setHandle: (h: string) => void
  setClientValue: (v: number | null) => void
  spend: (cost: number) => boolean
  addItem: (tool: ToolId, label: string) => void
  askGate: (g: Exclude<Gate, null>, reason: string) => void
  closeGate: () => void
  signUp: (email: string) => void
  pay: (plan: string) => void
  setSpaceOpen: (v: boolean) => void
  reset: () => void
}

const Ctx = createContext<Api | null>(null)

const initial: State = {
  handle: '', network: 'instagram', clientValue: null, credits: FREE_CREDITS, user: null, paid: false, plan: 'pro', items: [], gate: null, gateReason: '', spaceOpen: false,
}

export function StateProvider({ children }: { children: ReactNode }) {
  const [s, set] = useState<State>(initial)
  const api = useMemo<Api>(() => ({
    ...s,
    setHandle: (h) => set((x) => ({ ...x, handle: h.replace(/^@/, ''), network: /linkedin|\/in\//i.test(h) ? 'linkedin' : 'instagram' })),
    setClientValue: (v) => set((x) => ({ ...x, clientValue: v })),
    spend: (cost) => {
      if (cost <= 0) return true
      if (s.paid) return true
      if (s.credits < cost) { set((x) => ({ ...x, gate: 'credits', gateReason: `Cette action coûte ${cost} crédits, il t’en reste ${x.credits}.` })); return false }
      set((x) => ({ ...x, credits: x.credits - cost }))
      return true
    },
    addItem: (tool, label) => set((x) => (x.items.some((i) => i.tool === tool && i.label === label) ? x : { ...x, items: [...x.items, { id: `${tool}-${Date.now()}`, tool, label, at: Date.now() }] })),
    askGate: (g, reason) => set((x) => ({ ...x, gate: g, gateReason: reason })),
    closeGate: () => set((x) => ({ ...x, gate: null })),
    signUp: (email) => set((x) => ({ ...x, user: email, gate: x.gate === 'account' ? null : x.gate })),
    pay: (plan) => set((x) => ({ ...x, paid: true, plan, gate: null, user: x.user || 'toi@exemple.fr' })),
    setSpaceOpen: (v) => set((x) => ({ ...x, spaceOpen: v })),
    reset: () => set(initial),
  }), [s])
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useEmpire() {
  const v = useContext(Ctx)
  if (!v) throw new Error('StateProvider manquant')
  return v
}

/** Le chiffre qu'il a donné, rendu en phrase pour la porte de paiement */
export function roiLine(clientValue: number | null, monthly: number) {
  if (!clientValue) return `${monthly} € par mois. Un seul client te rembourse l’année.`
  const months = Math.max(1, Math.round(clientValue / monthly))
  return `Tu as dit qu’un client te rapporte ${clientValue.toLocaleString('fr-FR')} €. À ${monthly} € par mois, un client tous les ${months} mois te rembourse. Le reste, c’est pour toi.`
}
