'use client'

/**
 * Les scènes des cartes de l'analyse, dans le design de la molette du site (Kevin, 17 décembre 2026 :
 * « c'est pas le même design, quand la personne va arriver sur la plateforme, elle va pas comprendre »).
 * Même iPhone (bord 7 px, rayon 39 px, 9:41, île), même écran clair, mêmes cartes blanches, même flash vert.
 * Différence avec la molette : ici tout vient de son compte. Aucun chiffre d'exemple (pas de « +98 400 »).
 *
 * Fichier autonome : l'Accueil d'essai de l'app (empire-tracking, siteTrial/siteCardScenes.tsx) en est une copie.
 * Ne pas les faire diverger : on régénère la copie depuis ce fichier.
 */

import { useEffect, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { BatteryFull, CalendarDays, Camera, Check, Play, ChevronLeft, EyeOff, Mic, Pause, Repeat2, Signal, SlidersHorizontal, ThumbsUp, UserRound } from 'lucide-react'
import { SocialIcons } from '@/components/ui/social-icons'

const ease = [0.22, 1, 0.36, 1] as const
const INK = '#17191c'
const W = 300
const H = 620
const fr = (n: number) => Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')
/** « 1 vue », « 2 vues » : un nombre et son mot, accordés. */
const nb = (n: number, word: string) => `${fr(n)} ${word}${n > 1 ? 's' : ''}`

export type ScenePost = { thumb?: string | null; video?: string | null; views?: number | null; caption?: string; likes?: number | null; comments?: number | null; textOnly?: boolean }
export type SceneProfile = { photo?: string | null; name?: string; handle: string }
type NetKey = 'instagram' | 'tiktok' | 'youtube' | 'linkedin' | 'twitter' | 'threads' | 'facebook'

/** Les cartes blanches de la molette. */
const card = 'rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.04]'

/** L'iPhone de la molette, réduit. */
export function IPhone({ children, scale = 0.7 }: { children: ReactNode; scale?: number }) {
  return (
    <div style={{ width: W * scale, height: H * scale }} className="relative shrink-0">
      <div style={{ width: W, height: H, transform: `scale(${scale})`, borderColor: '#292b2c', outlineColor: '#626568', color: INK }} className="absolute left-0 top-0 origin-top-left overflow-hidden rounded-[39px] border-[7px] bg-white shadow-[0_30px_70px_rgba(0,0,0,0.55)] outline outline-1">
        <div className="relative h-full w-full overflow-hidden rounded-[31px] bg-[#f4f4f0]">
          {children}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex h-[30px] items-center justify-between px-5 text-[10px] font-semibold text-white mix-blend-difference">
            <span>9:41</span>
            <span className="flex items-center gap-1"><Signal size={10} /><BatteryFull size={13} /></span>
          </div>
          <span className="pointer-events-none absolute left-1/2 top-[6px] z-40 h-[17px] w-[30%] -translate-x-1/2 rounded-full bg-[#141414]" />
        </div>
      </div>
    </div>
  )
}

/** Le logo d'un réseau, comme dans la molette. */
function Dot({ n, size = 18 }: { n: NetKey; size?: number }) {
  const dark = n === 'threads' || n === 'twitter' || n === 'tiktok'
  const I = SocialIcons[n as keyof typeof SocialIcons]
  return (
    <span style={{ width: size, height: size }} className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg [&_svg]:h-[70%] [&_svg]:w-[70%] ${dark ? 'bg-[#111]' : 'bg-white ring-1 ring-black/[0.08]'}`}>
      {I ? <I /> : null}
    </span>
  )
}

/** Sa photo ; sans photo, une silhouette (jamais le visage de quelqu'un d'autre). */
function Face({ src, size = 28 }: { src?: string | null; size?: number }) {
  const [bad, setBad] = useState(false)
  if (src && !bad) return <img src={src} alt="" onError={() => setBad(true)} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover" />
  return <span style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-full bg-neutral-200 text-neutral-500"><UserRound size={size * 0.6} /></span>
}

/** Son image ou sa vidéo, qui bouge doucement si ce n'est qu'une image. */
function Media({ post }: { post: ScenePost }) {
  const [bad, setBad] = useState(false)
  const [badImg, setBadImg] = useState(false)
  if (post.video && !bad) return <video src={post.video} poster={post.thumb || undefined} autoPlay muted loop playsInline onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover" />
  if (!post.thumb || badImg) return <span className="absolute inset-0 bg-gradient-to-br from-neutral-300 to-neutral-400" />
  return <motion.img src={post.thumb} alt="" onError={() => setBadImg(true)} initial={{ scale: 1.02 }} animate={{ scale: 1.12 }} transition={{ duration: 7, repeat: Infinity, repeatType: 'reverse', ease: 'linear' }} style={{ objectPosition: '50% 30%' }} className="absolute inset-0 h-full w-full object-cover" />
}

function Boom({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <motion.div animate={on ? { scale: [1, 1.08, 1] } : { scale: 1 }} transition={{ duration: 0.55, times: [0, 0.35, 1], ease: 'easeOut' }} className="relative rounded-2xl">
      {children}
      {on && <motion.span aria-hidden initial={{ opacity: 0.9, scale: 0.6 }} animate={{ opacity: 0, scale: 1.6 }} transition={{ duration: 0.8, ease: 'easeOut' }} className="pointer-events-none absolute inset-0 rounded-2xl ring-4 ring-[#dafc68]" />}
    </motion.div>
  )
}

function Flash({ on }: { on: boolean }) {
  if (!on) return null
  return <motion.div aria-hidden initial={{ opacity: 0.7 }} animate={{ opacity: 0 }} transition={{ duration: 0.45 }} className="pointer-events-none absolute inset-0 z-30 bg-[#dafc68] mix-blend-screen" />
}

/** Les étapes d'une scène, en boucle tant que la carte est à l'écran. Hors écran, l'image finale reste. */
function useLoopSteps(durations: number[], on: boolean) {
  const [s, setS] = useState(0)
  useEffect(() => {
    if (!on) return
    let i = 0
    setS(0)
    let t: ReturnType<typeof setTimeout>
    const next = () => { t = setTimeout(() => { i = (i + 1) % durations.length; setS(i); next() }, durations[i]) }
    next()
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on])
  return s
}

/** Sa règle de republication, tirée de son propre post : il dépasse la règle, donc il repart. */
export function ruleOf(post: ScenePost, li: boolean) {
  if (li) {
    const r = post.likes || 0
    const n = r >= 100 ? Math.floor(r / 50) * 50 : Math.max(10, Math.floor(r / 10) * 10)
    return `plus de ${fr(n)} réactions`
  }
  const v = post.views || 0
  const n = v >= 10000 ? 10000 : Math.max(1000, Math.floor(v / 1000) * 1000)
  return `plus de ${fr(n)} vues`
}

/* ------------------------------------------------------------------ */
/* Republication                                                       */
/* ------------------------------------------------------------------ */

const D_REPOST = [1400, 1600, 2200, 2600]
// Kevin (Loom du 17 décembre 2026) : « montrer que ça va se republier dans un calendrier ». false : la petite carte « Republié automatiquement ».
const REPOST_CALENDAR = true

/**
 * Deux semaines de son Calendrier : le post vient se ranger dans une case, republié tout seul.
 * Pas de date écrite : Empire choisit le jour (au moins 30 jours après la publication, selon ses réglages).
 */
function RepostCalendar({ post, image, li, on }: { post: ScenePost; image: boolean; li: boolean; on: boolean }) {
  const HIT = 10
  return (
    <div className={`${card} z-10 px-3 pb-3 pt-2.5`}>
      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#dafc68]"><CalendarDays size={11} strokeWidth={2.4} /></span>
        <p className="whitespace-nowrap text-[12px] font-semibold">Ton Calendrier</p>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i} className="text-center text-[9px] font-semibold text-neutral-400">{d}</span>)}
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} className="relative h-[30px] rounded-md bg-black/[0.045]">
            {i === HIT && (
              <motion.span initial={false} animate={on ? { scale: 1, opacity: 1, y: 0 } : { scale: 0.4, opacity: 0, y: -60 }} transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                className="absolute inset-0 overflow-hidden rounded-md ring-2 ring-[#dafc68]">
                {image ? <Media post={{ ...post, video: null }} /> : <span className="flex h-full w-full items-center justify-center bg-[#dafc68]"><Repeat2 size={13} strokeWidth={2.6} /></span>}
              </motion.span>
            )}
          </span>
        ))}
      </div>
      <motion.div initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.3, delay: on ? 0.3 : 0 }} className="mt-2 leading-tight">
        <p className="flex items-center gap-1.5 text-[11.5px] font-semibold"><Repeat2 size={12} strokeWidth={2.6} /> Republié automatiquement</p>
        <p className="mt-0.5 text-[10px] text-neutral-500">Ta règle : {ruleOf(post, li)}</p>
      </motion.div>
    </div>
  )
}

/**
 * Son post, quelques mois plus tard : il s'endort (gris). Empire voit qu'il passe sa règle et le republie tout seul :
 * la carte « Republié automatiquement » arrive, puis le post se rallume. Ses vrais chiffres, rien d'ajouté.
 */
export function RepostScene({ post, profile, net, on }: { post: ScenePost; profile: SceneProfile; net: string; on: boolean }) {
  const s = useLoopSteps(D_REPOST, on)
  const li = net === 'linkedin'
  const n = (['instagram', 'tiktok', 'youtube', 'linkedin', 'twitter', 'threads', 'facebook'].includes(net) ? net : 'instagram') as NetKey
  const kind = li ? 'Post LinkedIn' : n === 'tiktok' ? 'TikTok' : n === 'youtube' ? 'YouTube' : 'Reel Instagram'
  const text = (post.caption || '').replace(/\s+/g, ' ').trim()
  const image = !(li && (post.textOnly || !post.thumb))
  const asleep = s === 1
  const repub = s >= 2
  return (
    <IPhone>
      <motion.p initial={false} animate={{ opacity: asleep ? 1 : 0, y: asleep ? 0 : -16 }} transition={{ duration: 0.45, ease }} className="absolute inset-x-0 top-[52px] z-20 text-center">
        <span className="rounded-full bg-[#111] px-3 py-1.5 text-[12px] font-semibold text-white">Quelques mois plus tard</span>
      </motion.p>
      {/* Un post texte seul est court : il descend au milieu de l'écran au lieu de laisser un vide dessous. */}
      <div style={{ top: image ? 96 : 170 }} className="absolute left-[14px] grid w-[258px] gap-3">
        <Boom on={s === 3}>
          <motion.div initial={false} animate={asleep ? { filter: 'grayscale(1)', opacity: 0.6, scale: 0.96 } : { filter: 'grayscale(0)', opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease }} className={`${card} overflow-hidden`}>
            <div className="flex h-[46px] items-center gap-2 px-3">
              <Face src={profile.photo} size={28} />
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold leading-tight">{profile.name || `@${profile.handle}`}</p>
                <p className="text-[10.5px] leading-tight text-neutral-500">{kind}</p>
              </div>
            </div>
            {text && <p className={`px-3 text-[12px] leading-snug ${image ? 'line-clamp-2' : 'line-clamp-[9] pb-3'}`}>{text}</p>}
            {image && <div className={`relative mt-2 overflow-hidden ${REPOST_CALENDAR ? 'h-[190px]' : 'h-[230px]'}`}><Media post={post} /></div>}
            <div className="flex h-[42px] items-center gap-2 border-t border-black/[0.05] px-3">
              <Dot n={n} />
              {li
                ? <span className="ml-auto flex items-center gap-1 whitespace-nowrap text-[13px] font-semibold tabular-nums"><ThumbsUp size={13} className="text-[#0a66c2]" />{nb(post.likes || 0, 'réaction')}</span>
                : <span className="ml-auto whitespace-nowrap text-[13px] font-semibold tabular-nums">{nb(post.views || 0, 'vue')}</span>}
            </div>
          </motion.div>
        </Boom>
      {REPOST_CALENDAR ? <RepostCalendar post={post} image={image} li={li} on={repub} /> : (
      <motion.div initial={false} animate={repub ? { y: 0, scale: 1, opacity: 1 } : { y: 40, scale: 0.8, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}
        className={`${card} z-10 flex h-[48px] items-center gap-2.5 px-3`}>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#dafc68]"><Repeat2 size={13} strokeWidth={2.6} /></span>
        <div className="min-w-0 leading-tight">
          <p className="text-[12px] font-semibold">Republié automatiquement</p>
          <p className="text-[10px] text-neutral-500">Ta règle : {ruleOf(post, li)}</p>
        </div>
      </motion.div>
      )}
      </div>
      <Flash on={s === 2} />
    </IPhone>
  )
}

/* ------------------------------------------------------------------ */
/* Briques communes                                                    */
/* ------------------------------------------------------------------ */

/** Le bandeau noir en haut de l'écran, comme « Tes concurrents, ce matin » dans la molette. */
function Pill({ children, top = 44 }: { children: ReactNode; top?: number }) {
  return (
    <p style={{ top }} className="absolute inset-x-0 z-20 text-center">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111] px-3 py-1.5 text-[12px] font-semibold text-white">{children}</span>
    </p>
  )
}

/** Un reel en vignette : sa vidéo si on l'a, sinon son image qui bouge. */
function ReelTile({ post, className = '', label }: { post: ScenePost; className?: string; label?: ReactNode }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[#111] shadow-[0_18px_40px_rgba(0,0,0,0.25)] ${className}`}>
      <Media post={post} />
      {label}
      {post.views ? <span className="absolute bottom-2 left-1.5 whitespace-nowrap rounded-full bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">{nb(post.views, 'vue')}</span> : null}
    </div>
  )
}

