'use client'

/**
 * Le profil réel du visiteur, lu sur son compte dès qu'il donne son @ (route /api/maquette/profile).
 * Les scènes du téléphone le lisent par `useProfile()` : sans profil, elles gardent les exemples de Kevin.
 * Toutes les images passent par /api/maquette/img : les CDN d'Instagram et LinkedIn refusent le hotlink.
 */

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type ProfileNet = 'instagram' | 'linkedin' | 'tiktok' | 'youtube'

export type ProfilePost = {
  publishedAt?: number
  viewsEstimated?: boolean
  id: string
  /** Vignette déjà passée par le proxy d'images. */
  thumb: string
  views: number
  url?: string
  caption?: string
  /** LinkedIn : réactions réelles (les vues d'un profil perso sont estimées depuis elles). */
  likes?: number
  comments?: number
  /** Un post texte sans image : sa vignette est une carte de texte. */
  textOnly?: boolean
  /** Sa vidéo (lien signé qui expire en quelques heures) : jouée dans la roue, sinon on garde la vignette. */
  video?: string | null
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
  observations?: { at?: number; views?: number; likes?: number; comments?: number; title?: string; question?: boolean; invitation?: boolean }[]
  activity?: { times: number[]; sample: number; networks: string[] }
  /** Le compte d'exemple (Kevin), montré quand le visiteur n'a rien donné ou que son compte n'a rien rendu. */
  example?: boolean
}

const Ctx = createContext<Profile | null>(null)

/**
 * Kevin, 22 décembre 2026 : « c'est bien de personnaliser, mais s'il y a rien c'est nul ». Un compte sans photo et sans
 * au moins deux posts avec image ne remplit pas les scènes : elles gardent les exemples de Kevin.
 */
export function isThinProfile(p: Profile | null): boolean {
  if (!p) return true
  const withImage = p.posts.filter((post) => post.thumb && !post.textOnly).length
  return !p.photo && withImage < 2
}
export function ProfileProvider({ profile, children }: { profile: Profile | null; children: ReactNode }) {
  return <Ctx.Provider value={isThinProfile(profile) ? null : profile}>{children}</Ctx.Provider>
}

/** Le profil du visiteur, ou null tant qu'il n'a rien donné (ou que son compte n'a rien rendu). */
export function useProfile() {
  return useContext(Ctx)
}

/* ------------------------------------------------------------------ */
/* Lecture et mémoire                                                  */
/* ------------------------------------------------------------------ */

export const PROFILE_KEY = 'empire_v5_profile'

/**
 * Ce qui coûte une recherche (analyse Gemini, reels ScrapeCreators, concurrents) est gardé sur l'appareil :
 * recharger la page ou revenir ne relance rien. Une valeur vide n'est jamais gardée.
 */
const STORE_PREFIX = 'empire_v5_cache:'
/** Une analyse gardée sert une semaine : revenir sur le site ne relance rien et ne rejoue aucun chargement. */
export const KEEP_MS = 7 * 24 * 3600 * 1000
/**
 * Les images d'Instagram, TikTok et LinkedIn portent leur date de fin dans leur adresse (1 à 4 jours après la lecture).
 * Quand plus d'un quart ne s'ouvre plus, on relit ; avant, ça ne servirait à rien.
 */
export function mediaExpired(v: unknown, now = Date.now()): boolean {
  let text = JSON.stringify(v ?? null)
  for (let i = 0; i < 2; i++) text = text.replace(/%25/g, '%').replace(/%3D/gi, '=').replace(/%26/g, '&').replace(/%3F/gi, '?')
  const ends = [
    ...Array.from(text.matchAll(/[?&]oe=([0-9a-f]{8})(?![0-9a-f])/gi), (m) => parseInt(m[1], 16)),
    ...Array.from(text.matchAll(/[?&](?:x-expires|e)=(\d{10})(?!\d)/g), (m) => Number(m[1])),
  ]
  return ends.length > 0 && ends.filter((t) => t * 1000 < now).length * 4 > ends.length
}
export function cacheGet<T>(key: string, maxAgeMs: number): T | null {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_PREFIX + key) || 'null') as { at: number; v: T } | null
    return raw && Date.now() - raw.at < maxAgeMs && !mediaExpired(raw.v) ? raw.v : null
  } catch {
    return null
  }
}
export function cacheSet<T>(key: string, v: T) {
  try {
    localStorage.setItem(STORE_PREFIX + key, JSON.stringify({ at: Date.now(), v }))
  } catch {
    // Stockage plein : on retire les plus vieux et on réessaie une fois.
    try {
      Object.keys(localStorage).filter((k) => k.startsWith(STORE_PREFIX)).slice(0, 20).forEach((k) => localStorage.removeItem(k))
      localStorage.setItem(STORE_PREFIX + key, JSON.stringify({ at: Date.now(), v }))
    } catch { /* tant pis : la valeur vaut pour cette visite */ }
  }
}

