'use client'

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
import { ArrowRight, Check, Lock, Repeat2, Smartphone } from 'lucide-react'
import { fmtViews, shortCaption, useCompetitors, type Profile, type ProfilePost, type Reel, type Remake } from './profile'
import type { Visual } from './persona'
import type { ActionKey } from './offers'
import type { FilmAsk } from './film'

const ease = [0.22, 1, 0.36, 1] as const
export type WowBlock = { key: string; visual?: Visual; formats?: Remake[] }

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

/** Son visage comme dans les montages de l'app : posé en entier, jamais zoomé, côtés remplis par la même image floutée. */
function FaceFill({ src, video, className = '' }: { src?: string | null; video?: string | null; className?: string }) {
  const [bad, setBad] = useState(false)
  if (video && !bad) return <video src={video} poster={src || undefined} autoPlay muted loop playsInline onError={() => setBad(true)} className={`h-full w-full object-cover ${className}`} />
  return (
    <span className={`relative block h-full w-full overflow-hidden bg-neutral-900 ${className}`}>
      <Pic src={src} className="absolute inset-0 h-full w-full scale-125 opacity-70 blur-xl" />
      <span className="absolute inset-0 flex items-center justify-center">
        <Pic src={src} className="h-full max-h-full w-auto object-contain" />
      </span>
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
    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-empire text-black shadow-[0_0_34px_rgba(218,252,104,0.55)]">
      <motion.span className="absolute inset-0 rounded-full border-2 border-empire" animate={{ scale: [1, 1.7], opacity: [0.7, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }} />
      <ArrowRight className="h-4 w-4" strokeWidth={3} />
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Les rendus                                                          */
/* ------------------------------------------------------------------ */

/** Republication : le même post repart, plusieurs fois, tout seul. */
function RepostOut({ post, on }: { post: ProfilePost; on: boolean }) {
  const k = useLoop(4, 1100, on)
  const slots = ['Republié tout seul', 'Puis encore, plus tard', 'Et chaque post qui marche']
  return (
    <div className="grid w-[200px] gap-2">
      {slots.map((t, i) => (
        <motion.div key={t} initial={false} animate={{ opacity: k > i ? 1 : 0.25, x: k > i ? 0 : 10, scale: k === i + 1 ? 1.03 : 1 }} transition={{ duration: 0.35, ease }}
          className={`flex items-center gap-2.5 rounded-2xl border p-2 ${k > i ? 'border-empire/50 bg-empire/[0.08]' : 'border-white/10 bg-white/[0.03]'}`}>
          <Pic src={post.thumb} className="h-14 w-9 shrink-0 rounded-lg" />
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
      <div className="absolute inset-x-0 bottom-0 h-[54%]"><FaceFill src={photo} video={video} /></div>
      <span className="absolute right-2.5 bottom-2.5 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white"><motion.span animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1.2, repeat: Infinity }} className="h-2 w-2 rounded-full bg-[#ff3b30]" />REC</span>
    </Phone>
  )
}

/** Les formats : un seul aperçu en grand qui joue, les autres à côté, ça tourne tout seul. Fini le slider. */
function FormatShow({ items, on }: { items: { n: string; el: ReactNode }[]; on: boolean }) {
  const [pick, setPick] = useState<number | null>(null)
  const auto = useLoop(Math.max(items.length, 1), 3200, on && pick === null)
  const cur = pick ?? auto
  if (!items.length) return null
  return (
    <div className="grid justify-items-center gap-4">
      <div className="relative flex h-[330px] w-full items-center justify-center sm:h-[360px]">
        {items.map((x, i) => {
          const d = ((i - cur) % items.length + items.length) % items.length
          const off = d === 0 ? 0 : d === 1 ? 1 : d === items.length - 1 ? -1 : null
          if (off === null) return null
          return (
            <motion.div key={x.n} initial={false} animate={{ x: off * 150, scale: off === 0 ? 1 : 0.78, opacity: off === 0 ? 1 : 0.35, zIndex: off === 0 ? 2 : 1 }} transition={{ duration: 0.5, ease }}
              className="absolute cursor-pointer" onClick={() => setPick(i)}>
              {x.el}
            </motion.div>
          )
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {items.map((x, i) => (
          <button key={x.n} type="button" onClick={() => setPick(i)} className={`rounded-full px-3 py-1.5 text-[13px] font-bold transition ${i === cur ? 'bg-empire text-black' : 'border border-white/15 text-neutral-300 hover:border-empire/60'}`}>{x.n}</button>
        ))}
      </div>
    </div>
  )
}

const TIER = [['S', '#FF7F7F'], ['A', '#FFBF7F'], ['B', '#FFDF7F'], ['C', '#BFFF7F'], ['D', '#7FBFFF']] as const

/** Tier list : visage en haut, tableau S à D en bas, les éléments tombent un à un, la carte « Quel tier ? ». */
function TierPreview({ title, items, photo, video, on }: { title: string; items: string[]; photo?: string | null; video?: string | null; on: boolean }) {
  const k = useLoop(items.length + 2, 1000, on)
  const where = [0, 0, 1, 2, 3, 1, 4]
  return (
    <Phone className="w-[180px]">
      <div className="absolute inset-x-0 top-0 h-[40.6%]"><FaceFill src={photo} video={video} /></div>
      <div className="absolute inset-x-0 bottom-0 top-[40.6%] flex flex-col bg-[#1a1a1d]">
        <p className="line-clamp-2 px-2 py-1 text-center text-[10px] font-bold leading-tight text-white/90">{title}</p>
        <div className="grid flex-1 grid-rows-5 border-t-2 border-[#0a0a0a]">
          {TIER.map(([l, c], r) => (
            <div key={l} className="flex items-center gap-1 border-b-2 border-[#0a0a0a] pr-1">
              <span className="flex h-full w-6 shrink-0 items-center justify-center text-[12px] font-black text-black" style={{ background: c }}>{l}</span>
              {items.map((it, i) => where[i % where.length] === r && (
                <motion.span key={it} initial={false} animate={{ opacity: k > i ? 1 : 0, scale: k > i ? 1 : 0.4 }} transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                  className="max-w-[64px] truncate rounded-[4px] bg-white px-1 py-0.5 text-[8.5px] font-bold text-black">{it}</motion.span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <AnimatePresence>
        {k < items.length && (
          <motion.div key={k} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6, y: 20 }} transition={{ duration: 0.25 }}
            className="absolute right-[8%] top-[46%] grid justify-items-center gap-1">
            <span className="rounded-full bg-[#fcd34d] px-2 py-0.5 text-[8.5px] font-black text-black">QUEL TIER ?</span>
            <span className="flex h-12 w-16 items-center justify-center rounded-xl bg-white px-1 text-center text-[9px] font-extrabold leading-tight text-black shadow-[0_0_0_3px_#fcd34d]">{items[k]}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </Phone>
  )
}

/** Devine : la grille floutée sur ton visage, une case se révèle. */
function GuessPreview({ title, items, photo, video, on }: { title: string; items: string[]; photo?: string | null; video?: string | null; on: boolean }) {
  const k = useLoop(items.length + 1, 1300, on)
  const tiles = items.slice(0, 6)
  const bg = ['from-[#7b5cff] to-[#4f2bd9]', 'from-[#ff8a4c] to-[#e2502b]', 'from-[#2dd4bf] to-[#0e9488]', 'from-[#f472b6] to-[#be185d]', 'from-[#facc15] to-[#ca8a04]', 'from-[#60a5fa] to-[#2563eb]']
  return (
    <Phone className="w-[180px]">
      <FaceFill src={photo} video={video} />
      <div className="absolute inset-x-[9%] top-[12%] grid grid-cols-3 gap-1.5">
        {tiles.map((t, i) => (
          <span key={t + i} className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br p-1 text-center ring-1 ring-white/40 ${bg[i % bg.length]}`}>
            <motion.span initial={false} animate={{ filter: k > i ? 'blur(0px)' : 'blur(6px)' }} transition={{ duration: 0.4 }} className="text-[9px] font-extrabold leading-tight text-white">{t}</motion.span>
          </span>
        ))}
      </div>
      <p className="absolute inset-x-2 bottom-[10%] text-center text-[12px] font-black leading-tight text-white [text-shadow:0_2px_6px_#000]">{title}</p>
    </Phone>
  )
}

/** Faux Q&A : le sticker question d'Instagram, comme le montage de l'app (bandeau sombre collé sur le corps blanc). */
function QaPreview({ question, photo, video, me }: { question: string; photo?: string | null; video?: string | null; me?: string | null }) {
  return (
    <Phone className="w-[180px]">
      <FaceFill src={photo} video={video} />
      <motion.div initial={{ scale: 0.7, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.2 }}
        className="absolute left-[13%] right-[13%] top-[13%] overflow-hidden rounded-[12px] shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
        <div className="relative bg-[#262626] px-2 pb-1.5 pt-3 text-center text-[8.5px] font-bold text-white">
          {me && <Pic src={me} className="absolute left-1/2 top-0 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#262626]" />}
          Pose-moi une question
        </div>
        <p className="bg-white px-2 py-2.5 text-center text-[11px] font-bold leading-tight text-black">{question}</p>
      </motion.div>
    </Phone>
  )
}

/** Réaction : toi sur le tiers du haut, sa vidéo sur les deux tiers du bas, l'accroche en pastilles blanches sur la jonction. */
function ReactionPreview({ hook, reel, photo, video }: { hook: string; reel: Reel; photo?: string | null; video?: string | null }) {
  const lines = hook.match(/.{1,26}(\s|$)/g)?.map((l) => l.trim()).filter(Boolean).slice(0, 3) || [hook]
  return (
    <Phone className="w-[180px]">
      <div className="absolute inset-x-0 top-0 h-1/3"><FaceFill src={photo} video={video} /></div>
      <div className="absolute inset-x-0 bottom-0 top-1/3"><Pic src={reel.thumb} className="h-full w-full" pos="50% 25%" /></div>
      <div className="absolute inset-x-0 top-1/3 z-10 flex -translate-y-1/3 flex-col items-center gap-0.5">
        {lines.map((l) => <span key={l} className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold leading-tight text-black">{l}</span>)}
      </div>
    </Phone>
  )
}

/** Pour ou contre : deux colonnes qui se remplissent sur ton visage. */
function ProsConsPreview({ title, items, photo, video, on }: { title: string; items: string[]; photo?: string | null; video?: string | null; on: boolean }) {
  const k = useLoop(items.length + 2, 1000, on)
  const col = (side: number) => items.map((t, i) => ({ t, i })).filter((x) => x.i % 2 === side)
  return (
    <Phone className="w-[180px]">
      <FaceFill src={photo} video={video} />
      <p className="absolute inset-x-2 top-[5%] text-center text-[11px] font-black leading-tight text-white [text-shadow:0_2px_6px_#000]">{title}</p>
      <div className="absolute inset-x-[6%] top-[17%] grid grid-cols-2 gap-1.5">
        {[0, 1].map((s) => (
          <div key={s} className="grid content-start gap-1 rounded-lg bg-black/55 p-1 backdrop-blur-sm">
            <span className={`rounded px-1 py-0.5 text-center text-[9px] font-black text-black ${s ? 'bg-[#F87171]' : 'bg-[#34D399]'}`}>{s ? 'CONTRE' : 'POUR'}</span>
            {col(s).map(({ t, i }) => (
              <motion.span key={t} initial={false} animate={{ opacity: k > i ? 1 : 0, y: k > i ? 0 : 6 }} transition={{ duration: 0.3 }} className="text-[9px] font-bold leading-tight text-white">{t}</motion.span>
            ))}
          </div>
        ))}
      </div>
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
              <p className="line-clamp-3 px-1.5 py-1 text-[8px] leading-snug">{text}</p>
              {x.n !== 'Threads' && x.n !== 'X' && <Pic src={post.thumb} className="h-10 w-full" pos="50% 20%" />}
              <span className="block px-1.5 py-0.5 text-[7.5px] font-bold" style={{ color: x.n === 'LinkedIn' ? '#0a66c2' : x.n === 'Facebook' ? '#1877f2' : '#999' }}>{x.n}</span>
            </div>
          )}
        </motion.div>
      ))}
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
      {['Salut, merci pour l’abonnement ! 🙌', 'Je t’envoie ma ressource gratuite ?'].map((t, i) => (
        <motion.p key={t} initial={false} animate={{ opacity: k > i ? 1 : 0, y: k > i ? 0 : 8 }} transition={{ duration: 0.3 }}
          className="mb-1.5 ml-auto w-fit max-w-[88%] rounded-[18px] rounded-br-[4px] bg-gradient-to-br from-[#7b3cff] to-[#c13584] px-3 py-2 text-[13px] leading-snug text-white">{t}</motion.p>
      ))}
      <motion.p initial={false} animate={{ opacity: k > 2 ? 1 : 0 }} className="text-right text-[11px] text-neutral-500"><Check className="mr-1 inline h-3 w-3 text-empire" />Envoyé tout seul, signé {profile.firstName || profile.handle}</motion.p>
      <p className="mt-2 text-[11px] text-neutral-600">Exemple de message : tu écris le tien.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Les cartes                                                          */
/* ------------------------------------------------------------------ */

type Btn = { label: string; action: ActionKey; film?: FilmAsk }
type Card = { key: string; tag: string; title: ReactNode; src?: ReactNode; stage: (on: boolean) => ReactNode; btn: Btn; more?: Btn[]; wide?: boolean }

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

/** Ce que les cartes montrent, choisi une seule fois : les cartes du site et le résumé envoyé à l'app partent de là. */
function pickWow(profile: Profile, blocks: WowBlock[], compList: ReturnType<typeof useCompetitors>['list']) {
  const posts = [...profile.posts].filter((p) => p.views > 0).sort((a, b) => b.views - a.views)
  const top = posts[0]
  const video = profile.posts.find((p) => p.video)?.video || null
  const vis = <K extends Visual['kind']>(k: K) => blocks.map((b) => b.visual).find((v): v is Extract<Visual, { kind: K }> => v?.kind === k)
  const remake = vis('remake')
  const remakes = blocks.find((b) => b.key === 'formats')?.formats || []
  const remakeText = remake ? (remake.about || shortCaption(remake.reel.caption, 160) || `Le reel de @${remake.reel.author}`) : ''
  const seen = new Set<string>([remake?.reel.url || ''])
  const ideas = compList.filter((c) => c.best?.thumb && !seen.has(c.best.url)).slice(0, 6)
  return { top, video, remake, remakes, remakeText, ideas }
}

/** Le résumé de l'analyse pour son compte Empire : l'Accueil de l'app remontre les mêmes cartes. Liens rendus absolus. */
export function useWowSnapshot(profile: Profile, blocks: WowBlock[]) {
  const comp = useCompetitors()
  return () => {
    const { top, remake, remakes, remakeText, ideas } = pickWow(profile, blocks, comp.list)
    const abs = (u?: string | null) => { if (!u) return null; try { return new URL(u, window.location.origin).href } catch { return null } }
    let follow: string[] = []
    try { follow = JSON.parse(localStorage.getItem(FOLLOW_KEY) || '[]') } catch {}
    return {
      net: profile.net, firstName: profile.firstName, photo: abs(profile.photo), followers: profile.followers,
      top: top ? { thumb: abs(top.thumb), views: top.views, video: abs(top.video) } : null,
      copy: remake ? { thumb: abs(remake.reel.thumb), views: remake.reel.views, video: abs(remake.reel.video), author: remake.reel.author, authorPhoto: abs(remake.reel.authorPhoto), text: remakeText } : null,
      formats: (top ? remakes : []).map((f) => ({ format: f.format, title: f.title, items: f.items.slice(0, 6) })),
      watch: ideas.length >= 2 ? ideas.map((c) => ({ handle: c.handle, photo: abs(c.photo), thumb: abs(c.best.thumb), views: c.best.views, video: abs(c.best.video) })) : [],
      follow,
    }
  }
}

export function useWowCards(profile: Profile, blocks: WowBlock[]): Card[] {
  const comp = useCompetitors()
  const { top, video, remake, remakes, remakeText, ideas } = pickWow(profile, blocks, comp.list)
  const photo = profile.photo
  const out: Card[] = []

  if (top) out.push({
    key: 'repost', tag: TAG.vues,
    title: <>Ton post à <b className="text-empire">{fmtViews(top.views)} vues</b> repart tout seul.</>,
    src: <><Source thumb={top.thumb} video={top.video} views={top.views} /><Magic /></>,
    stage: (on) => <RepostOut post={top} on={on} />,
    btn: { label: 'Le republier', action: 'repost' },
  })

  if (remake) {
    const r = remake.reel
    const text = remakeText
    const film: FilmAsk = { kind: 'copy', title: `Refais le reel de @${r.author}`, intro: 'Son texte, à redire avec tes mots :', transcriptOf: r.url, script: [text], handle: profile.handle }
    out.push({
      key: 'copy', tag: TAG.idees,
      title: <>Refais le reel à <b className="text-empire">{fmtViews(r.views)} vues</b> de @{r.author}.</>,
      src: <><Source thumb={r.thumb} video={r.video} views={r.views} handle={r.author} photo={r.authorPhoto} /><Magic /></>,
      stage: () => <PrompterOut text={text} photo={photo} video={video} />,
      btn: { label: 'Le refaire avec ma tête', action: 'copy' },
      more: [{ label: 'Me filmer maintenant', action: 'copy', film }, { label: 'Le cloner sans me filmer', action: 'clone' }],
    })
  }

  if (top && (remakes.length || remake)) {
    const by = (f: string) => remakes.find((x) => x.format === f)
    const tl = by('classement'), dv = by('devine'), qa = by('questions'), pc = by('pourcontre')
    out.push({
      key: 'formats', tag: TAG.idees, wide: true,
      title: <>Ton sujet, dans <b className="text-empire">les formats qui font des millions de vues.</b></>,
      stage: (on) => (
        <FormatShow on={on} items={[
            tl && { n: 'Tier list', el: <TierPreview title={tl.title} items={tl.items.slice(0, 6)} photo={photo} video={video} on={on} /> },
            dv && { n: 'Devine', el: <GuessPreview title={dv.title} items={dv.items} photo={photo} video={video} on={on} /> },
            qa && { n: 'Faux Q&A', el: <QaPreview question={qa.items[0] || qa.title} photo={photo} video={video} me={photo} /> },
            remake && { n: 'Réaction', el: <ReactionPreview hook={remake.about || shortCaption(remake.reel.caption, 70) || 'Ma réaction'} reel={remake.reel} photo={photo} video={video} /> },
            pc && { n: 'Pour ou contre', el: <ProsConsPreview title={pc.title} items={pc.items.slice(0, 4)} photo={photo} video={video} on={on} /> },
          ].filter(Boolean) as { n: string; el: ReactNode }[]} />
      ),
      btn: { label: 'Choisir mon format', action: 'format' },
    })
  }

  // Ce que ses concurrents ont posté de plus vu : à reprendre, chacun avec ce qu'il peut en faire.
  if (ideas.length >= 2) {
    const what = ['En post LinkedIn', 'En tier list', 'Refait avec ta tête', 'En faux Q&A', 'En pour ou contre', 'En réaction']
    out.push({
      key: 'watch', tag: TAG.idees,
      title: <>Ce qui a marché chez <b className="text-empire">tes concurrents</b>, prêt à reprendre.</>,
      stage: () => (
        <div className="grid grid-cols-3 justify-items-center gap-3">
          {ideas.map((c, i) => (
            <motion.div key={c.handle} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12, duration: 0.4, ease }} className="grid justify-items-center gap-2">
              <Source thumb={c.best.thumb} video={c.best.video} views={c.best.views} handle={c.handle} photo={c.photo} className="w-[104px]" />
              <span className="flex items-center gap-1 rounded-full bg-empire px-2.5 py-1 text-[11.5px] font-extrabold text-black"><ArrowRight className="h-3 w-3" strokeWidth={3} />{what[i]}</span>
              <FollowBtn handle={c.handle} />
            </motion.div>
          ))}
        </div>
      ),
      btn: { label: 'En recevoir chaque matin', action: 'watch' },
    })
  }

  if (top) out.push({
    key: 'nets', tag: TAG.vues,
    title: <>Ton post à {fmtViews(top.views)} vues, <b className="text-empire">publié sur 7 réseaux d’un coup.</b></>,
    src: <><Source thumb={top.thumb} video={top.video} views={top.views} className="hidden w-[110px] sm:block" /><span className="hidden sm:flex"><Magic /></span></>,
    stage: (on) => <NetsOut post={top} profile={profile} on={on} />,
    btn: { label: 'Publier partout', action: 'nets' },
  })

  out.push({
    key: 'welcome', tag: TAG.clients,
    title: <>Chaque nouvel abonné <b className="text-empire">reçoit ton message.</b></>,
    src: (
      <>
        <div className="grid w-[112px] shrink-0 justify-items-center gap-1 rounded-2xl bg-white/[0.04] p-3 text-center">
          <Pic src={photo} className="h-14 w-14 rounded-full" />
          {profile.followers != null && <b className="text-[22px] leading-none">{fmtViews(profile.followers)}</b>}
          <span className="text-[12px] text-neutral-400">abonnés</span>
        </div>
        <Magic />
      </>
    ),
    stage: (on) => <WelcomeOut profile={profile} on={on} />,
    btn: { label: 'Activer', action: 'welcome' },
  })
  return out
}

function CardView({ c, i, locked, onGo, onFilm }: { c: Card; i: number; locked: boolean; onGo: (b: Btn) => void; onFilm?: (a: FilmAsk) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { amount: 0.35 })
  const hide = locked && i > 0
  return (
    <motion.div initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.55, ease, delay: Math.min(i, 3) * 0.08 }}
      className={i === 0 ? 'offer-glow' : ''} style={i === 0 ? { borderRadius: 30 } : undefined}>
    <article ref={ref}
      className={`relative overflow-hidden rounded-[30px] p-5 sm:p-7 ${i === 0 ? 'bg-[radial-gradient(90%_120%_at_0%_0%,rgba(218,252,104,0.14),transparent_60%),#0f1114]' : 'border border-white/[0.08] bg-[#0f1114]'}`}>
      <div className={`grid items-center gap-6 ${c.wide ? '' : 'md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]'}`}>
        <div className="min-w-0">
          <p className="flex items-center gap-2.5 text-[12.5px] font-semibold text-neutral-500">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-empire text-[12px] font-black text-black">{i + 1}</span>{i === 0 ? <span className="text-empire">À faire en premier</span> : null}
          </p>
          <h3 className="mt-3 text-balance text-[1.6rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-white sm:text-[2rem]">{c.title}</h3>
          <div className={`mt-5 flex flex-wrap items-center gap-2 ${hide ? 'pointer-events-none opacity-30' : ''}`}>
            <button type="button" onClick={() => onGo(c.btn)} className="offer-shine inline-flex items-center gap-2 rounded-2xl bg-empire px-5 py-3.5 text-[15px] font-extrabold text-black transition hover:brightness-110">{c.btn.label} <ArrowRight className="h-4 w-4" /></button>
            {c.more?.map((m) => (
              <button key={m.label} type="button" onClick={() => (m.film && onFilm ? onFilm(m.film) : onGo(m))}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 px-4 py-3.5 text-[14px] font-bold text-white transition hover:border-empire/60">
                {m.film && <Smartphone className="h-4 w-4 text-empire" />}{m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex min-w-0 items-center justify-center gap-3 sm:gap-4">
          {c.src}
          {/* Avant l'email : son contenu reste net, seul ce qu'Empire en fait est flouté. */}
          <div className="relative min-w-0">
            <div className={`flex items-center justify-center transition duration-700 ${hide ? 'pointer-events-none select-none blur-xl saturate-50' : ''}`} aria-hidden={hide}>
              {c.stage(seen && !hide)}
            </div>
            {hide && (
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
  return (
    <div className="mt-6 grid gap-4">
      {cards.map((c, i) => <CardView key={c.key} c={c} i={i} locked={locked} onFilm={onFilm} onGo={(b) => onGo(b.label, b.action)} />)}
    </div>
  )
}