/** Sa tête qui parle. En plein cadre 9:16 : sa vidéo. Dans un bandeau (le prompteur), sa vidéo serait coupée
 * (ses reels ont souvent l'écran en haut et sa tête en bas) : on pose sa photo en entier, sur la même photo floutée. */
function MeFace({ photo, video, strip = false }: { photo?: string | null; video?: string | null; strip?: boolean }) {
  const [bad, setBad] = useState(false)
  const [badImg, setBadImg] = useState(false)
  const usePhoto = photo && !badImg && (strip || !video || bad)
  if (!usePhoto && video && !bad) return <video src={video} poster={photo || undefined} autoPlay muted loop playsInline onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover" />
  if (usePhoto) return (
    <span className="absolute inset-0 overflow-hidden bg-neutral-900">
      <img src={photo!} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-xl" />
      <motion.span animate={{ scale: [1, 1.06] }} transition={{ duration: 6, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }} className="absolute inset-0 flex items-center justify-center">
        <img src={photo!} alt="" onError={() => setBadImg(true)} className="h-full max-h-full w-auto object-contain" />
      </motion.span>
    </span>
  )
  return <span className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#2a2d33,#0b0c0e)] text-[12px] font-bold text-neutral-400">Toi, ici</span>
}

const clean = (t?: string) => (t || '').replace(/\s+/g, ' ').trim()
function cutAt(t: string, max: number) {
  if (t.length <= max) return t
  const c = t.slice(0, max)
  return `${c.slice(0, Math.max(c.lastIndexOf(' '), max - 12))}…`
}