export function loadProfile(): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null')
    if (!(p && typeof p.handle === 'string' && Array.isArray(p.posts))) return null
    // Un profil gardé d'avant le 22 décembre 2026 peut porter la silhouette grise : ta photo (Kevin) reprend sa place.
    if (typeof p.photo === 'string' && /YW5vbnltb3VzX3Byb2ZpbGVfcGlj|anonymous_profile_pic/.test(p.photo)) p.photo = null
    return p as Profile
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

const profileUrl = (net: ProfileNet, handle: string, warm = false) => `/api/maquette/profile?net=${net}&handle=${encodeURIComponent(handle)}${warm ? '&warm=1' : ''}`
async function readProfile(url: string, signal?: AbortSignal): Promise<Profile | null> {
  try {
    const r = await fetch(url, { signal })
    if (!r.ok) return null
    const j = (await r.json()) as { profile?: Profile | null }
    return j?.profile ?? null
  } catch {
    return null
  }
}

/** Les comptes déjà en cours de lecture pendant que le visiteur tapait : le clic reprend la même lecture. */
const warming = new Map<string, Promise<Profile | null>>()
const warmKey = (net: ProfileNet, handle: string) => `${net}:${handle.replace(/^@/, '').toLowerCase()}`

export function checkOtherProfile(net: ProfileNet, handle: string, signal: AbortSignal) {
  // Lecture seule. Ne remplace pas le compte principal et ne valide pas une nouvelle demande commerciale.
  return readProfile(profileUrl(net, handle, true), signal)
}

/** Lecture préparée pendant la saisie, avant la validation du compte principal. */
export function warmProfile(net: ProfileNet, handle: string) {
  const k = warmKey(net, handle)
  if (warming.has(k)) return
  warming.set(k, readProfile(profileUrl(net, handle, true)))
  if (warming.size > 20) warming.delete(warming.keys().next().value as string)
}

/** Appelle la route du site. Rend null si rien d'exploitable (compte privé, introuvable, clé absente, réseau en panne). */
export async function fetchProfile(net: ProfileNet, handle: string, signal?: AbortSignal): Promise<Profile | null> {
  const pending = warming.get(warmKey(net, handle))
  if (pending) {
    // Déjà lu pendant la frappe : on prend ce résultat, et on dit au serveur que le visiteur a validé (base, Slack).
    void readProfile(profileUrl(net, handle))
    const p = await pending
    if (p) return p
  }
  return readProfile(profileUrl(net, handle), signal)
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
  /** La vidéo (lien signé qui expire en quelques heures) : jouée dans la maquette, sinon on garde la vignette. */
  video?: string | null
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
  const key = `viral:${q.trim().toLowerCase()}`
  const kept = cacheGet<Reel[]>(key, KEEP_MS)
  if (kept?.length) return kept
  try {
    const r = await fetch(`/api/maquette/viral?q=${encodeURIComponent(q.trim())}`, { signal })
    if (!r.ok) return []
    const j = (await r.json()) as { reels?: Reel[] }
    const list = Array.isArray(j?.reels) ? j.reels : []
    if (list.length) cacheSet(key, list)
    return list
  } catch {
    return []
  }
}

