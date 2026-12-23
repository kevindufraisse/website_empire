'use client'

import { ownPosts } from './ownPosts'

/**
 * MAQUETTE V5 : l'analyse « waouh » (Loom de Kevin, 16 décembre 2026).
 * Une liste classée : chaque carte = son vrai contenu, ce qu'Empire en fait (montré, pas expliqué),
 * une phrase de bénéfice, un bouton. Les formats reprennent le vrai design des montages de l'app :
 * réaction (visage sur le tiers du haut, accroche en pastilles blanches sur la jonction), sticker question
 * (bandeau sombre sur corps blanc, à 13 % du haut), tier list (visage en haut, tableau S à D en bas),
 * et le visage jamais zoomé : posé en entier, côtés floutés (faceStrip de l'app).
 * Avant l'email : la carte 1 est ouverte, les autres montent leur résultat flouté.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import { ArrowRight, Check, Lock, Repeat2, Search, Smartphone, ThumbsUp } from 'lucide-react'
import { fmtViews, nb, shortCaption, useBridge, useCompetitors, useInsight, useLinkedInViral, useNicheRemakes, type Profile, type ProfilePost, type Reel, type Remake } from './profile'
import type { Visual } from './persona'
import type { ActionKey } from './offers'
import type { FilmAsk } from './film'
import { BridgeScene, CascadeScene, ruleOf, CopyScene, IdeasScene, LinkedInPostScene, NetsScene, RepostScene, WatchScene, WELCOME_NETS, WelcomeScene } from './cardScenes'

const ease = [0.22, 1, 0.36, 1] as const
/** Une idée de contenu : un reel dans son sujet chez un concurrent, et son avis dessus, écrit par Empire. */
export type ContentIdea = { titre: string; forme: 'reagir' | 'post' | 'copier'; reel: Reel }
export type WowBlock = { key: string; visual?: Visual; formats?: Remake[]; ideas?: ContentIdea[] }

/* ------------------------------------------------------------------ */
/* Briques                                                             */
/* ------------------------------------------------------------------ */

function Pic({ src, className = '', pos }: { src?: string | null; className?: string; pos?: string }) {
  const [bad, setBad] = useState(false)
  if (!src || bad) return <span className={`block bg-gradient-to-br from-neutral-700 to-neutral-900 ${className}`} />
  return <img src={src} alt="" draggable={false} onError={() => setBad(true)} style={pos ? { objectPosition: pos } : undefined} className={`object-cover ${className}`} />
}

/** Un pas qui tourne tant que la carte est à l'écran : 0, 1, 2… puis repart. */
function useLoop(n: number, ms: number, on: boolean) {
  const [k, setK] = useState(0)
  useEffect(() => {
    if (!on) return
    const t = setInterval(() => setK((v) => (v + 1) % n), ms)
    return () => clearInterval(t)
  }, [n, ms, on])
  return k
}

/** Son visage comme dans les montages de l'app : posé en entier, jamais zoomé, côtés remplis par la même image floutée.
 * Dans un bandeau (`strip`), sa vidéo serait coupée (l'écran en haut, sa tête en bas) : sa photo passe d'abord. */
function FaceFill({ src, video, strip = false, className = '' }: { src?: string | null; video?: string | null; strip?: boolean; className?: string }) {
  const [bad, setBad] = useState(false)
  const [badPhoto, setBadPhoto] = useState(false)
  if (video && !bad && !(strip && src && !badPhoto)) return <video src={video} poster={src || undefined} autoPlay muted loop playsInline onError={() => setBad(true)} className={`h-full w-full object-cover ${className}`} />
  // Sans photo : un cadre caméra vide, là où il apparaîtra une fois filmé.
  if (!src) return (
    <span className={`relative block h-full w-full overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#2a2d33,#0b0c0e)] ${className}`}>
      {['left-2 top-2 border-l-2 border-t-2', 'right-2 top-2 border-r-2 border-t-2', 'bottom-2 left-2 border-b-2 border-l-2', 'bottom-2 right-2 border-b-2 border-r-2'].map((c) => <span key={c} className={`absolute h-4 w-4 border-white/50 ${c}`} />)}
      <motion.span animate={{ opacity: [0.35, 0.8, 0.35] }} transition={{ duration: 2.2, repeat: Infinity }} className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-neutral-400">Toi, ici</motion.span>
    </span>
  )
  // Sans vidéo : sa photo, qui avance doucement, pour que l'écran vive.
  return (
    <span className={`relative block h-full w-full overflow-hidden bg-neutral-900 ${className}`}>
      <Pic src={src} className="absolute inset-0 h-full w-full scale-125 opacity-70 blur-xl" />
      <motion.span animate={{ scale: [1, 1.14] }} transition={{ duration: 7, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }} className="absolute inset-0 flex items-center justify-center">
        <img src={src} alt="" draggable={false} onError={() => setBadPhoto(true)} className="h-full max-h-full w-auto object-contain" />
      </motion.span>
    </span>
  )
}

/** Un téléphone 9:16 propre, comme un reel. */
function Phone({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative aspect-[9/16] shrink-0 overflow-hidden rounded-[22px] border-[5px] border-[#232327] bg-black shadow-[0_24px_60px_rgba(0,0,0,0.6)] ${className}`}>
      {children}
    </div>
  )
}

function ViewsPill({ n, hot = false }: { n: number; hot?: boolean }) {
  return <span className={`absolute bottom-2 left-2 rounded-full bg-black/75 px-2 py-0.5 text-[12px] font-extrabold backdrop-blur ${hot ? 'text-empire' : 'text-white'}`}>{fmtViews(n)} vues</span>
}

function Who({ handle, photo }: { handle: string; photo?: string | null }) {
  return (
    <span className="absolute left-2 top-2 flex max-w-[85%] items-center gap-1.5 rounded-full bg-black/65 py-0.5 pl-0.5 pr-2 text-[11px] font-semibold text-white backdrop-blur">
      <Pic src={photo} className="h-5 w-5 shrink-0 rounded-full" />
      <span className="truncate">@{handle}</span>
    </span>
  )
}

/** Le contenu de départ : son post ou le reel du concurrent. */
/** La vraie vidéo quand on a son lien (elle joue en boucle, sans le son), sinon la miniature. */
function Clip({ thumb, video }: { thumb?: string | null; video?: string | null }) {
  const [bad, setBad] = useState(false)
  if (video && !bad) return <video src={video} poster={thumb || undefined} autoPlay muted loop playsInline preload="metadata" onError={() => setBad(true)} className="h-full w-full object-cover" />
  return <Pic src={thumb} className="h-full w-full" />
}

function Source({ thumb, video, views, handle, photo, className = 'w-[124px] sm:w-[140px]' }: { thumb?: string | null; video?: string | null; views?: number; handle?: string; photo?: string | null; className?: string }) {
  return (
    <div className={`relative aspect-[9/16] shrink-0 overflow-hidden rounded-2xl bg-neutral-900 shadow-[0_16px_40px_rgba(0,0,0,0.5)] ${className}`}>
      <Clip thumb={thumb} video={video} />
      {handle && <Who handle={handle} photo={photo} />}
      {views ? <ViewsPill n={views} hot /> : null}
    </div>
  )
}

function Magic() {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-neutral-300">
      <ArrowRight className="h-4 w-4" />
    </span>
  )
}

/** Un post LinkedIn montré comme un post LinkedIn, jamais dans un téléphone de reel. Les réactions, pas des vues estimées. */
function LinkedInCard({ post, profile, className = 'w-[250px]' }: { post: ProfilePost; profile: Pick<Profile, 'photo' | 'name' | 'handle'>; className?: string }) {
  return (
    <div className={`shrink-0 overflow-hidden rounded-xl bg-white text-left text-neutral-900 shadow-[0_16px_40px_rgba(0,0,0,0.5)] ${className}`}>
      <div className="flex items-center gap-2 px-3 pt-3">
        <Pic src={profile.photo} className="h-8 w-8 shrink-0 rounded-full" />
        <span className="min-w-0"><b className="block truncate text-[12.5px]">{profile.name || profile.handle}</b><span className="block text-[10.5px] text-neutral-500">LinkedIn</span></span>
      </div>
      {post.caption && <p className="line-clamp-4 px-3 py-2 text-[12px] leading-snug">{post.caption}</p>}
      {!post.textOnly && post.thumb && <Pic src={post.thumb} className="h-28 w-full" />}
      <div className="flex items-center gap-1.5 border-t border-neutral-200 px-3 py-2 text-[11px] text-neutral-600">
        <ThumbsUp className="h-3.5 w-3.5 text-[#0a66c2]" /><b className="text-neutral-900">{fmtViews(post.likes || 0)}</b> réaction{(post.likes || 0) > 1 ? 's' : ''}{post.comments ? ` · ${nb(post.comments, 'commentaire')}` : ''}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Les rendus                                                          */
/* ------------------------------------------------------------------ */

/** Republication : le même post repart, plusieurs fois, tout seul. */
function RepostOut({ post, on, li = false }: { post: ProfilePost; on: boolean; li?: boolean }) {
  const k = useLoop(4, 1100, on)
  const slots = ['Republié tout seul', 'Puis encore, plus tard', 'Et chaque post qui marche']
  return (
    <div className="grid w-[200px] gap-2">
      {slots.map((t, i) => (
        <motion.div key={t} initial={false} animate={{ opacity: k > i ? 1 : 0.25, x: k > i ? 0 : 10, scale: k === i + 1 ? 1.03 : 1 }} transition={{ duration: 0.35, ease }}
          className={`flex items-center gap-2.5 rounded-2xl border p-2 ${k > i ? 'border-empire/50 bg-empire/[0.08]' : 'border-white/10 bg-white/[0.03]'}`}>
          <Pic src={post.thumb} className={`shrink-0 rounded-lg ${li ? 'h-10 w-10' : 'h-14 w-9'}`} />
          <span className="min-w-0">
            <span className="flex items-center gap-1 text-[13px] font-bold text-white"><Repeat2 className="h-3.5 w-3.5 text-empire" /> {i < 2 ? 'Republié' : 'Ta règle'}</span>
            <span className="block text-[12px] leading-tight text-neutral-400">{t}</span>
          </span>
        </motion.div>
      ))}
    </div>
  )
}

/** Son texte coupé en lignes courtes, comme sur un prompteur. */
function prompterLines(text: string, per = 4): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)
  const out: string[] = []
  for (let i = 0; i < words.length; i += per) out.push(words.slice(i, i + per).join(' '))
  return out.slice(0, 12)
}

