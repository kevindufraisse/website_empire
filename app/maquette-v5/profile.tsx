'use client'

/**
 * Le profil réel du visiteur, lu sur son compte dès qu'il donne son @ (route /api/maquette/profile).
 * Les scènes du téléphone le lisent par `useProfile()` : sans profil, elles gardent les exemples de Kevin.
 * Toutes les images passent par /api/maquette/img : les CDN d'Instagram et LinkedIn refusent le hotlink.
 */

import { createContext, useContext, type ReactNode } from 'react'

export type ProfileNet = 'instagram' | 'linkedin' | 'tiktok' | 'youtube'

export type ProfilePost = {
  id: string
  /** Vignette déjà passée par le proxy d'images. */
  thumb: string
  views: number
  url?: string
  caption?: string
}

export type Profile = {
  net: ProfileNet
  handle: string
  name: string
  firstName: string
  /** Photo de profil déjà passée par le proxy, ou null si le réseau n'en rend pas. */
  photo: string | null
  bio: string
  /** Son métier quand le réseau le donne (titre LinkedIn, catégorie Instagram), sinon vide. */
  job?: string
  followers: number | null
  /** Les derniers posts, les plus vus d'abord. */
  posts: ProfilePost[]
  fetchedAt: number
}

const Ctx = createContext<Profile | null>(null)

export function ProfileProvider({ profile, children }: { profile: Profile | null; children: ReactNode }) {
  return <Ctx.Provider value={profile}>{children}</Ctx.Provider>
}

/** Le profil du visiteur, ou null tant qu'il n'a rien donné (ou que son compte n'a rien rendu). */
export function useProfile() {
  return useContext(Ctx)
}

/* ------------------------------------------------------------------ */
/* Lecture et mémoire                                                  */
/* ------------------------------------------------------------------ */

export const PROFILE_KEY = 'empire_v5_profile'

export function loadProfile(): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null')
    return p && typeof p.handle === 'string' && Array.isArray(p.posts) ? (p as Profile) : null
  } catch {
    return null
  }
}

export function saveProfile(p: Profile | null) {
  try {
    if (p) localStorage.setItem(PROFILE_KEY, JSON.stringify(p))
    else localStorage.removeItem(PROFILE_KEY)
  } catch {
    /* stockage refusé : le profil vaut pour cette visite */
  }
}

/** Appelle la route du site. Rend null si rien d'exploitable (compte privé, introuvable, clé absente, réseau en panne). */
export async function fetchProfile(net: ProfileNet, handle: string, signal?: AbortSignal): Promise<Profile | null> {
  try {
    const r = await fetch(`/api/maquette/profile?net=${net}&handle=${encodeURIComponent(handle)}`, { signal })
    if (!r.ok) return null
    const j = (await r.json()) as { profile?: Profile | null }
    return j?.profile ?? null
  } catch {
    return null
  }
}

/**
 * Son vrai métier, ou rien. Instagram rend souvent une catégorie générique (« Community », « Personal blog »,
 * « Créateur de contenu numérique ») qui sonne faux dans une phrase : on ne la garde pas.
 */
const GENERIC_JOBS = /^(community|personal blog|blog personnel|creator|cr[ée]ateur( de contenu( num[ée]rique)?)?|digital creator|public figure|personnalit[ée] publique|artist|artiste|entrepreneur|video creator|cr[ée]ateur de vid[ée]os|blogger|blogueur|news ?&? ?media website|media|m[ée]dia|education|[ée]ducation|just for fun|page)$/i
export function realJob(p: Profile | null | undefined): string {
  const j = (p?.job || '').trim()
  return j && !GENERIC_JOBS.test(j) ? j : ''
}

/** Un reel lu à partir de son lien, ou trouvé par une recherche. Vignette et photo déjà passées par le proxy. */
export type Reel = {
  url: string
  net: 'instagram' | 'tiktok' | 'youtube'
  thumb: string
  views: number
  likes?: number
  caption?: string
  author?: string
  authorPhoto?: string | null
  durationS?: number
}

/** Lit un reel à partir de son lien (Instagram, TikTok, YouTube). Null si illisible : l'outil le dit, jamais d'erreur. */
export async function fetchReel(url: string, signal?: AbortSignal): Promise<Reel | null> {
  try {
    const r = await fetch(`/api/maquette/reel?url=${encodeURIComponent(url.trim())}`, { signal })
    if (!r.ok) return null
    const j = (await r.json()) as { reel?: Reel | null }
    return j?.reel && j.reel.thumb ? j.reel : null
  } catch {
    return null
  }
}

/** Les reels du mois qui percent sur un sujet, les plus vus d'abord (12 au plus). Vide si rien. */
export async function fetchViral(q: string, signal?: AbortSignal): Promise<Reel[]> {
  try {
    const r = await fetch(`/api/maquette/viral?q=${encodeURIComponent(q.trim())}`, { signal })
    if (!r.ok) return []
    const j = (await r.json()) as { reels?: Reel[] }
    return Array.isArray(j?.reels) ? j.reels : []
  } catch {
    return []
  }
}

/* ------------------------------------------------------------------ */
/* Aides pour les scènes                                               */
/* ------------------------------------------------------------------ */

/** L'URL d'une image tierce, servie par notre proxy. */
export const proxied = (u: string) => `/api/maquette/img?u=${encodeURIComponent(u)}`

export const fmtViews = (n: number) => n.toLocaleString('fr-FR').replace(/ /g, ' ')

export function firstNameOf(name: string) {
  const w = name.trim().split(/\s+/)[0] || name.trim()
  return w.replace(/[,.|·]+$/, '')
}

/** Le début d'une légende, sans hashtags ni retours à la ligne, coupé au mot. Vide si la légende est vide. */
export function shortCaption(c: string | undefined | null, max = 70): string {
  if (!c) return ''
  const t = c.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/@[\w.]+/g, '').replace(/\s+/g, ' ').trim()
  if (!t) return ''
  if (t.length <= max) return t
  const cut = t.slice(0, max)
  const sp = cut.lastIndexOf(' ')
  return `${(sp > max * 0.5 ? cut.slice(0, sp) : cut).replace(/[\s,.;:!?–-]+$/, '')}…`
}

/** Les posts du visiteur qui ont une légende lisible, les plus vus d'abord. */
export function captionedPosts(posts: ProfilePost[], min = 12): ProfilePost[] {
  return posts.filter((p) => shortCaption(p.caption, 200).length >= min)
}

/** Le @ du visiteur, réduit à ce qui passe dans un lien graab.me. */
export function slugOf(handle: string): string {
  const s = handle.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9._-]/g, '').slice(0, 24)
  return s || 'rdv'
}

/** Les paliers de la règle « republier tout seul mes posts à plus de … » : les mêmes dans la scène et sur le téléphone. */
export const RULE_LADDER = [1000, 10000, 100000] as const

/**
 * Le seuil de la règle, choisi pour que 2 à 4 posts du visiteur le dépassent : c'est ce qui rend la scène crédible
 * (« 3 posts dépassent 10 000 vues », avec les siens). Sans posts, le seuil de l'exemple de Kevin.
 */
export function thresholdFor(posts: ProfilePost[]): number {
  if (posts.length < 2) return 10000
  for (const v of [...RULE_LADDER].reverse()) {
    if (posts.filter((p) => p.views >= v).length >= 2) return v
  }
  return RULE_LADDER[0]
}