/** Plusieurs sujets en une seule requête (le navigateur garde ses connexions pour les images). */
export async function fetchViralMany(qs: string[], signal?: AbortSignal): Promise<Reel[][]> {
  if (qs.length < 2) return Promise.all(qs.map((q) => fetchViral(q, signal)))
  const kept = qs.map((q) => cacheGet<Reel[]>(`viral:${q.trim().toLowerCase()}`, KEEP_MS))
  if (kept.every((x) => x?.length)) return kept as Reel[][]
  try {
    const r = await fetch(`/api/maquette/viral?${qs.map((q) => `q=${encodeURIComponent(q.trim())}`).join('&')}`, { signal })
    if (!r.ok) return qs.map(() => [])
    const j = (await r.json()) as { lists?: Reel[][] }
    const lists = qs.map((_, i) => (Array.isArray(j?.lists?.[i]) ? j.lists![i] : []))
    lists.forEach((l, i) => { if (l.length) cacheSet(`viral:${qs[i].trim().toLowerCase()}`, l) })
    return lists
  } catch {
    return qs.map(() => [])
  }
}

/** Les reels qui percent sur un sujet, lus une fois par page et par sujet (les scènes rejouent en boucle). */
const viralCache = new Map<string, Promise<Reel[]>>()
export function useViral(q: string | null | undefined): Reel[] | null {
  const key = (q || '').trim().toLowerCase()
  const [list, setList] = useState<Reel[] | null>(null)
  useEffect(() => {
    if (!key) { setList(null); return }
    let alive = true
    let pr = viralCache.get(key)
    if (!pr) { pr = fetchViral(key); viralCache.set(key, pr) }
    pr.then((r) => { if (alive) setList(r.filter((x) => x.thumb)) })
    return () => { alive = false }
  }, [key])
  return key ? list : null
}

/* ------------------------------------------------------------------ */
/* Ce qu'Empire tire de son compte (Render, /api/public/profile-insight) */
/* ------------------------------------------------------------------ */

export type RemakeFormat = 'classement' | 'devine' | 'pourcontre' | 'questions'
export type Remake = { format: RemakeFormat; title: string; items: string[]; hook: string }
export type Insight = {
  /** Ce qu'il vend et à qui, lu dans sa bio et ses posts. */
  niche: string
  /** Ce qu'il fait, en 2 à 4 mots comme sous un nom de profil : « Créateur de contenu · business ». */
  tagline?: string
  /** La personne, la marque ou l'œuvre dont parle son post refait (« Squeezie ») : de quoi trouver les reels qui l'illustrent. */
  subject?: string
  audience: string
  /** De quoi trouver ses vrais concurrents : des sujets, jamais un média. */
  competitorQueries: string[]
  /** Son post refait dans les formats d'Empire, avec les règles de titre de l'app. */
  remakes: Remake[]
  newsletter: { subject: string; body: string } | null
  /** Ses idées racontées avec un sujet que tout le monde connaît (la logique des idées de l'app, en léger). */
  ponts?: Pont[]
}
/** Idée, mécanisme, sujet connu (1 à 3 mots, cherchable sur Instagram), titre du post illustré. */
export type Pont = { idee: string; mecanisme: string; sujet: string; titre: string; /** Les mots tapés sur Instagram, sans double sens (« Iron Man Marvel », pas le triathlon). */ recherche?: string }
export type InsightState = {
  value: Insight | null
  loading: boolean
  /** Le post refait (son meilleur, ou celui qu'il a touché dans le scan). */
  postId?: string
  /** Choisir un autre post : les formats et la newsletter sont refaits pour lui. */
  pick?: (postId: string) => void
}

/** L'analyse rapide : sa niche et ses recherches de concurrents, avant l'analyse complète. */
export type QuickNiche = { niche: string; tagline?: string; audience?: string; competitorQueries: string[] }
export async function fetchQuickNiche(net: ProfileNet, handle: string, signal?: AbortSignal): Promise<QuickNiche | null> {
  const key = `niche:${net}:${handle.toLowerCase()}`
  const kept = cacheGet<QuickNiche>(key, KEEP_MS)
  if (kept?.competitorQueries?.length) return kept
  try {
    const r = await fetch(`/api/maquette/niche?net=${net}&handle=${encodeURIComponent(handle)}`, { signal })
    if (!r.ok) return null
    const j = (await r.json()) as { niche?: QuickNiche | null }
    if (!j?.niche || !Array.isArray(j.niche.competitorQueries)) return null
    if (j.niche.competitorQueries.length) cacheSet(key, j.niche)
    return j.niche
  } catch {
    return null
  }
}