/** Refaire : un vrai prompteur. La ligne à dire en blanc, la suivante en gris, ça monte au rythme de sa voix ; son visage filme dessous. */
function PrompterOut({ text, photo, video }: { text: string; photo?: string | null; video?: string | null }) {
  const lines = prompterLines(text)
  const k = useLoop(Math.max(lines.length, 1), 1500, true)
  const cur = Math.min(k, lines.length - 1)
  return (
    <Phone className="w-[150px] sm:w-[170px]">
      <div className="absolute inset-x-0 top-0 h-[46%] overflow-hidden bg-black">
        <span className="absolute inset-x-2 top-[38%] h-[1.6em] rounded-md bg-white/[0.07]" />
        <span className="absolute left-1 top-[38%] text-[12px] leading-[1.6em] text-empire">▶</span>
        <motion.div animate={{ y: `calc(38% - ${cur * 1.55}em)` }} transition={{ duration: 0.45, ease }} className="absolute inset-x-0 top-0 px-4 text-center text-[15px] font-extrabold leading-[1.55em]">
          {lines.map((l, i) => (
            <p key={i} className={`m-0 transition-colors duration-300 ${i === cur ? 'text-white' : i === cur + 1 ? 'text-neutral-500' : 'text-neutral-700'}`}>{l}</p>
          ))}
        </motion.div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[54%]"><FaceFill src={photo} video={video} strip /></div>
      <span className="absolute right-2.5 bottom-2.5 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white"><motion.span animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1.2, repeat: Infinity }} className="h-2 w-2 rounded-full bg-[#ff3b30]" />REC</span>
    </Phone>
  )
}

/** Sa phrase en sous-titres, mot à mot, comme sur ses reels montés : blanc, gras, ombré (les sous-titres de l'app se règlent). */
function Subs({ text, on, className = '' }: { text: string; on: boolean; className?: string }) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)
    .reduce<string[]>((acc, w) => { if (/^[?!:;»]+$/.test(w) && acc.length) acc[acc.length - 1] += `\u00a0${w}`; else acc.push(w); return acc }, []).slice(0, 18)
  const k = useLoop(words.length + 5, 340, on)
  if (!words.length) return null
  const cur = Math.min(k, words.length - 1)
  const start = Math.floor(cur / 3) * 3
  return (
    <div className={`pointer-events-none absolute inset-x-2 z-20 flex flex-wrap justify-center gap-x-1 text-center ${className}`}>
      {words.slice(start, start + 3).map((w, i) => (
        <motion.span key={`${start}-${i}`} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: start + i <= cur ? 1 : 0.4, opacity: start + i <= cur ? 1 : 0 }} transition={{ type: 'spring', stiffness: 520, damping: 22 }}
          className="text-[15px] font-black leading-tight text-white [text-shadow:0_2px_0_#000,0_0_10px_rgba(0,0,0,.8)]">{w}</motion.span>
      ))}
    </div>
  )
}

type FormatItem = { n: string; d: string; el: (on: boolean) => ReactNode }

/**
 * Les formats, avec le nom et la phrase de l'app (Studio) pour qu'on comprenne ce que c'est.
 * Un téléphone en grand qui joue le format ; à côté la liste, l'onglet actif se remplit comme une story puis passe au suivant.
 */
function FormatShow({ items, on }: { items: FormatItem[]; on: boolean }) {
  const [cur, setCur] = useState(0)
  const [held, setHeld] = useState(false)
  const MS = 6500
  useEffect(() => {
    if (!on || held || items.length < 2) return
    const t = setTimeout(() => setCur((c) => (c + 1) % items.length), MS)
    return () => clearTimeout(t)
  }, [cur, on, held, items.length])
  if (!items.length) return null
  const it = items[Math.min(cur, items.length - 1)]
  return (
    <div className="grid w-full items-center gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:gap-10">
      <div className="order-2 grid gap-2 md:order-1">
        {items.map((x, i) => {
          const act = i === cur
          return (
            <button key={x.n} type="button" onClick={() => { setCur(i); setHeld(true) }}
              className={`relative overflow-hidden rounded-2xl border px-4 py-3 text-left transition ${act ? 'border-empire/50 bg-empire/[0.07]' : 'border-white/[0.08] bg-white/[0.02] hover:border-white/20'}`}>
              <span className={`block text-[15px] font-extrabold ${act ? 'text-empire' : 'text-white'}`}>{x.n}</span>
              <span className={`mt-0.5 block text-[13px] leading-snug ${act ? 'text-neutral-200' : 'text-neutral-500'}`}>{x.d}</span>
              {act && !held && on && items.length > 1 && (
                <motion.span key={`bar-${cur}`} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: MS / 1000, ease: 'linear' }} style={{ originX: 0 }}
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-empire" />
              )}
            </button>
          )
        })}
      </div>
      <div className="order-1 flex justify-center md:order-2">
        <AnimatePresence mode="wait">
          <motion.div key={it.n} initial={{ opacity: 0, y: 24, rotate: -2, scale: 0.94 }} animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }} exit={{ opacity: 0, y: -18, rotate: 2, scale: 0.96 }} transition={{ duration: 0.45, ease }}>
            {it.el(on)}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

/** Les formats l'un après l'autre sur un seul téléphone, sans liste à côté (Kevin : « le template des formats, c'est pas ouf ») :
 * les noms en petites étiquettes au-dessus, « Ta version, en … » et ce qu'on y fait en dessous. */