/** Ses mots en sous-titres, trois par trois, blancs et gras, comme ses reels montés. */
function Subtitles({ text, on }: { text: string; on: boolean }) {
  const words = clean(text).split(' ').filter(Boolean).slice(0, 24)
  const [k, setK] = useState(0)
  useEffect(() => {
    if (!on || !words.length) return
    const t = setInterval(() => setK((v) => (v + 1) % Math.ceil(words.length / 3)), 900)
    return () => clearInterval(t)
  }, [on, words.length])
  if (!words.length) return null
  return (
    <motion.p key={k} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 520, damping: 22 }}
      className="absolute inset-x-3 bottom-[18%] z-10 text-center text-[20px] font-black leading-tight text-white [text-shadow:0_2px_0_#000,0_0_12px_rgba(0,0,0,.8)]">
      {words.slice(k * 3, k * 3 + 3).join(' ')}
    </motion.p>
  )
}

/* ------------------------------------------------------------------ */
/* Refaire un reel viral                                               */
/* ------------------------------------------------------------------ */

export type SceneReel = ScenePost & { author: string; authorPhoto?: string | null }
const D_COPY = [2600, 5600]
const PROMPT_LINE = 25

/** Le reel de son concurrent, puis l'écran « Copier un reel » de l'app sur téléphone, tel quel (ReelsRafale, TopScriptPrompter,
 * FilmShutterBar) : sa caméra plein écran, le prompteur en haut, le bouton de prise en bas. Kevin, 17 décembre 2026 :
 * « le prompteur, c'est pas du tout celui qu'il y a sur le téléphone, sur l'app ». */