export async function fetchInsight(net: ProfileNet, handle: string, postId: string | undefined, signal?: AbortSignal): Promise<{ insight: Insight | null; postId?: string }> {
  const key = `insight2:${net}:${handle.toLowerCase()}:${postId || ''}`
  const kept = cacheGet<{ insight: Insight; postId?: string }>(key, KEEP_MS)
  if (kept?.insight) return kept
  try {
    const r = await fetch(`/api/maquette/insight?net=${net}&handle=${encodeURIComponent(handle)}${postId ? `&post=${encodeURIComponent(postId)}` : ''}`, { signal })
    if (!r.ok) return { insight: null }
    const j = (await r.json()) as { insight?: Insight | null; postId?: string }
    if (j?.insight) cacheSet(key, { insight: j.insight, postId: j.postId })
    return { insight: j?.insight ?? null, postId: j?.postId }
  } catch {
    return { insight: null }
  }
}

const InsightCtx = createContext<InsightState>({ value: null, loading: false })
export function InsightProvider({ value, children }: { value: InsightState; children: ReactNode }) {
  return <InsightCtx.Provider value={value}>{children}</InsightCtx.Provider>
}
export function useInsight() {
  return useContext(InsightCtx)
}

/* ------------------------------------------------------------------ */
/* Les posts LinkedIn qui marchent dans sa niche (compte LinkedIn)      */
/* ------------------------------------------------------------------ */

export type LinkedInViral = { url: string; text: string; likes: number; comments: number; author: string; authorPhoto: string | null; authorHeadline: string; image: string | null }

async function fetchLinkedInViral(q: string): Promise<LinkedInViral[]> {
  const key = `liviral:${q.trim().toLowerCase()}`
  const kept = cacheGet<LinkedInViral[]>(key, KEEP_MS)
  if (kept?.length) return kept
  try {
    const r = await fetch(`/api/maquette/linkedin-viral?q=${encodeURIComponent(q.trim())}`)
    if (!r.ok) return []
    const j = (await r.json()) as { posts?: LinkedInViral[] }
    const list = Array.isArray(j?.posts) ? j.posts : []
    if (list.length) cacheSet(key, list)
    return list
  } catch {
    return []
  }
}

