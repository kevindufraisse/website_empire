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
import { BatteryFull, Repeat2, Signal, ThumbsUp, UserRound } from 'lucide-react'
import { SocialIcons } from '@/components/ui/social-icons'

const ease = [0.22, 1, 0.36, 1] as const
const INK = '#17191c'
const W = 300
const H = 620
const fr = (n: number) => Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, ' ')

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
function ruleOf(post: ScenePost, li: boolean) {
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
            {image && <div className="relative mt-2 h-[230px] overflow-hidden"><Media post={post} /></div>}
            <div className="flex h-[42px] items-center gap-2 border-t border-black/[0.05] px-3">
              <Dot n={n} />
              {li
                ? <span className="ml-auto flex items-center gap-1 whitespace-nowrap text-[13px] font-semibold tabular-nums"><ThumbsUp size={13} className="text-[#0a66c2]" />{fr(post.likes || 0)} réactions</span>
                : <span className="ml-auto whitespace-nowrap text-[13px] font-semibold tabular-nums">{fr(post.views || 0)} vues</span>}
            </div>
          </motion.div>
        </Boom>
      <motion.div initial={false} animate={repub ? { y: 0, scale: 1, opacity: 1 } : { y: 40, scale: 0.8, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}
        className={`${card} z-10 flex h-[48px] items-center gap-2.5 px-3`}>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#dafc68]"><Repeat2 size={13} strokeWidth={2.6} /></span>
        <div className="min-w-0 leading-tight">
          <p className="text-[12px] font-semibold">Republié automatiquement</p>
          <p className="text-[10px] text-neutral-500">Ta règle : {ruleOf(post, li)}</p>
        </div>
      </motion.div>
      </div>
      <Flash on={s === 2} />
    </IPhone>
  )
}