function FormatCycle({ items, on }: { items: FormatItem[]; on: boolean }) {
  const [cur, setCur] = useState(0)
  const [held, setHeld] = useState(false)
  const MS = 6500
  useEffect(() => {
    if (!on || held || items.length < 2) return
    const t = setTimeout(() => setCur((c) => (c + 1) % items.length), MS)
    return () => clearTimeout(t)
  }, [cur, on, held, items.length])
  if (!items.length) return null
  const it = items[Math.min(cur, items.length - 1)]
  return (
    <div className="grid justify-items-center gap-3">
      <div className="flex max-w-[330px] flex-wrap justify-center gap-1.5">
        {items.map((x, i) => (
          <button key={x.n} type="button" onClick={() => { setCur(i); setHeld(true) }}
            className={`relative overflow-hidden rounded-lg px-2.5 py-1 text-[12px] font-semibold transition ${i === cur ? 'bg-empire text-black' : 'bg-white/[0.06] text-neutral-400 hover:text-white'}`}>
            {x.n}
            {i === cur && !held && on && items.length > 1 && (
              <motion.span key={`bar-${cur}`} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: MS / 1000, ease: 'linear' }} style={{ originX: 0 }} className="absolute inset-x-0 bottom-0 h-[2px] bg-black/40" />
            )}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={it.n} initial={{ opacity: 0, y: 18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -14, scale: 0.97 }} transition={{ duration: 0.4, ease }} className="grid justify-items-center gap-1.5">
          {it.el(on)}
          <p className="text-[12px] font-medium text-empire">Ta version, en {it.n.toLowerCase()}</p>
          <p className="max-w-[260px] text-center text-[12px] leading-snug text-neutral-500">{it.d}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

const TIER = [['S', '#FF7F7F'], ['A', '#FFBF7F'], ['B', '#FFDF7F'], ['C', '#BFFF7F'], ['D', '#7FBFFF']] as const
const PHONE_W = 'w-[210px] sm:w-[230px]'

/** Classement : son visage en haut, le tableau S à D en bas ; chaque nom arrive en grand puis file dans sa ligne. */
function TierPreview({ title, items, hook, photo, video, on }: { title: string; items: string[]; hook: string; photo?: string | null; video?: string | null; on: boolean }) {
  const list = items.slice(0, 5)
  const k = useLoop(list.length * 2 + 3, 900, on)
  const placed = Math.floor(k / 2)
  const asking = k % 2 === 0 && placed < list.length
  const where = [0, 1, 1, 2, 3]
  return (
    <Phone className={PHONE_W}>
      <div className="absolute inset-x-0 top-0 h-[42%]"><FaceFill src={photo} video={video} strip /></div>
      <Subs text={hook} on={on} className="top-[30%]" />
      <div className="absolute inset-x-0 bottom-0 top-[42%] flex flex-col bg-[#1a1a1d]">
        <p className="line-clamp-2 px-2 py-1.5 text-center text-[11px] font-bold leading-tight text-white/90">{title}</p>
        <div className="grid flex-1 grid-rows-5 border-t-2 border-[#0a0a0a]">
          {TIER.map(([l, c], r) => (
            <div key={l} className="flex items-center gap-1 border-b-2 border-[#0a0a0a] pr-1">
              <span className="flex h-full w-7 shrink-0 items-center justify-center text-[13px] font-black text-black" style={{ background: c }}>{l}</span>
              {list.map((it, i) => where[i] === r && i < placed && (
                <motion.span key={it} layoutId={`tier-${it}`} transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                  className="max-w-[72px] truncate rounded-[4px] bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-black">{it}</motion.span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <AnimatePresence>
        {asking && (
          <motion.div key={`ask-${placed}`} initial={{ opacity: 0, scale: 0.5, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.06 } }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            className="absolute inset-x-0 top-[47%] z-10 grid justify-items-center gap-1">
            <span className="rounded-full bg-[#fcd34d] px-2.5 py-0.5 text-[9.5px] font-black text-black">QUEL TIER ?</span>
            <motion.span layoutId={`tier-${list[placed]}`} className="flex min-h-[54px] w-[92px] items-center justify-center rounded-xl bg-white px-1.5 text-center text-[11px] font-extrabold leading-tight text-black shadow-[0_0_0_3px_#fcd34d,0_14px_30px_rgba(0,0,0,.5)]">{list[placed]}</motion.span>
          </motion.div>
        )}
      </AnimatePresence>
    </Phone>
  )
}

/** Devine : des cases floues sur son visage, elles se dévoilent une par une pendant qu'il parle (avec un flash). */
function GuessPreview({ title, items, hook, photo, video, on }: { title: string; items: string[]; hook: string; photo?: string | null; video?: string | null; on: boolean }) {
  const tiles = items.slice(0, 6)
  const k = useLoop(tiles.length + 3, 1250, on)
  const bg = ['from-[#7b5cff] to-[#4f2bd9]', 'from-[#ff8a4c] to-[#e2502b]', 'from-[#2dd4bf] to-[#0e9488]', 'from-[#f472b6] to-[#be185d]', 'from-[#facc15] to-[#ca8a04]', 'from-[#60a5fa] to-[#2563eb]']
  return (
    <Phone className={PHONE_W}>
      <FaceFill src={photo} video={video} />
      <p className="absolute inset-x-3 top-[5%] text-center text-[12px] font-black leading-tight text-white [text-shadow:0_2px_6px_#000]">{title}</p>
      <div className="absolute inset-x-[9%] top-[14%] grid grid-cols-3 gap-1.5">
        {tiles.map((t, i) => {
          const shown = k > i
          return (
            <motion.span key={t + i} animate={{ scale: k === i + 1 ? [1, 1.18, 1] : 1 }} transition={{ duration: 0.45 }}
              className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br p-1 text-center ring-1 ring-white/40 ${bg[i % bg.length]}`}>
              <motion.span initial={false} animate={{ filter: shown ? 'blur(0px)' : 'blur(7px)', opacity: shown ? 1 : 0.7 }} transition={{ duration: 0.35 }} className="text-[10px] font-extrabold leading-tight text-white">{t}</motion.span>
              {k === i + 1 && <motion.span initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} className="absolute inset-0 bg-white" />}
            </motion.span>
          )
        })}
      </div>
      <Subs text={hook} on={on} className="bottom-[16%]" />
    </Phone>
  )
}

/** Questions : le sticker de l'app à l'identique (74 % de large, à 13 % du haut, bandeau sombre « Posez-moi une question » collé au corps blanc). */
function QaPreview({ question, hook, photo, video, on }: { question: string; hook: string; photo?: string | null; video?: string | null; on: boolean }) {
  return (
    <Phone className={PHONE_W}>
      <FaceFill src={photo} video={video} />
      <motion.div initial={{ scale: 0.3, opacity: 0, rotate: -6 }} animate={on ? { scale: 1, opacity: 1, rotate: 0 } : {}} transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.25 }}
        className="absolute left-[13%] right-[13%] top-[13%] z-10 overflow-hidden rounded-[10px] shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
        <div className="bg-[#262626] px-2 py-1.5 text-center text-[9.5px] font-bold text-white">Posez-moi une question</div>
        <p className="bg-white px-2.5 py-2.5 text-center text-[12px] font-bold leading-tight text-black">{question}</p>
      </motion.div>
      <Subs text={hook} on={on} className="bottom-[16%]" />
    </Phone>
  )
}

/** Citation : une phrase de son propre post en grand, lui derrière (format « Citation » de l'app, Kevin le 17 décembre 2026 : il manquait). */
function QuotePreview({ quote, photo, video, on }: { quote: string; photo?: string | null; video?: string | null; on: boolean }) {
  return (
    <Phone className={PHONE_W}>
      <FaceFill src={photo} video={video} />
      <div className="absolute inset-0 bg-black/45" />
      <motion.div initial={{ y: 16, opacity: 0 }} animate={on ? { y: 0, opacity: 1 } : {}} transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.25 }}
        className="absolute inset-x-[10%] top-[30%] z-10 text-center">
        <span className="block font-serif text-[34px] leading-none text-empire">“</span>
        <p className="mt-1 font-serif text-[14px] font-semibold italic leading-snug text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.7)]">{quote}</p>
      </motion.div>
    </Phone>
  )
}

/** La première phrase de son post, entre 20 et 110 caractères ; sinon rien (pas de citation inventée). */
function firstSentence(caption: string): string {
  const one = caption.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…])\s/)[0]?.trim() || ''
  return one.length >= 20 && one.length <= 110 ? one : ''
}

/** Réagir à une vidéo : lui sur le tiers du haut, la vraie vidéo du reel en dessous, l'accroche en pastilles blanches sur la jonction. */
function ReactionPreview({ hook, reel, photo, video, on }: { hook: string; reel: Reel; photo?: string | null; video?: string | null; on: boolean }) {
  const lines = hook.match(/.{1,26}(\s|$)/g)?.map((l) => l.trim()).filter(Boolean).slice(0, 3) || [hook]
  return (
    <Phone className={PHONE_W}>
      <div className="absolute inset-x-0 top-0 h-1/3"><FaceFill src={photo} video={video} strip /></div>
      <div className="absolute inset-x-0 bottom-0 top-1/3"><Clip thumb={reel.thumb} video={reel.video} /></div>
      <div className="absolute inset-x-0 top-1/3 z-10 flex -translate-y-1/3 flex-col items-center gap-0.5">
        {lines.map((l, i) => (
          <motion.span key={l} initial={{ opacity: 0, y: 8, scale: 0.8 }} animate={on ? { opacity: 1, y: 0, scale: 1 } : {}} transition={{ delay: 0.2 + i * 0.18, type: 'spring', stiffness: 400, damping: 22 }}
            className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold leading-tight text-black">{l}</motion.span>
        ))}
      </div>
    </Phone>
  )
}

/** Pour ou contre : chaque idée arrive au centre puis glisse dans sa colonne, pendant qu'il parle. */
function ProsConsPreview({ title, items, hook, photo, video, on }: { title: string; items: string[]; hook: string; photo?: string | null; video?: string | null; on: boolean }) {
  const list = items.slice(0, 4)
  const k = useLoop(list.length * 2 + 3, 850, on)
  const placed = Math.floor(k / 2)
  const asking = k % 2 === 0 && placed < list.length
  return (
    <Phone className={PHONE_W}>
      <FaceFill src={photo} video={video} />
      <p className="absolute inset-x-2 top-[5%] text-center text-[12px] font-black leading-tight text-white [text-shadow:0_2px_6px_#000]">{title}</p>
      <div className="absolute inset-x-[6%] top-[16%] grid grid-cols-2 gap-1.5">
        {[0, 1].map((side) => (
          <div key={side} className="grid min-h-[96px] content-start gap-1 rounded-lg bg-black/55 p-1 backdrop-blur-sm">
            <span className={`rounded px-1 py-0.5 text-center text-[10px] font-black text-black ${side ? 'bg-[#F87171]' : 'bg-[#34D399]'}`}>{side ? 'CONTRE' : 'POUR'}</span>
            {list.map((t, i) => i % 2 === side && i < placed && (
              <motion.span key={t} layoutId={`pc-${t}`} transition={{ type: 'spring', stiffness: 380, damping: 26 }} className="rounded bg-white/90 px-1 py-0.5 text-[9.5px] font-bold leading-tight text-black">{t}</motion.span>
            ))}
          </div>
        ))}
      </div>
      <AnimatePresence>
        {asking && (
          <motion.div key={`pc-ask-${placed}`} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.06 } }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            className="absolute inset-x-0 top-[52%] z-10 flex justify-center">
            <motion.span layoutId={`pc-${list[placed]}`} className="max-w-[120px] rounded-xl bg-white px-2.5 py-2 text-center text-[11.5px] font-extrabold leading-tight text-black shadow-[0_14px_30px_rgba(0,0,0,.5)]">{list[placed]}</motion.span>
          </motion.div>
        )}
      </AnimatePresence>
      <Subs text={hook} on={on} className="bottom-[10%]" />
    </Phone>
  )
}

const NETS: { n: string; c: string; v: boolean }[] = [
  { n: 'Instagram', c: 'linear-gradient(45deg,#f58529,#dd2a7b,#8134af)', v: true },
  { n: 'TikTok', c: '#000', v: true },
  { n: 'YouTube Shorts', c: '#ff0033', v: true },
  { n: 'LinkedIn', c: '#0a66c2', v: false },
  { n: 'Facebook', c: '#1877f2', v: false },
  { n: 'Threads', c: '#111', v: false },
  { n: 'X', c: '#000', v: false },
]

/** Multidiffusion : la même vidéo arrive sur chaque réseau, à son format. */
function NetsOut({ post, profile, on }: { post: ProfilePost; profile: Profile; on: boolean }) {
  const k = useLoop(NETS.length + 3, 700, on)
  const text = shortCaption(post.caption, 70)
  return (
    <div className="flex max-w-[460px] flex-wrap items-start justify-center gap-2">
      {NETS.map((x, i) => (
        <motion.div key={x.n} initial={false} animate={{ opacity: k > i ? 1 : 0.15, y: k > i ? 0 : 8, scale: k > i ? 1 : 0.94 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="grid justify-items-center gap-1">
          {x.v ? (
            <div className="relative aspect-[9/16] w-[76px] overflow-hidden rounded-xl bg-black">
              <Pic src={post.thumb} className="h-full w-full" />
              <span className="absolute left-1 top-1 rounded px-1 text-[8px] font-black text-white" style={{ background: x.c }}>{x.n}</span>
              <span className="absolute bottom-1 right-1 rounded-full bg-empire px-1 text-[8px] font-black text-black">Publié</span>
            </div>
          ) : (
            <div className={`w-[118px] overflow-hidden rounded-xl text-left ${x.n === 'Threads' || x.n === 'X' ? 'border border-white/10 bg-[#101010] text-white' : 'bg-white text-neutral-900'}`}>
              <div className="flex items-center gap-1.5 px-1.5 pt-1.5">
                <Pic src={profile.photo} className="h-4 w-4 shrink-0 rounded-full" />
                <span className="truncate text-[8.5px] font-bold">{profile.name || profile.handle}</span>
              </div>
              <div className="px-1.5 py-1"><p className="line-clamp-3 text-[8px] leading-snug">{text}</p></div>
              {x.n !== 'Threads' && x.n !== 'X' && <Pic src={post.thumb} className="h-10 w-full" pos="50% 20%" />}
              <span className="block px-1.5 py-0.5 text-[7.5px] font-bold" style={{ color: x.n === 'LinkedIn' ? '#0a66c2' : x.n === 'Facebook' ? '#1877f2' : '#999' }}>{x.n}</span>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  )
}

/**
 * Un post LinkedIn sur 7 réseaux, comme l'app le fait vraiment : le texte part tel quel sur LinkedIn, Threads, X et Facebook ;
 * Instagram, TikTok et Shorts exigent une vidéo (MEDIA_REQUIRED), donc il devient d'abord un reel avec « Texte sur un reel »
 * (un reel viral en fond, son message par-dessus, sans caméra).
 */
function LinkedInNetsOut({ post, profile, bg, on }: { post: ProfilePost; profile: Pick<Profile, 'photo' | 'name' | 'handle'>; bg?: { thumb?: string | null; video?: string | null } | null; on: boolean }) {
  const k = useLoop(10, 750, on)
  const text = (post.caption || '').replace(/\s+/g, ' ').trim()
  const hook = text.length > 80 ? `${text.slice(0, text.lastIndexOf(' ', 78) > 30 ? text.lastIndexOf(' ', 78) : 78)}…` : text
  const asText = NETS.filter((x) => !x.v)
  const asReel = NETS.filter((x) => x.v)
  return (
    <div className="grid max-w-[480px] gap-3">
      <div>
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-500">Tel quel</p>
        <div className="flex flex-wrap gap-2">
          {asText.map((x, i) => (
            <motion.div key={x.n} initial={false} animate={{ opacity: k > i ? 1 : 0.15, y: k > i ? 0 : 8 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              className={`w-[108px] overflow-hidden rounded-xl text-left ${x.n === 'Threads' || x.n === 'X' ? 'border border-white/10 bg-[#101010] text-white' : 'bg-white text-neutral-900'}`}>
              <div className="flex items-center gap-1.5 px-1.5 pt-1.5"><Pic src={profile.photo} className="h-4 w-4 shrink-0 rounded-full" /><span className="truncate text-[8.5px] font-bold">{profile.name || profile.handle}</span></div>
              <div className="px-1.5 py-1"><p className="line-clamp-3 text-[8px] leading-snug">{text}</p></div>
              <span className="block px-1.5 pb-1 text-[7.5px] font-bold" style={{ color: x.n === 'LinkedIn' ? '#0a66c2' : x.n === 'Facebook' ? '#1877f2' : '#999' }}>{x.n}</span>
            </motion.div>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-500">En reel, sans caméra</p>
        <div className="flex items-start gap-2">
          {asReel.map((x, i) => (
            <motion.div key={x.n} initial={false} animate={{ opacity: k > asText.length + i ? 1 : 0.15, y: k > asText.length + i ? 0 : 8, scale: k > asText.length + i ? 1 : 0.94 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              className="relative aspect-[9/16] w-[84px] overflow-hidden rounded-xl bg-neutral-900">
              {bg ? <Clip thumb={bg.thumb} video={bg.video} /> : null}
              <span className="absolute inset-x-1 top-[30%] rounded bg-white px-1 py-0.5 text-center text-[7.5px] font-bold leading-tight text-black">{hook}</span>
              <span className="absolute left-1 top-1 rounded px-1 text-[8px] font-black text-white" style={{ background: x.c }}>{x.n}</span>
              <span className="absolute bottom-1 right-1 rounded-full bg-empire px-1 text-[8px] font-black text-black">Publié</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Nouveaux abonnés : ton message part tout seul à chacun. */
function WelcomeOut({ profile, on }: { profile: Profile; on: boolean }) {
  const k = useLoop(5, 1100, on)
  return (
    <div className="w-[250px] rounded-[22px] border border-white/10 bg-black p-3">
      <div className="mb-3 flex items-center gap-2 text-[12px] text-neutral-400">
        <span className="flex">{[0, 1, 2, 3].map((i) => <span key={i} style={{ marginLeft: i ? -8 : 0 }} className="h-6 w-6 rounded-full border-2 border-black bg-gradient-to-br from-neutral-600 to-neutral-800" />)}</span>
        Tes nouveaux abonnés
      </div>
      {['Salut, merci pour l’abonnement !', 'Je t’envoie mon guide ?'].map((t, i) => (
        <motion.p key={t} initial={false} animate={{ opacity: k > i ? 1 : 0, y: k > i ? 0 : 8 }} transition={{ duration: 0.3 }}
          className="mb-1.5 ml-auto w-fit max-w-[88%] rounded-[18px] rounded-br-[4px] bg-empire px-3 py-2 text-[13px] font-semibold leading-snug text-black">{t}</motion.p>
      ))}
      <motion.p initial={false} animate={{ opacity: k > 2 ? 1 : 0 }} className="text-right text-[11px] text-neutral-500"><Check className="mr-1 inline h-3 w-3 text-empire" />Envoyé tout seul, signé {profile.firstName || profile.handle}</motion.p>
      <p className="mt-2 text-[11px] text-neutral-600">Exemple de message : tu écris le tien.</p>
    </div>
  )
}

/**
 * Contenus en cascade : son contenu qui a marché change de forme.
 * Sa vidéo devient un post LinkedIn illustré (son image, ses mots), ou, s'il est sur LinkedIn,
 * son post devient une vidéo à sa tête, sous-titrée. Le texte montré est sa vraie légende :
 * Empire écrit le post final à partir de la vidéo.
 */
function CascadeOut({ post, profile, toLinkedin, video, on }: { post: ProfilePost; profile: Pick<Profile, 'photo' | 'name' | 'handle'>; toLinkedin: boolean; video?: string | null; on: boolean }) {
  const text = (post.caption || '').replace(/\s+/g, ' ').trim()
  // Ce qui tient dans 4 lignes de la carte : le texte s'écrit en entier, sans être coupé au milieu.
  const words = text.split(' ').filter(Boolean).reduce<string[]>((acc, w) => (acc.join(' ').length + w.length < 150 ? [...acc, w] : acc), [])
  const k = useLoop(words.length + 10, 110, on && toLinkedin)
  if (!toLinkedin) return (
    <div className="grid justify-items-center gap-2">
      <Phone className="w-[150px] sm:w-[170px]">
        <FaceFill src={profile.photo} video={video} />
        <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">Ton post, en vidéo</span>
        <Subs text={text} on={on} className="bottom-[16%]" />
      </Phone>
      <p className="max-w-[200px] text-center text-[11px] text-neutral-500">Ta tête, tes mots, sous-titrés.</p>
    </div>
  )
  const shown = Math.min(k, words.length)
  return (
    <div className="grid justify-items-center gap-2">
      <div className="w-[250px] overflow-hidden rounded-xl bg-white text-left text-neutral-900 shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-2 px-3 pt-3">
          <Pic src={profile.photo} className="h-8 w-8 shrink-0 rounded-full" />
          <span className="min-w-0"><b className="block truncate text-[12.5px]">{profile.name || profile.handle}</b><span className="block text-[10.5px] text-neutral-500">LinkedIn</span></span>
        </div>
        <p className="h-[82px] px-3 py-2 text-[12px] leading-snug">
          {words.slice(0, shown).join(' ')}{shown >= words.length && words.join(' ').length < text.length ? '…' : ''}
          {shown < words.length && <motion.span animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.8, repeat: Infinity }} className="ml-0.5 inline-block h-3 w-[2px] translate-y-0.5 bg-neutral-900" />}
        </p>
        <Pic src={post.thumb} className="h-28 w-full" pos="50% 25%" />
        <motion.div initial={false} animate={{ opacity: shown >= words.length ? 1 : 0.3 }} className="flex items-center gap-1.5 border-t border-neutral-200 px-3 py-2 text-[11px] font-semibold text-[#0a66c2]">
          <Check className="h-3.5 w-3.5" /> Prêt à publier
        </motion.div>
      </div>
      <p className="max-w-[230px] text-center text-[11px] text-neutral-500">Ici ta légende : Empire écrit le post à partir de ce que tu dis.</p>
    </div>
  )
}

/** Les vrais avis clients (Senja et études de cas du site), mot pour mot, un par carte quand il parle de la même chose. */
const SENJA = 'https://cdn.senja.io/public'
const CASES = 'https://www.empire-internet.com/case-studies'
type ProofT = { name: string; role: string; photo: string; text: string; /** Étude de cas du site, écrite à la 3e personne : sans guillemets. */ story?: boolean }
export const PROOFS: Record<string, ProofT> = {
  // Une personne différente par carte (Kevin : « relou qu'il y ait 3 fois le même témoignage »). Avis Senja mot pour mot,
  // dont les créateurs du mur « Top créateurs » du pricing ; leur ligne d'abonnés est celle de Senja.
  calendrier: { name: 'Hugues Trijasse', role: '+1M TikTok, +650K Instagram', photo: `${SENJA}/media/ac449d33-563f-46a5-ad93-f594591285b9_afed5967-6cfe-4df5-90da-3302366bc087_1681892578804.jpeg`, text: 'Ce gars est un crack monumental. À la frontière parfaite entre marketing, growth et dev. Il sait tout faire.' },
  excuses: { name: 'Gaidig D.', role: 'Avocate', photo: `${CASES}/gaidig-d.jpg`, text: 'Ton système a fait sauter toutes mes excuses : plus besoin d’être designer ni monteur.' },
  linkedin: { name: 'Caroline Blivet', role: 'Créatrice de contenu', photo: `${CASES}/caroline-blivet.jpg`, text: 'Je suis passée à 159K d’impression ce week-end avec le post sur Canva/Melanie Perkins.' },
  idees: { name: 'Sophie Guibaud', role: 'Board-Level Growth Advisor', photo: `${SENJA}/media/0cda52ed-877f-4140-87b4-071fc072168b_1745464531125.jpeg?width=80&height=80&format=webp`, text: 'Il me permet de partager mes idées et concepts de façon rapide, claire et systématique.' },
  oser: { name: 'Ruben Taieb', role: 'Influenceur LinkedIn, 80K abonnés', photo: `${SENJA}/media/6dca586a-09d4-48cf-ae4d-2b97cf8e4537_fb3a5812-a2f7-453d-8eaa-2aaed056fb0c_1683618423927.jpeg`, text: 'C’est le plus grand Growth que je connaisse.' },
  vues: { name: 'Evelyne Guitard', role: 'Formatrice', photo: `${CASES}/evelyne-guitard.jpg`, text: 'En seulement 21 jours, j’ai franchi le cap des 100\u00a0000 vues et des 1\u00a0050 abonnés.' },
  strategie: { name: 'Olivier Sarezinski', role: 'Gérant associé', photo: `${CASES}/olivier-sarezinski.jpg`, text: 'Avant de travailler avec Empire, mon activité sur les réseaux sociaux était irrégulière, amatrice et sans stratégie. Empire m’a permis de structurer ma stratégie.' },
  partout: { name: 'A. C. Bourgau', role: '', photo: `${CASES}/ac-bourgau.jpg`, text: 'J’ai une présence en ligne sharp, régulière et authentique, sans y passer mes semaines.' },
  video: { name: 'Emmanuelle J.', role: 'Jazz Communication', photo: `${CASES}/emmanuelle-jazz.jpg`, text: 'En tournant une seule vidéo, j’ai obtenu une pluie de contenus quasi prêts.' },
  avis: { name: 'Aldric Morin', role: '', photo: `${SENJA}/media/27f6c3d7-96c9-42b6-b50e-8a1053f1ba04_3a37e660-cbbb-46ce-821e-c5f9564d8764_640768dda6dfb43f983eb391_1631615797021.jpeg`, text: 'Mindset switch : je prends enfin mon personal branding au sérieux. La multicréation avec un temps réduit, c’est exactement ce qu’il me fallait.' },
  clients: { name: 'Marguerite Demoures', role: 'Experte CRM B2B', photo: `${CASES}/marguerite-demoures.png`, text: 'J’ai fait x2 sur mon pipe en 1 mois.' },
}
/** Sous le bouton d'une carte : l'avis d'un client sur la même chose. */
export function Proof({ k }: { k?: string }) {
  const p = k ? PROOFS[k] : null
  const [bad, setBad] = useState(false)
  if (!p) return null
  return (
    <figure className="mt-4 flex max-w-md items-start gap-2.5">
      {bad ? <span className="h-8 w-8 shrink-0 rounded-full bg-white/10" /> : <img src={p.photo} alt="" loading="lazy" onError={() => setBad(true)} className="h-8 w-8 shrink-0 rounded-full object-cover" />}
      <span className="min-w-0 text-[13px] leading-snug">
        <blockquote className="text-neutral-300">{p.story ? p.text : <>«&nbsp;{p.text}&nbsp;»</>}</blockquote>
        <figcaption className="mt-1 text-[12px] text-neutral-500">{p.name}{p.role ? `, ${p.role}` : ''}</figcaption>
      </span>
    </figure>
  )
}

/** Perte estimée (Kevin, 17 décembre 2026) : ses vues sur un seul réseau, et ce qu'il manque ailleurs.
 * Chiffres de Kevin : « un post qui a fait 10 000 vues peut en faire 40 000 sur Instagram, 20 000 sur TikTok » ;
 * « sur un post à 10 000 vues, à peu près 1 000 clics ». Les autres réseaux n'ont pas de chiffre : pas comptés.
 * Jamais sur LinkedIn (pas de vues lues). */
const OTHER_NET_RATIO: Record<string, number> = { instagram: 4, tiktok: 2 }
const CLICKS_PER_VIEW = 0.1
const roundViews = (n: number) => (n >= 100000 ? Math.round(n / 1000) * 1000 : Math.round(n / 100) * 100)
const NET_NAME: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', threads: 'Threads', twitter: 'X' }
/** Les réseaux chiffrés où il n'est pas, et les vues qu'il y manque. */
function lostOf(views: number, net?: string | null) {
  const from = net || 'instagram'
  const nets = Object.keys(OTHER_NET_RATIO).filter((n) => n !== from)
  return { nets, lost: roundViews(nets.reduce((sum, n) => sum + views * OTHER_NET_RATIO[n], 0)) }
}
const andList = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} et ${xs[xs.length - 1]}` : xs[0] || '')
/** La phrase de calcul sous le chiffre : retirée (Kevin, 17 décembre 2026), gardée derrière ce drapeau. */
const SHOW_HOW = false
function EstimateBox({ label, value, body, how }: { label: string; value: string; body: string; how: string }) {
  return (
    <div className="mt-4 max-w-md rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <p className="text-[12px] font-medium text-neutral-500">{label}</p>
      <p className="mt-0.5 text-[1.35rem] font-semibold leading-tight text-white">{value}</p>
      <p className="mt-1 text-[13px] leading-snug text-neutral-400">{body}</p>
      {SHOW_HOW && how ? <p className="mt-1.5 text-[11.5px] text-neutral-500">{how}</p> : null}
    </div>
  )
}
/** Carte 7 réseaux : les vues qu'il laisse sur les réseaux où il ne publie pas. */
function Estimate({ posts, views, net }: { posts: number; views: number; net?: string | null }) {
  const { nets, lost } = lostOf(views, net)
  if (!posts || !nets.length || lost < 1000) return null
  const names = nets.map((n) => NET_NAME[n])
  const ex = nets.map((n) => `${fmtViews(10000 * OTHER_NET_RATIO[n])} sur ${NET_NAME[n]}`)
  const rest = Object.keys(NET_NAME).filter((n) => n !== (net || 'instagram') && !nets.includes(n)).map((n) => NET_NAME[n])
  return (
    <EstimateBox label="Perte estimée" value={`≈ ${nb(lost, 'vue')} manquées`}
      body={`${posts > 1 ? `Tes ${posts} derniers posts (${nb(views, 'vue')}) ne sont` : `Ton dernier post (${nb(views, 'vue')}) n’est`} que sur ${NET_NAME[net || 'instagram'] || 'ton réseau'}. Rien que sur ${andList(names)}, ${posts > 1 ? 'ils pouvaient' : 'il pouvait'} en faire ${fmtViews(lost)} de plus. Avec Empire, chaque post part partout, sans rien refaire.`}
      how={`Estimation, pas une promesse : un post à ${fmtViews(10000)} vues peut en faire ${andList(ex)}. Sans compter ${andList([...rest, 'LinkedIn'])}.`} />
  )
}
/** Carte cascade : les clics sur son lien que ses contenus déclinés auraient pu donner. */
function ClicksEstimate({ posts, views }: { posts: number; views: number }) {
  const clicks = roundViews(views * CLICKS_PER_VIEW)
  if (!posts || clicks < 100) return null
  return (
    <EstimateBox label="Perte estimée" value={`≈ ${fmtViews(clicks)} clics sur ton lien`}
      body={`${posts > 1 ? `Tes ${posts} derniers posts ont` : 'Ton dernier post a'} fait ${nb(views, 'vue')}. ${posts > 1 ? 'Déclinés' : 'Décliné'} avec ton lien (post LinkedIn, newsletter), ${posts > 1 ? 'ils pouvaient' : 'il pouvait'} t’amener ces clics, et des clients.`}
      how={`Estimation, pas une promesse : un contenu à ${fmtViews(10000)} vues fait à peu près ${fmtViews(10000 * CLICKS_PER_VIEW)} clics.`} />
  )
}

/**
 * Réagir en mode auto (Kevin, 17 décembre 2026, branche feat/end-subscribe) : montré en option sur la carte des concurrents,
 * il filme quand il veut. Ses mots : « une vidéo de moi en train de regarder un écran, une vidéo « Écoute ça », et des
 * petites vidéos de fin « dis-moi en commentaire » ».
 */
function AutoOption() {
  return (
    <div className="mt-4 max-w-md rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <p className="text-[12px] font-medium text-[#DAFC68]">Avec Vues en abonnés : la réaction automatique</p>
      <p className="mt-1 text-[13.5px] leading-snug text-neutral-300">Tu filmes une seule fois trois prises : toi qui regardes l’écran, une intro («&nbsp;écoute ça&nbsp;») et une fin («&nbsp;dis-moi en commentaire&nbsp;»). Ensuite, Empire monte tes réactions à ces vidéos sans que tu te refilmes.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Les cartes                                                          */
/* ------------------------------------------------------------------ */

type Btn = { label: string; action: ActionKey; film?: FilmAsk }
type Card = { key: string; tag: string; title: ReactNode; sub?: string; src?: ReactNode; stage: (on: boolean) => ReactNode; btn: Btn; more?: Btn[]; wide?: boolean; est?: ReactNode; proof?: string; folded?: boolean }

/** Suivre un concurrent : gardé dans le navigateur, ajouté à sa Veille quand son compte Empire est créé. */
const FOLLOW_KEY = 'empire_follow'
function FollowBtn({ handle }: { handle: string }) {
  const [on, setOn] = useState(false)
  useEffect(() => { try { setOn((JSON.parse(localStorage.getItem(FOLLOW_KEY) || '[]') as string[]).includes(handle)) } catch {} }, [handle])
  const toggle = () => {
    try {
      const list = new Set(JSON.parse(localStorage.getItem(FOLLOW_KEY) || '[]') as string[])
      if (list.has(handle)) list.delete(handle); else list.add(handle)
      localStorage.setItem(FOLLOW_KEY, JSON.stringify([...list].slice(0, 20)))
      setOn(list.has(handle))
    } catch { setOn(!on) }
  }
  return <button type="button" onClick={toggle} className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold transition ${on ? 'bg-white/10 text-white' : 'border border-white/20 text-neutral-300 hover:border-empire/60'}`}>{on ? '✓ Suivi' : '+ Suivre'}</button>
}

const TAG = { idees: 'Idées en vues', vues: 'Vues en abonnés', clients: 'Abonnés en clients' }

/** La carte formats refaite (Kevin, 17 décembre 2026) ; l'ancienne liste à gauche reste derrière ce drapeau. */
const NEW_FORMATS = true
const FormatsOf = (p: { items: FormatItem[]; on: boolean }) => (NEW_FORMATS ? <FormatCycle {...p} /> : <FormatShow {...p} />)

/** Le format où transvaser le reel le plus vu de sa niche : classement d'abord, puis devine, questions, pour ou contre. */
/** Ce qu'Empire ajoute à l'écran, par format. */
const NICHE_SCREEN: Record<string, string> = { classement: 'le classement', devine: 'les cases à deviner', questions: 'la question', pourcontre: 'les colonnes pour et contre' }
const NICHE_FMT: { key: Remake['format']; n: string }[] = [{ key: 'classement', n: 'classement' }, { key: 'devine', n: 'devine' }, { key: 'questions', n: 'question' }, { key: 'pourcontre', n: 'pour ou contre' }]
function pickNicheFormat(list: Remake[]) {
  for (const f of NICHE_FMT) {
    const r = list.find((x) => x.format === f.key && x.title && (f.key === 'questions' || x.items.length >= 3))
    if (r) return { ...r, name: f.n }
  }
  return null
}
function NicheFormatPreview({ f, photo, video, on }: { f: Remake; photo?: string | null; video?: string | null; on: boolean }) {
  if (f.format === 'classement') return <TierPreview title={f.title} items={f.items} hook={f.hook} photo={photo} video={video} on={on} />
  if (f.format === 'devine') return <GuessPreview title={f.title} items={f.items} hook={f.hook} photo={photo} video={video} on={on} />
  if (f.format === 'questions') return <QaPreview question={f.title} hook={f.hook} photo={photo} video={video} on={on} />
  return <ProsConsPreview title={f.title} items={f.items} hook={f.hook} photo={photo} video={video} on={on} />
}

/** Ses posts lus et leurs vues : la base de la perte estimée (site et app). */
function reachOf(profile: Profile) {
  const list = profile.posts.filter((p) => p.views > 0)
  return { posts: list.length, views: list.reduce((n, p) => n + p.views, 0) }
}

/** Ce que les cartes montrent, choisi une seule fois : les cartes du site et le résumé envoyé à l'app partent de là. */
function pickWow(profile: Profile, blocks: WowBlock[], compList: ReturnType<typeof useCompetitors>['list']) {
  const posts = [...profile.posts].filter((p) => p.views > 0).sort((a, b) => b.views - a.views)
  const top = profile.net === 'linkedin'
    ? [...profile.posts].sort((a,b) => ((b.likes ?? 0)+(b.comments ?? 0))-((a.likes ?? 0)+(a.comments ?? 0)))[0]
    : posts.find(p => !p.viewsEstimated) || posts[0]
  const video = profile.posts.find((p) => p.video)?.video || null
  const vis = <K extends Visual['kind']>(k: K) => blocks.map((b) => b.visual).find((v): v is Extract<Visual, { kind: K }> => v?.kind === k)
  const remake = vis('remake')
  const remakes = blocks.find((b) => b.key === 'formats')?.formats || []
  const remakeText = remake ? (remake.about || shortCaption(remake.reel.caption, 160) || `Le reel de @${remake.reel.author}`) : ''
  const seen = new Set<string>([remake?.reel.url || ''])
  const ideas = compList.filter((c) => c.best?.thumb && !seen.has(c.best.url)).slice(0, 6)
  // Les idées de contenu : sans le reel déjà copié plus haut, sauf s'il ne reste qu'une idée.
  const all = blocks.find((b) => b.key === 'remake')?.ideas || []
  const rest = all.filter((i) => i.reel.url !== remake?.reel.url)
  const contentIdeas = (rest.length >= 2 ? rest : all).slice(0, 4)
  return { top, video, remake, remakes, remakeText, ideas, contentIdeas }
}

/** Le résumé de l'analyse pour son compte Empire : l'Accueil de l'app remontre les mêmes cartes. Liens rendus absolus. */
export function useWowSnapshot(profile: Profile, blocks: WowBlock[]) {
  const comp = useCompetitors()
  const { value: ins, postId: sourceId } = useInsight()
  const liViral = useLinkedInViral(ins?.competitorQueries, profile.net === 'linkedin')
  const bridge = useBridge(ins?.ponts)
  const nicheReel = pickWow(profile, blocks, comp.list).remake?.reel
  const nicheFmt = pickNicheFormat(useNicheRemakes(nicheReel?.url, (comp.niche || ins?.niche || '').trim()))
  return () => {
    const { top, remake, remakes, remakeText, ideas, contentIdeas } = pickWow(profile, blocks, comp.list)
    // L’angle existe souvent avant que la recherche du Reel soit terminée.
    const topic = !profile.example ? bridge?.pont || ins?.ponts?.[0] : null
    const abs = (u?: string | null) => { if (!u) return null; try { return new URL(u, window.location.origin).href } catch { return null } }
    let follow: string[] = []
    try { follow = JSON.parse(localStorage.getItem(FOLLOW_KEY) || '[]') } catch {}
    return {
      net: profile.net, firstName: profile.firstName, photo: abs(profile.photo), followers: profile.followers,
      name: profile.name,
      // Le diagnostic se fait dans l’app après la création du compte. Aucun exemple dans le bilan.
      evidence: !profile.example && profile.fetchedAt ? {
        observedAt: profile.fetchedAt,
        activity: profile.activity,
        posts: profile.observations,
        niche: ins?.niche?.slice(0, 100),
      } : undefined,
      top: top ? { thumb: abs(top.thumb), views: top.views, video: abs(top.video), caption: top.caption || '', estimated: top.viewsEstimated, publishedAt: top.publishedAt, likes: top.likes ?? null, comments: top.comments ?? null, textOnly: !!top.textOnly } : null,
      copy: remake ? { url: remake.reel.url, thumb: abs(remake.reel.thumb), views: remake.reel.views, video: abs(remake.reel.video), author: remake.reel.author, authorPhoto: abs(remake.reel.authorPhoto), text: remakeText } : null,
      formats: (top && sourceId === top.id ? remakes : []).map((f) => ({ format: f.format, title: f.title, items: f.items.slice(0, 6), hook: f.hook || '' })),
      lipost: liViral[0] ? { url: liViral[0].url, text: liViral[0].text, likes: liViral[0].likes, comments: liViral[0].comments, author: liViral[0].author, authorPhoto: abs(liViral[0].authorPhoto), authorHeadline: liViral[0].authorHeadline, image: abs(liViral[0].image) } : null,
      highlights: ownPosts(profile).map(p=>({...p, thumb: abs(p.thumb)})),
      topic: topic ? { idee: topic.idee, mecanisme: topic.mecanisme, sujet: topic.sujet, titre: topic.titre } : null,
      bridge: bridge ? { ...bridge.pont, others: bridge.others, reel: { url: bridge.reel.url, thumb: abs(bridge.reel.thumb), video: abs(bridge.reel.video), views: bridge.reel.views, author: bridge.reel.author || '' } } : null,
      nichefmt: nicheReel && nicheFmt && nicheReel.views >= 10000 ? { format: nicheFmt.format, title: nicheFmt.title, items: nicheFmt.items.slice(0, 6), hook: nicheFmt.hook || '', reel: { url: nicheReel.url, thumb: abs(nicheReel.thumb), video: abs(nicheReel.video), views: nicheReel.views, author: nicheReel.author || '', authorPhoto: abs(nicheReel.authorPhoto) } } : null,
      reach: profile.net === 'linkedin' ? null : reachOf(profile),
      watch: ideas.length >= 2 ? ideas.map((c) => ({ handle: c.handle, photo: abs(c.photo), thumb: abs(c.best.thumb), views: c.best.views, video: abs(c.best.video), url: c.best.url, caption: (c.best.caption || '').slice(0, 300) })) : [],
      ideas: contentIdeas.length >= 2 ? contentIdeas.map((i) => ({ titre: i.titre, forme: i.forme, reel: { thumb: abs(i.reel.thumb), video: abs(i.reel.video), views: i.reel.views, author: i.reel.author || '', url: i.reel.url } })) : [],
      follow,
    }
  }
}

/** La recherche du Lab avec sa niche déjà écrite, et de vrais posts de son analyse. */
function SubjectScene({ niche, posts }: { niche: string; posts: { thumb?: string | null; views: number }[] }) {
  return (
    <div className="w-[300px] max-w-full">
      <p className="flex min-h-11 items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[14px]">
        <Search className="h-4 w-4 shrink-0 text-empire" />
        <span className={niche ? 'text-white' : 'text-neutral-500'}>{niche || 'Ton sujet'}</span>
      </p>
      {posts.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {posts.slice(0, 3).map((p, i) => (
            <span key={i} className="relative block aspect-[9/14] overflow-hidden rounded-lg bg-neutral-900">
              <Clip thumb={p.thumb} />
              {p.views ? <span className="absolute bottom-1 left-1 whitespace-nowrap rounded-full bg-black/75 px-1.5 py-px text-[10px] font-semibold text-white">{fmtViews(p.views)} vues</span> : null}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

/** L'image d'origine et sa photo. Le résultat n'est pas montré : il n'existe pas encore. */
function FaceScene({ image, photo, label = 'L’image' }: { image?: string | null; photo?: string | null; label?: string }) {
  return (
    <div className="flex items-end justify-center gap-4">
      {image && (
        <div className="grid justify-items-center gap-2">
          <img src={image} alt="" className="h-[190px] w-[150px] rounded-xl object-cover" />
          <p className="text-[12px] font-medium text-neutral-400">{label}</p>
        </div>
      )}
      <div className="grid justify-items-center gap-2">
        {photo && <img src={photo} alt="" className={`rounded-full object-cover ${image ? 'h-[104px] w-[104px]' : 'h-[150px] w-[150px]'}`} />}
        <p className="text-[12px] font-medium text-empire">Ton visage</p>
      </div>
    </div>
  )
}

/** Le commentaire, puis le message privé. Le mot est un exemple : il choisit le sien. */
function KeywordScene() {
  return (
    <div className="w-[280px] max-w-full rounded-2xl border border-white/10 bg-black p-4">
      <p className="w-fit rounded-2xl rounded-bl-md bg-white/10 px-3 py-2 text-[14px] text-white">GUIDE</p>
      <p className="mt-1 text-[12px] text-neutral-400">En commentaire de ton reel</p>
      <p className="ml-auto mt-4 w-fit max-w-[88%] rounded-2xl rounded-br-md bg-empire px-3 py-2 text-[14px] font-medium leading-snug text-black">Voici mon guide, avec le lien.</p>
      <p className="mt-1 text-right text-[12px] text-neutral-400">En message privé</p>
      <p className="mt-3 text-[12px] text-neutral-500">Exemple. Tu choisis ton mot et ton message.</p>
    </div>
  )
}

export function useWowCards(profile: Profile, blocks: WowBlock[]): Card[] {
  const comp = useCompetitors()
  const ins = useInsight().value
  const liViral = useLinkedInViral(ins?.competitorQueries, profile.net === 'linkedin')
  const bridge = useBridge(ins?.ponts)
  const nicheFmt = pickNicheFormat(useNicheRemakes(pickWow(profile, blocks, comp.list).remake?.reel.url, (comp.niche || ins?.niche || '').trim()))
  const { top, video, remake, remakes, remakeText, ideas, contentIdeas } = pickWow(profile, blocks, comp.list)
  const photo = profile.photo
  const li = profile.net === 'linkedin'
  const out: Card[] = []
  const reach = reachOf(profile)

  if (top) out.push({
    key: 'repost', proof: 'calendrier', tag: TAG.vues,
    title: li
      ? <>Ton post à <b className="text-empire">{nb(top.likes || 0, 'réaction')}</b> repart tout seul.</>
      : <>Ton post à <b className="text-empire">{nb(top.views, 'vue')}</b> repart tout seul.</>,
    sub: `Ta règle, fixée une fois : «\u00a0republier mes posts à ${ruleOf(top, li)}\u00a0». Celui-ci la dépasse, alors quelques mois plus tard Empire le republie tout seul.`,
    // Design de la molette (Kevin, 17 décembre 2026) ; l'ancien rendu reste dans RepostOut.
    stage: (on) => <RepostScene post={top} profile={profile} net={profile.net} on={on} />,
    btn: { label: 'Le republier', action: 'repost' },
  })

  if (remake) {
    const r = remake.reel
    const text = remakeText
    const film: FilmAsk = { kind: 'copy', title: `Copie le reel de @${r.author}`, intro: 'Son texte, à lire face caméra :', transcriptOf: r.url, script: [text], handle: profile.handle }
    out.push({
      key: 'copy', proof: 'excuses', tag: TAG.idees,
      // Kevin (17 décembre 2026) : « ce n'est pas refait, c'est copier le script et le montage à 100 % ».
      title: <>Copie le script et le montage du reel à <b className="text-empire">{nb(r.views, 'vue')}</b> de @{r.author}.</>,
      sub: 'Empire récupère son texte mot pour mot et te l’affiche en prompteur. Tu le lis face caméra, Empire refait exactement son montage.',
      stage: (on) => <CopyScene reel={{ thumb: r.thumb, video: r.video, views: r.views, author: r.author || '', authorPhoto: r.authorPhoto }} text={text} photo={photo} video={video} on={on} />,
      btn: { label: 'Copier ce reel', action: 'copy' },
      more: [{ label: 'Me filmer maintenant', action: 'copy', film }, { label: 'Le cloner sans me filmer', action: 'clone' }],
    })
  }

  // Deux recos du Launchpad de l'app (Kevin, 22 décembre 2026), avec les mêmes mots : chercher un sujet, mettre sa tête sur une image.
  const niche = (ins?.niche || '').trim()
  out.push({
    key: 'subject', proof: 'strategie', tag: TAG.idees,
    title: <>Trouve ton <b className="text-empire">prochain sujet</b>.</>,
    sub: niche ? `Cherche «\u00a0${niche}\u00a0» parmi 40 millions de vidéos virales sur TikTok, Instagram et YouTube.` : 'Cherche parmi 40 millions de vidéos virales sur TikTok, Instagram et YouTube.',
    stage: () => <SubjectScene niche={niche} posts={ideas.map((c) => c.best)} />,
    btn: { label: 'Chercher mon sujet', action: 'search' },
  }, {
    key: 'face', proof: 'excuses', tag: TAG.idees,
    title: <>Mets <b className="text-empire">ta tête</b> dans un carrousel.</>,
    sub: 'Colle le lien d’un carrousel Instagram qui te plaît. Empire le refait avec ton visage et ton texte.',
    stage: () => <FaceScene image={li ? liViral[0]?.image : null} photo={photo} />,
    btn: { label: 'Choisir un carrousel', action: 'face' },
  })

  // Des idées concrètes, tout de suite (Kevin, 17 décembre 2026 : « reprendre un post d'un concurrent et donner son avis »).
  // Chaque titre est écrit par Empire à partir d'un vrai reel de sa niche ; rien tant qu'il n'y en a pas deux.
  if (contentIdeas.length >= 2) out.push({
    key: 'ideas', proof: 'avis', tag: TAG.idees,
    title: <><b className="text-empire">{contentIdeas.length} idées de contenu</b> pour toi, tirées de ce qui marche dans ta niche.</>,
    sub: 'Pour chaque reel qui a marché chez un concurrent, Empire t’écrit ton angle : ton avis dessus, en vidéo ou en post LinkedIn. Tu choisis une idée, Empire écrit le post ou monte ta vidéo.',
    stage: (on) => <IdeasScene items={contentIdeas.map((i) => ({ titre: i.titre, forme: i.forme, reel: { thumb: i.reel.thumb, video: i.reel.video, views: i.reel.views, author: i.reel.author, url: i.reel.url } }))} on={on} />,
    btn: { label: 'Choisir mon idée', action: 'copy' },
  })

  // Un compte LinkedIn : le post LinkedIn qui marche le plus dans sa niche, à reprendre avec ses mots (Kevin, 17 décembre 2026).
  const lp = liViral[0]
  if (li && lp) out.push({
    key: 'lipost', proof: 'linkedin', tag: TAG.idees,
    title: <>Ce post LinkedIn a fait <b className="text-empire">{nb(lp.likes + lp.comments, 'réaction')}</b> dans ta niche.</>,
    sub: 'Empire écrit ta version du même post, avec tes mots. Tu relis et tu publies.',
    stage: (on) => <LinkedInPostScene post={lp} profile={profile} on={on} />,
    btn: { label: 'Le reprendre', action: 'watch' },
  })

  // Idée légère (Kevin, 17 décembre 2026) : son idée racontée avec un sujet que tout le monde connaît,
  // posée sur le reel le plus vu de ce sujet, comme le post illustré de l'app. Rien sans un vrai reel trouvé.
  if (bridge) {
    const { pont, reel, others } = bridge
    out.push({
      key: 'bridge', proof: 'idees', tag: TAG.idees,
      title: <>Ton idée, racontée avec <b className="text-empire">{pont.sujet}</b>.</>,
      sub: `Empire copie le montage du reel le plus vu sur ${pont.sujet}${reel.author ? ` (@${reel.author})` : ''} et met ton titre dessus. Ton idée passe par un sujet que tout le monde connaît, sans te filmer.`,
      stage: (on) => <BridgeScene bridge={{ ...pont, others, reel: { thumb: reel.thumb, video: reel.video, views: reel.views, author: reel.author } }} on={on} />,
      btn: { label: 'Copier ce montage', action: 'copy' },
    })
  }

  // Le reel le plus vu de sa niche, transvasé dans un format d'Empire (Kevin, 17 décembre 2026).
  // Titres et éléments écrits par Empire pour ce reel ; rien tant qu'ils ne sont pas là.
  // Seulement un reel qui a vraiment marché (10 000 vues et plus) : le titre donne son vrai chiffre, jamais « le plus vu ».
  if (remake && nicheFmt && remake.reel.views >= 10000) {
    const r = remake.reel
    out.push({
      key: 'nichefmt', proof: 'oser', tag: TAG.idees,
      title: <>Le reel à {nb(r.views, 'vue')} {r.author ? <>de @{r.author}</> : 'de ta niche'}, <b className="text-empire">refait en {nicheFmt.name}.</b></>,
      sub: `Même sujet, autre format : tu te filmes en donnant ton avis, Empire ajoute ${NICHE_SCREEN[nicheFmt.format] || 'le format'} à l’écran.`,
      // Avant et après, nommés : son reel, puis ta version (Kevin : « j'arrive pas trop à me projeter »).
      src: (
        <div className="hidden justify-items-center gap-2 sm:grid">
          <Source thumb={r.thumb} video={r.video} views={r.views} handle={r.author} photo={r.authorPhoto} className="w-[124px]" />
          <p className="text-[12px] font-medium text-neutral-400">Son reel</p>
        </div>
      ),
      stage: (on) => (
        <div className="grid justify-items-center gap-2">
          <NicheFormatPreview f={nicheFmt} photo={photo} video={video} on={on} />
          <p className="text-[12px] font-medium text-empire">Ta version, en {nicheFmt.name}</p>
        </div>
      ),
      btn: { label: `Le refaire en ${nicheFmt.name}`, action: 'format' },
    })
  }

  if (top && (remakes.length || remake)) {
    const by = (f: string) => remakes.find((x) => x.format === f)
    const tl = by('classement'), dv = by('devine'), qa = by('questions'), pc = by('pourcontre')
    const quote = firstSentence(top.caption || '')
    out.push({
      key: 'formats', proof: 'vues', tag: TAG.idees, wide: !NEW_FORMATS,
      title: <>Ton post à <b className="text-empire">{li ? `${nb(top.likes || 0, 'réaction')}` : `${nb(top.views, 'vue')}`}</b>, raconté autrement.</>,
      sub: 'Même sujet, plusieurs formats qui font des vues : classement, devine, question, citation… Tu choisis le tien, tu te filmes, Empire fait le montage.',
      // Avant et après, nommés, comme le reel de la niche : son post, puis ses versions une par une.
      src: NEW_FORMATS && top.thumb ? (
        <div className="hidden justify-items-center gap-2 sm:grid">
          <Source thumb={top.thumb} video={top.video} views={li ? undefined : top.views} className="w-[124px]" />
          <p className="text-[12px] font-medium text-neutral-400">Ton post</p>
        </div>
      ) : undefined,
      stage: (on) => (
        <FormatsOf on={on} items={[
            tl && { n: 'Classement', d: 'Tu ranges des noms du meilleur au pire, en expliquant pourquoi.', el: (o: boolean) => <TierPreview title={tl.title} items={tl.items} hook={tl.hook} photo={photo} video={video} on={o} /> },
            dv && { n: 'Devine', d: 'Des cases floues se dévoilent une par une pendant que tu parles.', el: (o: boolean) => <GuessPreview title={dv.title} items={dv.items} hook={dv.hook} photo={photo} video={video} on={o} /> },
            qa && { n: 'Questions', d: 'Tu réponds à une question que ton client se pose vraiment.', el: (o: boolean) => <QaPreview question={qa.title} hook={qa.hook} photo={photo} video={video} on={o} /> },
            remake && { n: 'Réagir à une vidéo', d: 'Choisis une vidéo, filme ton avis et choisis ton montage.', el: (o: boolean) => <ReactionPreview hook={remake.about || shortCaption(remake.reel.caption, 70) || 'Ma réaction'} reel={remake.reel} photo={photo} video={video} on={o} /> },
            quote && { n: 'Citation', d: 'Une phrase forte de ton post en grand, ton avis en dessous.', el: (o: boolean) => <QuotePreview quote={quote} photo={photo} video={video} on={o} /> },
            pc && { n: 'Pour ou contre', d: 'Tu tries des idées en deux ou trois colonnes : oui, non, ça dépend.', el: (o: boolean) => <ProsConsPreview title={pc.title} items={pc.items} hook={pc.hook} photo={photo} video={video} on={o} /> },
          ].filter(Boolean) as FormatItem[]} />
      ),
      btn: { label: 'Choisir mon format', action: 'format' },
    })
  }

  // Ce que ses concurrents ont posté de plus vu : à reprendre, chacun avec ce qu'il peut en faire.
  if (ideas.length >= 2) {
    const what = ['En post LinkedIn', 'En tier list', 'Refait avec ta tête', 'En faux Q&A', 'En pour ou contre', 'En réaction']
    out.push({
      key: 'watch', proof: 'strategie', tag: TAG.idees,
      title: <>Ce qui a marché chez <b className="text-empire">tes concurrents</b>, prêt à reprendre.</>,
      sub: 'Chaque matin, Empire te montre les posts qui ont le plus marché chez les comptes que tu suis. Tu choisis celui que tu refais.',
      est: SHOW_AUTO_REACTION ? <AutoOption /> : undefined,
      stage: (on) => <WatchScene items={ideas.map((c) => ({ handle: c.handle, photo: c.photo, thumb: c.best.thumb, video: c.best.video, views: c.best.views, caption: c.best.caption, url: c.best.url }))} on={on} />,
      btn: { label: 'En recevoir chaque matin', action: 'watch' },
    })
  }

  if (top) out.push({
    key: 'nets', proof: 'partout', tag: TAG.vues,
    title: li
      ? <>Ton post LinkedIn, <b className="text-empire">sur 7 réseaux : tel quel sur 4, en reel sur 3.</b></>
      : <>Ton post à {nb(top.views, 'vue')}, <b className="text-empire">publié sur 7 réseaux d’un coup.</b></>,
    sub: 'Tu publies une fois, Empire l’envoie aussi sur les 6 autres réseaux.',
    est: li ? undefined : <Estimate posts={reach.posts} views={reach.views} net={profile.net} />,
    stage: (on) => <NetsScene post={top} profile={profile} net={profile.net} on={on} />,
    btn: { label: 'Publier partout', action: 'nets' },
  })

  // Contenus en cascade : seulement avec une vraie légende, celle qu'on montre.
  if (top && (top.caption || '').trim().length >= 20) {
    const toLi = !li
    out.push({
      key: 'cascade', proof: 'video', tag: TAG.vues,
      title: toLi
        ? <>Ta vidéo à <b className="text-empire">{nb(top.views, 'vue')}</b> devient un post LinkedIn.</>
        : <>Ton post à <b className="text-empire">{nb(top.likes || 0, 'réaction')}</b> devient une vidéo.</>,
      sub: toLi ? 'Empire écrit le post à partir de ce que tu dis dans ta vidéo.' : 'Ton texte devient une vidéo avec ta tête, sous-titrée.',
      est: toLi ? <ClicksEstimate posts={reach.posts} views={reach.views} /> : undefined,
      stage: (on) => <CascadeScene post={top} profile={profile} toLinkedin={toLi} video={video} on={on} />,
      btn: { label: toLi ? 'En faire un post LinkedIn' : 'En faire une vidéo', action: 'cascade' },
    })
  }

  // YouTube n'a pas de messages privés : pas de carte de bienvenue.
  if (WELCOME_NETS.includes((profile.net || 'instagram') as never)) out.push({
    key: 'welcome', proof: 'clients', tag: TAG.clients,
    title: <>Chaque nouvel abonné <b className="text-empire">reçoit ton message.</b></>,
    sub: 'Tu écris ton message une fois. L’appli Empire l’envoie à chaque nouvel abonné, depuis ton ordinateur.',
    stage: (on) => <WelcomeScene profile={profile} net={profile.net} on={on} />,
    btn: { label: 'Activer', action: 'welcome' },
  })
  // Son clone, le commentaire vers message privé, puis une ligne par fonction restante, derrière « Voir les autres ».
  // Mêmes mots que le Launchpad de l'app (empire-tracking, src/lib/launchpad.mjs), où chaque carte mène après le paiement.
  const cr = remake?.reel
  out.push({
    key: 'clone', proof: 'excuses', tag: TAG.idees,
    title: cr ? <>Rejoue ce reel avec <b className="text-empire">ton clone</b></> : <>Fais une vidéo avec <b className="text-empire">ton clone</b></>,
    sub: cr ? `Il a fait ${nb(cr.views, 'vue')} chez @${cr.author}. Ton clone le rejoue avec ton visage et ta voix. Tu ne te filmes pas.` : 'Colle le lien d’un reel. Ton clone le rejoue avec ton visage et ta voix.',
    stage: () => <FaceScene image={cr?.thumb} photo={photo} label="Le reel" />,
    btn: { label: cr ? 'Le faire avec mon clone' : 'Choisir un reel', action: 'clone' },
  })
  if (profile.net === 'instagram') out.push({
    key: 'keyword', proof: 'clients', tag: TAG.clients,
    title: <>Envoie <b className="text-empire">ton guide</b> à ceux qui commentent</>,
    sub: 'Quelqu’un commente ton mot. Il reçoit ton lien en message privé.',
    stage: () => <KeywordScene />,
    btn: { label: 'Choisir mon mot', action: 'keyword' },
  })
  const more = (key: string, tag: string, title: string, sub: string, label: string, action: ActionKey) => out.push({ key, tag, title, sub, stage: () => null, btn: { label, action }, folded: true })
  if (profile.net === 'instagram' && (profile.followers || 0) >= 1000) more('trial', TAG.vues, 'Montre tes reels à ceux qui ne te suivent pas', 'Empire les publie en reel d’essai. Instagram ne les montre pas à tes abonnés.', 'Régler mes reels d’essai', 'trial')
  more('sales', TAG.clients, 'Publie un post de vente chaque semaine', 'Tu l’écris une fois, avec ton lien. Empire le publie chaque semaine.', 'Créer mon post de vente', 'sales')
  if ((top?.caption || '').trim().length >= 20) more('mail', TAG.clients, 'Fais de ton meilleur post une newsletter', 'Empire l’écrit à partir de ton post. Tu relis avant l’envoi.', 'Écrire ma newsletter', 'mail')
  more('shoot', TAG.vues, 'Fais des photos de toi sans photographe', 'Écris ton post. Au moment de publier, Empire crée son image avec ton visage.', 'Créer ma photo', 'shoot')
  return out
}

/** Un seul bouton par carte : les autres actions (me filmer, cloner, suivre) se font dans l'app, après le clic. Gardé derrière ces drapeaux. */
const SHOW_MORE = false
const SHOW_FOLLOW = false
const BLUR_ALL = true
// Le mode auto de Réagir, en option sur la carte des concurrents. false : la carte sans l'option.
const SHOW_AUTO_REACTION = true

function CardView({ c, i, locked, onGo, onFilm }: { c: Card; i: number; locked: boolean; onGo: (b: Btn) => void; onFilm?: (a: FilmAsk) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { amount: 0.35 })
  // Avant l'email, toute l'analyse est floutée (Kevin, 17 décembre 2026 : « il faut tout blur »). false : seule la 1re carte reste nette.
  const hide = locked && (BLUR_ALL || i > 0)
  const blurAll = hide && BLUR_ALL
  return (
    <motion.div initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.55, ease, delay: Math.min(i, 3) * 0.08 }}
      >
    <article ref={ref}
      className={`relative overflow-hidden rounded-2xl border bg-[#0f1114] p-5 sm:p-7 ${i === 0 ? 'border-empire/30' : 'border-white/[0.08]'}`}>
      <div aria-hidden={blurAll} className={`grid items-center gap-6 ${c.wide ? '' : 'md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]'} ${blurAll ? 'pointer-events-none select-none blur-[7px] saturate-50' : ''}`}>
        <div className="min-w-0">
          {i === 0 && <p className="mb-2 text-[13px] font-medium text-empire">À faire en premier</p>}
          <h3 className="text-balance text-[1.4rem] font-semibold leading-[1.15] tracking-[-0.02em] text-white sm:text-[1.7rem] [&_b]:font-semibold [&_b]:text-white">{c.title}</h3>
          {c.sub && <p className="mt-3 max-w-md text-[16px] leading-relaxed text-neutral-400">{c.sub}</p>}
          {c.est}
          <div className={`mt-5 flex flex-wrap items-center gap-2 ${hide ? 'pointer-events-none opacity-30' : ''}`}>
            <button type="button" onClick={() => onGo(c.btn)} className="inline-flex items-center gap-2 rounded-xl bg-empire px-5 py-3 font-semibold text-black transition hover:brightness-110">{c.btn.label} <ArrowRight className="h-4 w-4" /></button>
            {SHOW_MORE && c.more?.map((m) => (
              <button key={m.label} type="button" onClick={() => (m.film && onFilm ? onFilm(m.film) : onGo(m))}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 px-4 py-3.5 text-[14px] font-bold text-white transition hover:border-empire/60">
                {m.film && <Smartphone className="h-4 w-4 text-empire" />}{m.label}
              </button>
            ))}
          </div>
          <Proof k={c.proof} />
        </div>
        <div className="flex min-w-0 items-center justify-center gap-3 sm:gap-4">
          {c.src}
          {/* Avant l'email : son contenu reste net, seul ce qu'Empire en fait est flouté. */}
          <div className="relative min-w-0">
            <div className={`flex items-center justify-center transition duration-700 ${hide && !blurAll ? 'pointer-events-none select-none blur-xl saturate-50' : ''}`} aria-hidden={hide}>
              {c.stage(seen && !hide)}
            </div>
            {hide && !blurAll && (
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-empire/50 bg-black/80 px-3 py-2 text-[13px] font-bold text-empire"><Lock className="h-3.5 w-3.5" /> Débloque avec ton email</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
    </motion.div>
  )
}

/** La liste classée, du plus fort au moins fort. */
export function WowList({ cards, locked, onGo, onFilm }: { cards: Card[]; locked: boolean; onGo: (label: string, action: ActionKey) => void; onFilm?: (a: FilmAsk) => void }) {
  const [open, setOpen] = useState(false)
  const rest = cards.filter((c) => c.folded)
  return (
    <div className="mt-6 grid gap-4">
      {cards.filter((c) => !c.folded).map((c, i) => <CardView key={c.key} c={c} i={i} locked={locked} onFilm={onFilm} onGo={(b) => onGo(b.label, b.action)} />)}
      {/* Avant l'email tout est flouté : les cartes en plus attendent, au lieu d'un bouton qui ne mène à rien. */}
      {!locked && rest.length > 0 && (
        <div data-more-recos>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4 text-[14px] font-medium text-white hover:border-empire/60">{open ? 'Voir moins' : `Voir les ${rest.length} autres`}</button>
          {open && (
            <ul className="mt-4 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#0f1114]">
              {rest.map((c) => (
                <li key={c.key} data-more-reco={c.key} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0">
                    <span className="block text-[17px] font-semibold leading-snug text-white">{c.title}</span>
                    <span className="mt-1 block max-w-xl text-[15px] leading-relaxed text-neutral-400">{c.sub}</span>
                  </span>
                  <button type="button" onClick={() => onGo(c.btn.label, c.btn.action)} className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-xl border border-white/15 px-4 text-left text-sm font-semibold text-white hover:border-empire/60 sm:self-center">{c.btn.label} <ArrowRight className="h-4 w-4 shrink-0" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