/** Le post LinkedIn le plus réactif de sa niche : sa première recherche, sinon la deuxième. Lu une fois par page. */
const liViralCache = new Map<string, Promise<LinkedInViral[]>>()
export function useLinkedInViral(queries: string[] | undefined, on: boolean): LinkedInViral[] {
  const qs = (queries || []).map((q) => q.trim()).filter((q) => q.length >= 2).slice(0, 2)
  const key = on ? qs.join('|').toLowerCase() : ''
  const [list, setList] = useState<LinkedInViral[]>([])
  useEffect(() => {
    if (!key) { setList([]); return }
    let alive = true
    let pr = liViralCache.get(key)
    if (!pr) {
      pr = (async () => { for (const q of qs) { const l = await fetchLinkedInViral(q); if (l.length) return l } return [] })()
      liViralCache.set(key, pr)
    }
    pr.then((l) => { if (alive) setList(l) })
    return () => { alive = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return key ? list : []
}

/* ------------------------------------------------------------------ */
/* Idée légère : un pont et le reel le plus vu sur son sujet            */
/* ------------------------------------------------------------------ */

export type Bridge = { pont: Pont; reel: Reel; others: string[] }
/** Le premier pont dont le sujet a un vrai reel qui a percé : ses ponts un par un, jamais plus de 3 recherches. Lu une fois par page. */
const bridgeCache = new Map<string, Promise<Bridge | null>>()
export function useBridge(ponts: Pont[] | undefined): Bridge | null {
  const list = (ponts || []).filter((p) => p.sujet && p.titre).slice(0, 3)
  const key = list.map((p) => (p.recherche || p.sujet).toLowerCase()).join('|')
  const [b, setB] = useState<Bridge | null>(null)
  useEffect(() => {
    if (!key) { setB(null); return }
    let alive = true
    let pr = bridgeCache.get(key)
    if (!pr) {
      pr = (async () => {
        for (const p of list) {
          const reel = (await fetchViral(p.recherche || p.sujet)).filter((r) => r.thumb).sort((x, y) => y.views - x.views)[0]
          if (reel) return { pont: p, reel, others: list.filter((q) => q !== p).map((q) => q.titre) }
        }
        return null
      })()
      bridgeCache.set(key, pr)
    }
    pr.then((r) => { if (alive) setB(r) })
    return () => { alive = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return key ? b : null
}

/* ------------------------------------------------------------------ */
/* Le reel le plus vu de sa niche, refait dans les formats d'Empire     */
/* ------------------------------------------------------------------ */

/** Les titres et éléments écrits par Empire pour un reel (Render, reel-remakes). Même cache que l'outil Formats. */
const nicheRemakesMem = new Map<string, Promise<Remake[]>>()
export function useNicheRemakes(url: string | null | undefined, niche: string): Remake[] {
  const key = url ? `${url}|${niche}` : ''
  const [list, setList] = useState<Remake[]>([])
  useEffect(() => {
    if (!url) { setList([]); return }
    let alive = true
    const kept = cacheGet<Remake[]>(`remakes:${key}`, KEEP_MS)
    if (kept?.length) { setList(kept); return }
    let pr = nicheRemakesMem.get(key)
    if (!pr) {
      pr = fetch(`/api/maquette/remakes?url=${encodeURIComponent(url)}${niche ? `&niche=${encodeURIComponent(niche)}` : ''}`)
        .then((r) => r.json()).then((j) => (Array.isArray(j?.remakes) ? (j.remakes as Remake[]) : [])).catch(() => [])
      nicheRemakesMem.set(key, pr)
    }
    pr.then((l) => { if (l.length) cacheSet(`remakes:${key}`, l); if (alive) setList(l) })
    return () => { alive = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return url ? list : []
}

/* ------------------------------------------------------------------ */
/* Aides pour les scènes                                               */
/* ------------------------------------------------------------------ */

/** L'URL d'une image tierce, servie par notre proxy. */
export const proxied = (u: string) => `/api/maquette/img?u=${encodeURIComponent(u)}`

/** Les milliers gardent une espace insécable : un grand nombre ne se coupe jamais en deux lignes. */
export const fmtViews = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')
/** « 1 vue », « 2 vues » : un nombre et son mot, accordés. */
export const nb = (n: number, word: string) => `${fmtViews(n)} ${word}${n > 1 ? 's' : ''}`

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

/* ------------------------------------------------------------------ */
/* Le compte d'exemple                                                 */
/* ------------------------------------------------------------------ */

/**
 * Le compte de Kevin, montré tant que le visiteur n'a pas donné le sien (ou que le sien n'a rien rendu).
 * Vues réelles, relevées sur ses posts (les mêmes que la scène Republication).
 */
export const EXAMPLE_PROFILE: Profile = {
  net: 'instagram',
  handle: 'kevin.dufraisse',
  name: 'Kevin Dufraisse',
  firstName: 'Kevin',
  photo: '/founders/kevin-ig.jpg',
  bio: 'Fondateur d’Empire',
  job: 'personal branding',
  followers: 21498,
  posts: [
    { id: 'ex-squeezie', thumb: '/maquette-v5/t-squeezie.jpg', views: 131927, caption: 'Squeezie a mis 700 000 €.' },
    { id: 'ex-lego', thumb: '/maquette-v5/t-lego.jpg', views: 39395, caption: 'LEGO était voué à l’échec. Une seule décision a tout changé.' },
    { id: 'ex-gta', thumb: '/maquette-v5/t-gta.jpg', views: 27552, caption: 'Tu finis toutes les missions de GTA, mais tu ne postes pas une vidéo par jour.' },
    { id: 'ex-pompes', thumb: '/maquette-v5/t-pompes.jpg', views: 10790 },
    { id: 'ex-35ans', thumb: '/maquette-v5/t-35ans.jpg', views: 8957, caption: 'J’ai 35 ans et je suis célibataire.' },
    { id: 'ex-melty', thumb: '/maquette-v5/t-melty.jpg', views: 7303 },
  ],
  fetchedAt: 0,
  example: true,
}

/* ------------------------------------------------------------------ */
/* Ses concurrents, trouvés tout seuls                                 */
/* ------------------------------------------------------------------ */

/** Un compte qui perce sur le même sujet que le visiteur, avec ses reels du mois les plus vus. */
export type AutoCompetitor = {
  handle: string
  net: Reel['net']
  photo: string | null
  /** Son reel le plus vu ce mois-ci sur le sujet. */
  best: Reel
  reels: Reel[]
}

const STOP = new Set([
  'avec', 'pour', 'dans', 'plus', 'tout', 'tous', 'toute', 'toutes', 'cette', 'votre', 'notre', 'mais', 'comme', 'sans', 'chez',
  'sont', 'être', 'etre', 'fait', 'faire', 'elle', 'elles', 'nous', 'vous', 'leur', 'leurs', 'aussi', 'très', 'tres', 'bien',
  'encore', 'depuis', 'quand', 'alors', 'jamais', 'toujours', 'rien', 'quoi', 'ceux', 'celle', 'celui', 'cest', 'était', 'etait',
  'avoir', 'peut', 'veux', 'vraiment', 'seule', 'seul', 'chaque', 'entre', 'après', 'apres', 'avant', 'pendant', 'jour', 'jours',
  'this', 'that', 'with', 'from', 'your', 'have', 'what', 'when', 'just', 'will', 'about', 'they', 'them', 'into', 'more',
])

/** Les mots qui portent le sujet d'un texte : 4 lettres et plus, sans mots vides, dans l'ordre, sans doublon. */
function keywordsOf(text: string | undefined | null, n = 3): string[] {
  const out: string[] = []
  for (const raw of (text || '').replace(/#[\p{L}\p{N}_]+/gu, ' ').replace(/@[\w.]+/g, ' ').split(/[^\p{L}\p{N}]+/u)) {
    const w = raw.toLowerCase()
    if (w.length < 4 || STOP.has(w) || /^\d+$/.test(w) || out.includes(w)) continue
    out.push(w)
    if (out.length >= n) break
  }
  return out
}

/**
 * Les recherches qui décrivent sa niche : son métier quand le réseau le donne, puis le sujet de son post le plus vu,
 * puis sa bio. Deux au plus, de 2 à 3 mots : la recherche de reels rend du bruit sur une phrase entière.
 */
export function nicheQueries(p: Profile, niche?: string): string[] {
  const qs: string[] = []
  const add = (q: string) => { const t = q.trim(); if (t && !qs.includes(t)) qs.push(t) }
  // Ce qu'il a dit vendre passe avant tout : c'est la seule description sûre de sa niche.
  if (niche && niche.trim()) {
    const kw = keywordsOf(niche, 4)
    add(kw.length >= 2 ? kw.join(' ') : niche.trim().split(/\s+/).slice(0, 4).join(' '))
    return qs
  }
  const job = realJob(p)
  if (job) add(job.split(/\s+/).slice(0, 4).join(' '))
  const top = captionedPosts(p.posts)[0]
  const fromTop = keywordsOf(top?.caption, 3)
  if (fromTop.length >= 2) add(fromTop.join(' '))
  if (qs.length < 2) {
    const fromBio = keywordsOf(p.bio, 3)
    if (fromBio.length >= 2) add(fromBio.join(' '))
  }
  return qs.slice(0, 2)
}

/**
 * Ses concurrents, sans qu'il ait à les chercher : les auteurs des reels du mois qui percent sur sa niche,
 * lui exclu, rangés par leur meilleur reel. Six au plus. Vide si la recherche ne rend rien.
 */
/**
 * Les médias et les comptes géants qui sortent de n'importe quelle recherche (Konbini, Le Parisien, BFM…) :
 * ils percent partout, ce ne sont pas ses concurrents.
 */
const MEDIA_RX = /^(konbini|leparisien|le_parisien|bfm|bfmtv|bfmbusiness|m6info|tf1|lemonde|lefigaro|liberation|franceinfo|france(tv|inter|24)|brut|hugodecrypte|cur8|20minutes|ouestfrance|lci|cnews|rmc|europe1|leboncoin|vice|buzzfeed|bloomberg|forbes|cnn|bbc|nytimes|business_?insider|thefrenchtouch|topito|melty|madmoizelle|legorafi)/i
export const isMediaHandle = (h: string) => MEDIA_RX.test(h.replace(/^@/, '').replace(/[._-]?(fr|officiel|official|news|info)$/i, ''))

/** Une niche dite trop vague pour chercher ses concurrents : on lui demande ce qu'il vend plutôt que de montrer des médias. */
export function needsNiche(p: Profile, niche?: string, insight?: Insight | null): boolean {
  if (p.example) return false
  if (niche && niche.trim().length >= 3) return false
  // Empire a lu ses posts et en a tiré de quoi chercher : pas besoin de lui demander.
  if (insight?.competitorQueries?.length) return false
  return !realJob(p)
}

export async function findCompetitors(p: Profile, signal?: AbortSignal, niche?: string, insightQueries?: string[]): Promise<AutoCompetitor[]> {
  // Ce qu'il a dit vendre passe avant tout ; sinon les recherches tirées de ses posts ; sinon son métier et ses mots.
  const qs = niche?.trim() ? nicheQueries(p, niche) : insightQueries?.length ? insightQueries.slice(0, 3) : nicheQueries(p, niche)
  if (!qs.length) return []
  const lists = await fetchViralMany(qs, signal)
  const me = p.handle.toLowerCase().replace(/^@/, '')
  const by = new Map<string, AutoCompetitor>()
  const seen = new Set<string>()
  for (const r of lists.flat()) {
    if (!r?.url || seen.has(r.url)) continue
    seen.add(r.url)
    const handle = (r.author || '').replace(/^@/, '').trim()
    if (!handle || handle.toLowerCase() === me || isMediaHandle(handle)) continue
    const k = handle.toLowerCase()
    const c = by.get(k)
    if (!c) by.set(k, { handle, net: r.net, photo: r.authorPhoto ?? null, best: r, reels: [r] })
    else {
      c.reels.push(r)
      if (r.views > c.best.views) c.best = r
      if (!c.photo && r.authorPhoto) c.photo = r.authorPhoto
    }
  }
  return [...by.values()]
    .map((c) => ({ ...c, reels: [...c.reels].sort((a, b) => b.views - a.views) }))
    .sort((a, b) => b.best.views - a.best.views)
    .slice(0, 6)
}

/** Les comptes que Kevin suit vraiment, avec les vraies vues de leur reel : l'exemple quand la recherche ne rend rien. */
const EXAMPLE_BEST: Omit<AutoCompetitor, 'reels'>[] = [
  {
    handle: 'ninon.ia_officiel', net: 'instagram', photo: '/maquette-v5/veille/ninon.jpg',
    best: { url: 'exemple-ninon', net: 'instagram', thumb: '/maquette-v5/veille/ninon.jpg', views: 1503738, caption: 'Manifester ne devrait jamais vouloir dire être fiché.', author: 'ninon.ia_officiel' },
  },
  {
    handle: 'billionsofficiel', net: 'instagram', photo: '/maquette-v5/veille/billions.jpg',
    best: { url: 'exemple-billions', net: 'instagram', thumb: '/maquette-v5/veille/billions.jpg', views: 39395, caption: 'LEGO était voué à l’échec. Une seule décision a tout changé.', author: 'billionsofficiel' },
  },
]
export const EXAMPLE_COMPETITORS: AutoCompetitor[] = EXAMPLE_BEST.map((c) => ({ ...c, reels: [c.best] }))

export type CompetitorsState = {
  list: AutoCompetitor[]
  loading: boolean
  example: boolean
  /** Sa niche est trop vague (pas de métier lisible) : on lui demande ce qu'il vend avant de chercher. */
  needNiche?: boolean
  /** Ce qu'il a dit vendre, et la façon de le dire depuis n'importe quel outil. */
  niche?: string
  askNiche?: (n: string) => void
}
const CompCtx = createContext<CompetitorsState>({ list: [], loading: false, example: false })

/** La question qui remplace des concurrents faux : « tu vends quoi, à qui ? ». Sa réponse relance la recherche. */
export function NicheAsk({ onAsk, className = '' }: { onAsk: (n: string) => void; className?: string }) {
  const [v, setV] = useState('')
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (v.trim().length >= 3) onAsk(v.trim()) }} className={`rounded-xl border border-white/10 bg-white/[0.04] p-3 text-left ${className}`}>
      <p className="text-[13px] font-semibold text-white">Pour trouver tes vrais concurrents : tu vends quoi, et à qui ?</p>
      <p className="mt-0.5 text-xs text-neutral-400">Ton compte ne le dit pas assez clairement. Une phrase suffit.</p>
      <div className="mt-2.5 flex gap-2">
        <input value={v} onChange={(e) => setV(e.target.value)} placeholder="ex. coaching business pour freelances" className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-neutral-600 focus:border-empire/60 focus:outline-none" />
        <button type="submit" disabled={v.trim().length < 3} className="shrink-0 rounded-lg bg-empire px-3 py-2 text-sm font-semibold text-black hover:brightness-110 disabled:opacity-50">Trouver</button>
      </div>
    </form>
  )
}

export function CompetitorsProvider({ value, children }: { value: CompetitorsState; children: ReactNode }) {
  return <CompCtx.Provider value={value}>{children}</CompCtx.Provider>
}

/** Ses concurrents trouvés tout seuls : la page les cherche une fois, le scan et les outils les lisent. */
export function useCompetitors() {
  return useContext(CompCtx)
}

/** Les paliers de la règle « republier tout seul mes posts à plus de … » : les mêmes dans la scène et sur le téléphone. */
export const RULE_LADDER = [1000, 10000, 100000] as const

/**
 * Le seuil de la règle, choisi pour que 2 à 4 posts du visiteur le dépassent : c'est ce qui rend la scène crédible
 * (« 3 posts dépassent 10 000 vues », avec les siens). Sans posts, le seuil de l'exemple de Kevin.
 */
/**
 * Les seuils proposés, à l'échelle du compte : un compte LinkedIn à 700 vues voit 100 / 500 / 1 000,
 * un compte Instagram à 90 000 voit 1 000 / 10 000 / 100 000. Toujours au moins un seuil qu'un de ses posts dépasse.
 */
const LADDER_STEPS = [10, 25, 50, 100, 500, 1000, 5000, 10000, 50000, 100000, 1000000]
type Score = (p: ProfilePost) => number
const byViews: Score = (p) => p.views
export function ladderFor(posts: ProfilePost[], score: Score = byViews): number[] {
  if (!posts.length) return [...RULE_LADDER]
  const reached = LADDER_STEPS.filter((v) => posts.some((p) => score(p) >= v))
  if (!reached.length) return LADDER_STEPS.slice(0, 3)
  const top = LADDER_STEPS.indexOf(reached[reached.length - 1])
  const end = Math.min(LADDER_STEPS.length, top + 2)
  return LADDER_STEPS.slice(Math.max(0, end - 3), end)
}

export function thresholdFor(posts: ProfilePost[], score: Score = byViews): number {
  if (posts.length < 2) return 10000
  const ladder = ladderFor(posts, score)
  for (const v of [...ladder].reverse()) {
    if (posts.filter((p) => score(p) >= v).length >= 2) return v
  }
  return ladder[0]
}

/* ------------------------------------------------------------------ */
/* Ce qu'on montre d'un post : ses vues, ou sur LinkedIn ses vraies réactions */
/* ------------------------------------------------------------------ */

/**
 * LinkedIn ne donne pas les vues des posts d'un profil perso. On montre donc ses vraies réactions (likes + commentaires),
 * jamais une vue inventée. `views` reste une estimation interne, qui ne sert qu'aux estimations dites comme telles.
 */
export function usesReactions(prof?: Profile | null): boolean {
  return prof?.net === 'linkedin' && !!prof.posts?.some((p) => p.likes != null)
}
export const reactionsOf = (p: ProfilePost) => (p.likes ?? 0) + (p.comments ?? 0)
/** Le chiffre à montrer pour ce post et son unité. */
export function statOf(p: ProfilePost, prof?: Profile | null): { n: number; unit: string } {
  return usesReactions(prof) ? { n: reactionsOf(p), unit: 'réactions' } : { n: p.views, unit: 'vues' }
}
/** « 41 réactions » ou « 93 516 vues ». */
export const fmtStat = (p: ProfilePost, prof?: Profile | null) => { const s = statOf(p, prof); return `${fmtViews(s.n)} ${s.unit}` }
/** Ce qui classe ses posts : ses vues, ou sur LinkedIn ses réactions. */
export const scoreFor = (prof?: Profile | null): Score => (usesReactions(prof) ? reactionsOf : byViews)
/** L'unité seule : « vues » ou « réactions ». */
export const unitOf = (prof?: Profile | null) => (usesReactions(prof) ? 'réactions' : 'vues')