export function CopyScene({ reel, text, photo, video, on }: { reel: SceneReel; text: string; photo?: string | null; video?: string | null; on: boolean }) {
  const s = useLoopSteps(D_COPY, on)
  const lines = cutAt(clean(text), 220).split(' ').reduce<string[]>((acc, w) => { const l = acc[acc.length - 1]; if (l && (l + ' ' + w).length <= 27) acc[acc.length - 1] = `${l} ${w}`; else acc.push(w); return acc }, [])
  const [k, setK] = useState(0)
  useEffect(() => {
    if (!on || s !== 1) { setK(0); return }
    const t = setInterval(() => setK((v) => Math.min(v + 1, Math.max(0, lines.length - 1))), 1000)
    return () => clearInterval(t)
  }, [on, s, lines.length])
  return (
    <IPhone>
      <motion.div initial={false} animate={{ opacity: s === 0 ? 1 : 0, scale: s === 0 ? 1 : 0.94 }} transition={{ duration: 0.45, ease }} className="absolute inset-0">
        <Pill>Le reel qui a percé</Pill>
        <ReelTile post={reel} className="absolute left-[38px] top-[88px] h-[420px] w-[210px]"
          label={<span className="absolute left-2 top-2 flex max-w-[85%] items-center gap-1.5 rounded-full bg-black/65 py-0.5 pl-0.5 pr-2 text-[11px] font-semibold text-white"><Face src={reel.authorPhoto} size={18} /><span className="truncate">@{reel.author}</span></span>} />
      </motion.div>
      <motion.div initial={false} animate={{ opacity: s === 1 ? 1 : 0 }} transition={{ duration: 0.45, ease }} className="absolute inset-0 bg-black">
        {/* Sa caméra, plein écran : sa photo entière (sa vidéo de reel a souvent un écran en haut). */}
        <MeFace photo={photo} video={video} strip />
        {/* Prise en cours : cadre rouge autour de la vidéo. */}
        <span className="pointer-events-none absolute inset-[3px] z-10 rounded-[28px] ring-2 ring-red-500" />
        <div className="absolute left-3 top-[34px] z-20 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 backdrop-blur-md">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
          <span className="text-[11px] font-bold tabular-nums text-white">0:{String(k + 1).padStart(2, '0')}</span>
        </div>
        <div className="absolute inset-x-3 top-[64px] z-20 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 rounded-full bg-black/70 px-3 py-1 backdrop-blur-md">
            <p className="truncate text-[9.5px] font-semibold uppercase tracking-wider text-amber-300">Texte à dire · 1/1</p>
            <EyeOff size={12} className="shrink-0 text-white/70" />
          </div>
          <div className="rounded-2xl bg-black/80 px-3 pb-1.5 pt-2 shadow-lg backdrop-blur-md">
            <p className="mb-1 flex items-center gap-1.5 text-[10px] text-white/60"><Mic size={11} />Défilement automatique</p>
            <div style={{ height: PROMPT_LINE * 4 }} className="overflow-hidden">
              <motion.div animate={{ y: -Math.min(k, Math.max(0, lines.length - 4)) * PROMPT_LINE }} transition={{ duration: 0.45, ease }} className="text-left text-[16px] font-semibold" style={{ lineHeight: `${PROMPT_LINE}px` }}>
                {lines.map((l, i) => <p key={i} className={i === k ? 'text-white' : 'text-white/35'} style={{ textShadow: '0 1px 2px rgba(0,0,0,0.4)' }}>{l}</p>)}
              </motion.div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-white/80"><span className="py-1.5">↑ Début</span><span className="py-1.5">Pause</span><span className="py-1.5">Fin ↓</span></div>
            <p className="flex items-center gap-1.5 pb-0.5 text-[10px] text-white/80"><SlidersHorizontal size={12} />Réglages</p>
          </div>
        </div>
        {/* Le bouton de prise de l'app : rond blanc, pause rouge pendant la prise ; la coche verte à côté. */}
        <div className="absolute inset-x-0 bottom-[22px] z-20 flex items-start justify-center gap-6">
          <span className="w-12" />
          <span className="flex flex-col items-center gap-1">
            <span className="flex h-[60px] w-[60px] items-center justify-center rounded-full border-[3px] border-white shadow-[0_0_0_3px_rgba(0,0,0,0.25)]">
              <span className="flex h-[46px] w-[46px] items-center justify-center rounded-full bg-red-500"><Pause size={20} className="fill-white text-white" strokeWidth={0} /></span>
            </span>
            <span className="text-[10px] font-semibold text-white/80">Pause</span>
          </span>
          <span className="mt-[8px] flex h-11 w-11 items-center justify-center rounded-full bg-[#dafc68] text-black shadow-lg"><Check size={20} /></span>
        </div>
      </motion.div>
    </IPhone>
  )
}

/* ------------------------------------------------------------------ */
/* Veille concurrents                                                  */
/* ------------------------------------------------------------------ */

export type SceneRival = { handle: string; photo?: string | null; thumb?: string | null; video?: string | null; views?: number | null; caption?: string; url?: string | null }

/** « Tes concurrents, ce matin » : leurs posts qui ont percé arrivent un par un, comme dans la molette. */
// Kevin (Loom du 17 décembre 2026) : « je peux même pas regarder les vidéos, je peux pas cliquer dessus ; il devrait y en avoir
// beaucoup plus ; on comprend pas ce qu'ils racontent ». 6 vidéos qui jouent, chacune avec ce qu'elle dit, et un clic l'ouvre.
// false : les 3 lignes d'avant.
const WATCH_GRID = true
/** Ce que dit la vidéo : sa légende sans hashtags ni mentions, coupée court. */
const sayOf = (t?: string) => cutAt(clean((t || '').replace(/[#@][\p{L}\p{N}_.]+/gu, '')), 60)

export function WatchScene({ items, on }: { items: SceneRival[]; on: boolean }) {
  if (WATCH_GRID) return <WatchGrid items={items} on={on} />
  const list = items.slice(0, 3)
  const s = useLoopSteps([700, 700, 700, 3800], on)
  return (
    <IPhone>
      <Pill top={52}>Tes concurrents, ce matin</Pill>
      <div className="absolute inset-x-3.5 top-[100px] grid gap-2.5">
        {list.map((c, i) => (
          <motion.div key={c.handle} initial={false} animate={{ opacity: s > i ? 1 : 0, y: s > i ? 0 : 18 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className={`${card} flex gap-3 p-2.5`}>
            <ReelTile post={{ thumb: c.thumb, video: c.video }} className="h-[86px] w-[60px] shrink-0 !rounded-lg !shadow-none" />
            <div className="min-w-0 py-0.5">
              <p className="flex items-center gap-1.5 text-[12.5px] font-semibold"><Face src={c.photo} size={16} /><span className="truncate">@{c.handle}</span></p>
              {c.caption ? <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-neutral-600">{c.caption}</p> : null}
              {c.views ? <span className="mt-1.5 inline-block rounded-full bg-[#111] px-2 py-0.5 text-[11px] font-bold text-white">{nb(c.views, 'vue')}</span> : null}
            </div>
          </motion.div>
        ))}
      </div>
    </IPhone>
  )
}

/** Les vidéos de ses concurrents, ce matin : jusqu'à 6, qui jouent ; un clic ouvre la vidéo sur son réseau. */
function WatchGrid({ items, on }: { items: SceneRival[]; on: boolean }) {
  const list = items.slice(0, 6)
  const step = useLoopSteps(list.map(() => 380).concat(4200), on)
  // Elles arrivent une par une la première fois, puis restent : on regarde des vidéos, pas une boucle qui clignote.
  const [max, setMax] = useState(0)
  useEffect(() => { if (step > max) setMax(step) }, [step, max])
  const s = Math.max(step, max)
  return (
    <IPhone>
      <Pill top={46}>Tes concurrents, ce matin</Pill>
      <div className="absolute inset-x-3 top-[86px] grid grid-cols-3 gap-x-2 gap-y-3">
        {list.map((c, i) => {
          const say = sayOf(c.caption)
          const tile = (
            <>
              <div className="relative h-[150px] overflow-hidden rounded-xl bg-[#111]">
                <Media post={{ thumb: c.thumb, video: c.video }} />
                <span className="absolute left-1.5 top-1.5 flex max-w-[calc(100%-12px)] items-center gap-1 rounded-full bg-black/60 py-0.5 pl-0.5 pr-1.5 text-[9px] font-semibold text-white backdrop-blur"><Face src={c.photo} size={13} /><span className="truncate">@{c.handle}</span></span>
                {c.views ? <span className="absolute bottom-1.5 left-1 whitespace-nowrap rounded-full bg-black/75 px-1 py-0.5 text-[9px] font-bold text-white">{nb(c.views, 'vue')}</span> : null}
                {c.url ? <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm"><Play size={13} fill="currentColor" className="ml-0.5" /></span> : null}
              </div>
              {say ? <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-neutral-700">{say}</p> : null}
            </>
          )
          return (
            <motion.div key={`${c.handle}-${i}`} initial={false} animate={{ opacity: s > i ? 1 : 0, y: s > i ? 0 : 14 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className="min-w-0">
              {c.url ? <a href={c.url} target="_blank" rel="noopener noreferrer" title="Regarder la vidéo" className="block transition hover:opacity-90">{tile}</a> : tile}
            </motion.div>
          )
        })}
      </div>
    </IPhone>
  )
}

/** Une idée de contenu : un reel qui a marché chez un concurrent, et ce que la personne en fait (son avis dessus). */
export type SceneIdea = { titre: string; forme: 'reagir' | 'post' | 'copier'; reel: ScenePost & { author?: string; url?: string | null } }
const FORME_LABEL: Record<SceneIdea['forme'], string> = { reagir: 'Tu réagis en vidéo', post: 'Post LinkedIn', copier: 'Tu le refais' }

/** « Tes idées de contenu » : chaque reel qui marche chez un concurrent devient un titre à lui, avec la forme à prendre. */
export function IdeasScene({ items, on }: { items: SceneIdea[]; on: boolean }) {
  const list = items.slice(0, 4)
  const step = useLoopSteps(list.map(() => 650).concat(4200), on)
  const [max, setMax] = useState(0)
  useEffect(() => { if (step > max) setMax(step) }, [step, max])
  const s = Math.max(step, max)
  return (
    <IPhone>
      <Pill top={46}>Tes idées de contenu</Pill>
      <div className="absolute inset-x-3 top-[86px] grid gap-2">
        {list.map((it, i) => (
          <motion.div key={`${it.reel.url || i}`} initial={false} animate={{ opacity: s > i ? 1 : 0, y: s > i ? 0 : 14 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className={`${card} flex gap-2.5 p-2`}>
            <div className="relative h-[82px] w-[56px] shrink-0 overflow-hidden rounded-lg bg-[#111]">
              <Media post={{ thumb: it.reel.thumb, video: it.reel.video }} />
              {it.reel.views ? <span className="absolute bottom-1 left-1 whitespace-nowrap rounded-full bg-black/75 px-1 py-px text-[8.5px] font-bold text-white">{nb(it.reel.views, 'vue')}</span> : null}
            </div>
            <div className="min-w-0 py-0.5">
              <span className="inline-block rounded-full bg-[#111] px-2 py-0.5 text-[9.5px] font-bold text-white">{FORME_LABEL[it.forme]}</span>
              <p className="mt-1 line-clamp-2 text-[12px] font-semibold leading-snug text-neutral-900">{it.titre}</p>
              {it.reel.author ? <p className="mt-0.5 truncate text-[10px] text-neutral-500">D’après le reel de @{it.reel.author}</p> : null}
            </div>
          </motion.div>
        ))}
      </div>
    </IPhone>
  )
}

/* ------------------------------------------------------------------ */
/* Publier sur 7 réseaux                                               */
/* ------------------------------------------------------------------ */

const D_NETS = [900, 900, 900, 900, 3400]

/**
 * Son contenu en haut, puis un post par réseau qui arrive, avec son nom et sa photo.
 * Sur LinkedIn : le texte part tel quel sur X, Threads et Facebook, et en reel sur Instagram, TikTok et YouTube.
 */
export function NetsScene({ post, profile, net, on }: { post: ScenePost; profile: SceneProfile; net: string; on: boolean }) {
  const s = useLoopSteps(D_NETS, on)
  const li = net === 'linkedin'
  const text = cutAt(clean(post.caption), 110)
  const written: NetKey[] = li ? ['twitter', 'threads', 'facebook'] : ['linkedin', 'twitter', 'threads']
  const others: NetKey[] = (li ? ['instagram', 'tiktok', 'youtube'] : (['instagram', 'tiktok', 'youtube', 'facebook'] as NetKey[]).filter((x) => x !== net))
  const name = profile.name || `@${profile.handle}`
  return (
    <IPhone>
      <p className="absolute inset-x-0 top-[36px] text-center text-[12.5px] font-semibold">{li ? '1 post → 7 réseaux' : '1 vidéo → 7 réseaux'}</p>
      {li
        ? <div className={`${card} absolute inset-x-6 top-[62px] h-[140px] overflow-hidden p-2.5`}><p className="flex items-center gap-1.5 text-[11.5px] font-semibold"><Face src={profile.photo} size={18} />{name}<span className="ml-auto"><Dot n="linkedin" size={16} /></span></p><p className="mt-1.5 line-clamp-6 text-[11px] leading-snug text-neutral-700">{text}</p></div>
        : <ReelTile post={{ thumb: post.thumb, video: post.video }} className="absolute left-1/2 top-[62px] h-[150px] w-[86px] -translate-x-1/2" />}
      <div className="absolute inset-x-3 top-[226px] grid gap-2">
        {written.map((w, i) => (
          <motion.div key={w} initial={false} animate={{ opacity: s > i ? 1 : 0, y: s > i ? 0 : -30, scale: s > i ? 1 : 0.6, rotate: s > i ? [-1.2, 1, -0.6][i] : 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className={`${card} h-[88px] overflow-hidden px-3 py-2`}>
            <p className="flex items-center gap-2 text-[12px] font-semibold"><Face src={profile.photo} size={22} /><span className="truncate">{name}</span><span className="ml-auto"><Dot n={w} size={18} /></span></p>
            <p className="mt-1 line-clamp-3 text-[11.5px] leading-snug text-neutral-800">{text}</p>
          </motion.div>
        ))}
      </div>
      <motion.div initial={false} animate={{ opacity: s >= 3 ? 1 : 0 }} transition={{ duration: 0.35 }} className="absolute inset-x-0 top-[524px] flex items-center justify-center gap-1.5">
        <span className="mr-1 text-[11px] font-semibold text-neutral-500">{li ? 'et en reel sur' : 'et aussi'}</span>
        {others.map((x) => <Dot key={x} n={x} size={18} />)}
      </motion.div>
      <Flash on={s === 4} />
    </IPhone>
  )
}

/* ------------------------------------------------------------------ */
/* Contenus en cascade                                                 */
/* ------------------------------------------------------------------ */

/**
 * Sa vidéo qui a marché devient un post LinkedIn (sa légende s'écrit, avec son image) ;
 * sur LinkedIn, son post devient une vidéo à sa tête, sous-titrée. Empire écrit le vrai post à partir de ce qu'il dit.
 */
export function CascadeScene({ post, profile, toLinkedin, video, on }: { post: ScenePost; profile: SceneProfile; toLinkedin: boolean; video?: string | null; on: boolean }) {
  const text = clean(post.caption)
  const words = text.split(' ').filter(Boolean).reduce<string[]>((acc, w) => (acc.join(' ').length + w.length < 150 ? [...acc, w] : acc), [])
  const [k, setK] = useState(0)
  useEffect(() => {
    if (!on || !toLinkedin) return
    setK(0)
    const t = setInterval(() => setK((v) => (v >= words.length + 14 ? 0 : v + 1)), 110)
    return () => clearInterval(t)
  }, [on, toLinkedin, words.length])
  const shown = Math.min(k, words.length)
  const name = profile.name || `@${profile.handle}`
  if (!toLinkedin) return (
    <IPhone>
      <div className={`${card} absolute inset-x-5 top-[44px] overflow-hidden p-2.5`}>
        <p className="flex items-center gap-1.5 text-[11.5px] font-semibold"><Face src={profile.photo} size={18} />{name}<span className="ml-auto"><Dot n="linkedin" size={16} /></span></p>
        <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-neutral-700">{text}</p>
      </div>
      <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: on ? 1 : 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="absolute left-1/2 top-[126px] h-[22px] w-[3px] origin-top -translate-x-1/2 rounded bg-[#dafc68]" />
      <div className="absolute left-1/2 top-[156px] h-[380px] w-[214px] -translate-x-1/2 overflow-hidden rounded-2xl bg-black shadow-[0_18px_40px_rgba(0,0,0,0.3)]">
        <MeFace photo={profile.photo} video={video} />
        <span className="absolute left-2 top-2 z-10 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">Ton post, en vidéo</span>
        <Subtitles text={text} on={on} />
      </div>
    </IPhone>
  )
  return (
    <IPhone>
      <ReelTile post={post} className="absolute left-1/2 top-[40px] h-[150px] w-[86px] -translate-x-1/2" />
      <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: on ? 1 : 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="absolute left-1/2 top-[196px] h-[22px] w-[3px] origin-top -translate-x-1/2 rounded bg-[#dafc68]" />
      <div className={`${card} absolute inset-x-3.5 top-[226px] overflow-hidden`}>
        <p className="flex items-center gap-2 px-3 pt-3 text-[12.5px] font-semibold"><Face src={profile.photo} size={26} /><span className="min-w-0"><span className="block truncate">{name}</span><span className="block text-[10.5px] font-normal text-neutral-500">Post LinkedIn</span></span><span className="ml-auto"><Dot n="linkedin" size={18} /></span></p>
        <p className="h-[88px] px-3 py-2 text-[12px] leading-snug">
          {words.slice(0, shown).join(' ')}{shown >= words.length && words.join(' ').length < text.length ? '…' : ''}
          {shown < words.length && <motion.span animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.8, repeat: Infinity }} className="ml-0.5 inline-block h-3 w-[2px] translate-y-0.5 bg-neutral-900" />}
        </p>
        <div className="relative h-[150px] overflow-hidden"><Media post={{ thumb: post.thumb }} /></div>
        <motion.p initial={false} animate={{ opacity: shown >= words.length ? 1 : 0.25 }} className="flex items-center gap-1.5 border-t border-black/[0.05] px-3 py-2.5 text-[11.5px] font-semibold text-[#0a66c2]">✓ Prêt à publier</motion.p>
      </div>
    </IPhone>
  )
}

/* ------------------------------------------------------------------ */
/* Message aux nouveaux abonnés                                        */
/* ------------------------------------------------------------------ */

const D_WELCOME = [1200, 1100, 1100, 3600]
const WELCOME_MSGS = ['Salut, merci pour l’abonnement\u00a0!', 'Je t’envoie ma ressource gratuite\u00a0?']
/** La couleur de ses messages envoyés, comme dans la messagerie de chaque réseau. */
const BUBBLE: Partial<Record<NetKey, string>> = { instagram: '#3797f0', twitter: '#1d9bf0', facebook: '#0084ff' }

/** Les réseaux où Empire envoie le message de bienvenue (followerWelcome.cjs). YouTube n'a pas de messages privés. */
export const WELCOME_NETS: NetKey[] = ['instagram', 'linkedin', 'tiktok', 'threads', 'twitter']

/** Un nouvel abonné arrive ; ton message part tout seul, dans ses messages privés, dans la messagerie de son réseau.
 * Le texte est un exemple : il écrit le sien. */
export function WelcomeScene({ profile, net, on }: { profile: SceneProfile; net?: string | null; on: boolean }) {
  const s = useLoopSteps(D_WELCOME, on)
  const n = (net === 'x' ? 'twitter' : net || 'instagram') as NetKey
  const note = <p className="absolute inset-x-0 bottom-[12px] text-center text-[10.5px] text-neutral-400">Exemple de message : tu écris le tien.</p>
  const sent = <motion.p initial={false} animate={{ opacity: s >= 3 ? 1 : 0 }} className="flex items-center gap-1 text-[11px] font-semibold text-neutral-500"><span className="rounded bg-[#dafc68] px-1 text-[10px] font-bold text-black">Empire</span>Envoyé tout seul</motion.p>

  /* LinkedIn : la messagerie LinkedIn, des lignes avec sa photo et son nom, pas de bulles. */
  if (n === 'linkedin') return (
    <IPhone>
      <div className="absolute inset-0 bg-white" />
      <div className="absolute inset-x-0 top-[30px] flex items-center gap-2 border-b border-black/[0.08] px-3 pb-2.5 pt-1.5">
        <ChevronLeft size={20} className="text-neutral-600" />
        <Face size={30} />
        <p className="min-w-0 flex-1 text-[13px] font-semibold leading-tight">Nouvel abonné<span className="block text-[10.5px] font-normal text-neutral-500">LinkedIn</span></p>
        <Dot n="linkedin" size={18} />
      </div>
      <motion.p initial={false} animate={{ opacity: s >= 1 ? 1 : 0 }} className="absolute inset-x-4 bottom-[220px] text-center text-[10.5px] text-neutral-500">
        <b className="font-semibold text-neutral-700">Nouvel abonné</b> vient de s’abonner à toi · Aujourd’hui
      </motion.p>
      <motion.div initial={false} animate={{ opacity: s >= 2 ? 1 : 0, y: s >= 2 ? 0 : 8 }} transition={{ duration: 0.3 }} className="absolute inset-x-4 bottom-[92px] flex gap-2.5">
        <Face src={profile.photo} size={34} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-semibold">{profile.name || `@${profile.handle}`} <span className="font-normal text-neutral-500">· 9:41</span></p>
          <p className="mt-0.5 text-[13px] leading-snug text-neutral-800">{WELCOME_MSGS[0]}</p>
          <motion.p initial={false} animate={{ opacity: s >= 3 ? 1 : 0 }} className="mt-1.5 text-[13px] leading-snug text-neutral-800">{WELCOME_MSGS[1]}</motion.p>
          <div className="mt-2">{sent}</div>
        </div>
      </motion.div>
      <div className="absolute inset-x-0 bottom-[34px] border-t border-black/[0.08] px-3 pt-2.5">
        <p className="rounded-md bg-[#eef3f8] px-3 py-2 text-[12px] text-neutral-500">Écrire un message…</p>
      </div>
      {note}
    </IPhone>
  )

  /* Instagram, TikTok, Threads, X : une conversation privée, ses messages en bulles à droite. */
  const bubble = BUBBLE[n]
  return (
    <IPhone>
      <div className="absolute inset-0 bg-white" />
      <div className="absolute inset-x-0 top-[30px] flex items-center gap-2 border-b border-black/[0.06] px-3 pb-2.5 pt-1.5">
        <ChevronLeft size={20} />
        <Face size={30} />
        <p className="min-w-0 flex-1 text-[13px] font-semibold leading-tight">Nouvel abonné<span className="block text-[10.5px] font-normal text-neutral-500">vient de s’abonner à toi</span></p>
        <Dot n={n} size={18} />
      </div>
      <motion.div initial={false} animate={{ opacity: s >= 1 ? 1 : 0, scale: s >= 1 ? 1 : 0.92 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="absolute inset-x-0 top-[130px] flex flex-col items-center gap-1">
        <Face size={72} />
        <p className="text-[13px] font-semibold">Nouvel abonné</p>
        <p className="text-[11px] text-neutral-500">vient de s’abonner à toi</p>
      </motion.div>
      <div className="absolute inset-x-3.5 bottom-[88px] grid justify-items-end gap-1.5">
        {WELCOME_MSGS.map((t, i) => (
          <motion.p key={t} initial={false} animate={{ opacity: s >= i + 2 ? 1 : 0, y: s >= i + 2 ? 0 : 10 }} transition={{ duration: 0.3 }}
            style={bubble ? { background: bubble } : undefined}
            className={`max-w-[80%] rounded-[20px] px-3.5 py-2 text-[13px] leading-snug ${bubble ? 'text-white' : 'bg-[#f0f0f0] text-black'}`}>{t}</motion.p>
        ))}
        {sent}
      </div>
      <div className="absolute inset-x-3 bottom-[34px] flex items-center gap-2 rounded-full border border-black/[0.1] p-1.5">
        {n === 'instagram'
          ? <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3797f0] text-white"><Camera size={15} /></span>
          : <span className="h-7 w-1" />}
        <span className="text-[12.5px] text-neutral-400">Message…</span>
      </div>
      {note}
    </IPhone>
  )
}

/* ------------------------------------------------------------------ */
/* Reprendre un post LinkedIn qui marche dans sa niche (compte LinkedIn) */
/* ------------------------------------------------------------------ */

export type SceneLinkedInPost = { text: string; likes: number; comments: number; author?: string; authorPhoto?: string | null; authorHeadline?: string; image?: string | null }
const D_LIPOST = [1500, 1300, 1500, 3600]

/** Le post LinkedIn d'un autre, avec ses vraies réactions, puis sa version à lui, qu'Empire écrit avec ses mots. */
export function LinkedInPostScene({ post, profile, on }: { post: SceneLinkedInPost; profile: SceneProfile; on: boolean }) {
  const s = useLoopSteps(D_LIPOST, on)
  const name = profile.name || `@${profile.handle}`
  return (
    <IPhone>
      <Pill top={44}>Ce qui marche dans ta niche</Pill>
      <div className="absolute inset-x-3.5 bottom-[24px] top-[80px] flex flex-col justify-center gap-2">
        <Boom on={s === 1}>
          <div className={`${card} overflow-hidden`}>
            <div className="flex items-center gap-2 p-2.5 pb-1.5">
              <Face src={post.authorPhoto} size={30} />
              <p className="min-w-0 flex-1 text-[12px] font-semibold leading-tight">
                <span className="block truncate">{post.author || 'Un créateur de ta niche'}</span>
                {post.authorHeadline ? <span className="block truncate text-[10px] font-normal text-neutral-500">{post.authorHeadline}</span> : null}
              </p>
              <Dot n="linkedin" size={16} />
            </div>
            <p className={`whitespace-pre-line px-2.5 text-[11.5px] leading-snug text-neutral-800 ${post.image ? 'line-clamp-4' : 'line-clamp-7'}`}>{post.text}</p>
            {post.image ? <img src={post.image} alt="" className="mt-2 h-[96px] w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} /> : null}
            <div className="mt-1.5 flex items-center justify-between border-t border-black/[0.06] px-2.5 py-1.5 text-[11px] text-neutral-600">
              <span className="flex items-center gap-1"><ThumbsUp size={12} className="text-[#0a66c2]" /><b className="text-black">{fr(post.likes)}</b></span>
              {post.comments ? <span>{nb(post.comments, 'commentaire')}</span> : null}
            </div>
          </div>
        </Boom>
        <motion.span initial={false} animate={{ scaleY: s >= 2 ? 1 : 0 }} transition={{ duration: 0.35 }} className="mx-auto h-[18px] w-[3px] origin-top rounded bg-[#dafc68]" />
        <motion.div initial={false} animate={{ opacity: s >= 2 ? 1 : 0, y: s >= 2 ? 0 : 16 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className={`${card} p-2.5`}>
          <p className="flex items-center gap-2 text-[12px] font-semibold"><Face src={profile.photo} size={26} /><span className="min-w-0 flex-1 truncate">{name}</span><span className="rounded bg-[#dafc68] px-1.5 py-0.5 text-[10px] font-bold text-black">Ta version</span></p>
          <div className="mt-2 grid gap-1.5">
            {[100, 92, 70].map((w, i) => (
              <motion.span key={i} initial={false} animate={{ width: s >= 2 ? `${w}%` : '0%' }} transition={{ duration: 0.5, delay: 0.15 * i }} className="block h-[7px] rounded bg-neutral-200" />
            ))}
          </div>
          <p className="mt-2 text-[11px] text-neutral-500">Empire l’écrit avec tes mots, à partir de ce post.</p>
          <motion.p initial={false} animate={{ opacity: s >= 3 ? 1 : 0 }} className="mt-1 text-[11px] font-semibold text-[#0a66c2]">✓ Prêt à publier</motion.p>
        </motion.div>
      </div>
    </IPhone>
  )
}

/* ------------------------------------------------------------------ */
/* Idée légère : son idée racontée avec un sujet que tout le monde      */
/* connaît, sur le reel le plus vu de ce sujet (le post illustré de l'app) */
/* ------------------------------------------------------------------ */

export type SceneBridge = { idee: string; mecanisme: string; sujet: string; titre: string; reel: ScenePost & { author?: string }; others: string[] }
const D_BRIDGE = [1600, 1600, 1700, 4200]

/**
 * 1. son idée ; 2. le pont (« comme X : … ») ; 3. le reel le plus vu sur X, avec son titre dans la bande noire,
 * à la même place que le post illustré de l'app (haut à 15,6 %, 90 % de large) ; 4. prêt à publier, et deux autres idées.
 */
export function BridgeScene({ bridge, on }: { bridge: SceneBridge; on: boolean }) {
  const s = useLoopSteps(D_BRIDGE, on)
  const b = bridge
  return (
    <IPhone>
      <Pill top={44}>Une idée pour toi</Pill>
      <div className="absolute inset-x-3.5 bottom-[20px] top-[80px] flex flex-col items-center justify-center gap-2">
        <div className={`${card} w-full p-2.5`}>
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-neutral-400">Ton idée</p>
          <p className="mt-0.5 line-clamp-2 text-[12.5px] font-semibold leading-snug">{b.idee}</p>
          <motion.div initial={false} animate={{ height: s >= 1 ? 'auto' : 0, opacity: s >= 1 ? 1 : 0 }} transition={{ duration: 0.35 }} className="overflow-hidden">
            <p className="mt-1.5 border-t border-black/[0.06] pt-1.5 text-[11.5px] leading-snug text-neutral-700">
              <span className="rounded bg-[#dafc68] px-1 py-px font-bold text-black">Comme {b.sujet}</span> {b.mecanisme}
            </p>
          </motion.div>
        </div>
        <motion.span initial={false} animate={{ scaleY: s >= 2 ? 1 : 0 }} transition={{ duration: 0.3 }} className="h-[12px] w-[3px] origin-top rounded bg-[#dafc68]" />
        <motion.div initial={false} animate={{ opacity: s >= 2 ? 1 : 0, scale: s >= 2 ? 1 : 0.92 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}>
          <Boom on={s === 2}>
            <div className="relative aspect-[9/16] w-[150px] overflow-hidden rounded-xl bg-black shadow-[0_18px_40px_rgba(0,0,0,0.25)]">
              <Media post={b.reel} />
              <div className="absolute inset-x-[5%] top-[15.625%]">
                <p className="break-words bg-black px-2 py-1.5 text-center text-[11px] font-black leading-tight text-white">{b.titre}</p>
              </div>
              {b.reel.views ? <span className="absolute bottom-2 left-2 whitespace-nowrap rounded-full bg-black/75 px-2 py-0.5 text-[10.5px] font-bold text-white">{nb(b.reel.views, 'vue')}</span> : null}
            </div>
          </Boom>
        </motion.div>
        <motion.p initial={false} animate={{ opacity: s >= 2 ? 1 : 0 }} className="text-center text-[10.5px] text-neutral-500">
          {b.reel.author ? <>Le montage de @{b.reel.author}</> : <>Le reel le plus vu sur {b.sujet}</>}, avec ton titre.
        </motion.p>
        {b.others.length ? (
          <motion.div initial={false} animate={{ opacity: s >= 3 ? 1 : 0, y: s >= 3 ? 0 : 10 }} className="grid w-full gap-1">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-neutral-400">Autres idées</p>
            {b.others.slice(0, 2).map((t) => <p key={t} className={`${card} truncate px-2.5 py-1.5 text-[11.5px] font-semibold`}>{t}</p>)}
          </motion.div>
        ) : null}
      </div>
    </IPhone>
  )
}
