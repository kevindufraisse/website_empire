'use client'

/**
 * MAQUETTE V5 : le fil rouge, de MCP au shooting. Un même post voyage : écrit par Claude à partir des 5 clips,
 * envoyé sur 7 réseaux, relancé huit mois plus tard, puis sa photo devient un shooting.
 * Chaque scène part de l'image de fin de la précédente (BurstFrame → McpEndFrame → NetsEndFrame → RecycleEndFrame → RepostEndFrame → ShotsFrame).
 */

import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Gesture } from './gesture'
import { Camera, Check, Code2, Repeat2, UserX } from 'lucide-react'
import type { Net } from '../maquette-v2/ui'
import { NetDot } from './scenes2'
import { Avatar, Img, KEVIN, SpeedCtx, Typed, card, ease, useAfter, useSeq, useSteps, type SceneProps } from './phone'
import { useProfile } from './profile'
import { BURST5, BURST_ORIGIN, BURST_W, Boom, Flash, SHOTS3, ShotsFrame, useClipHook } from './chain'
import { MeMedia, useMine } from './mine'

const A = '/maquette-v5'
const fr = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')
const spring = { type: 'spring', stiffness: 260, damping: 22 } as const

/* ------------------------------------------------------------------ */
/* Le post qui voyage                                                  */
/* ------------------------------------------------------------------ */

/** Place du post dans l'écran (286 x 606) : en-tête, texte, image, pied. */
const POST = { left: 14, top: 96, w: 258, head: 46, text: 52, img: 220, foot: 42 }
const IMG_TOP = POST.top + POST.head + POST.text
const FOOT_Y = IMG_TOP + POST.img + POST.foot / 2
const POST_IMG = `${A}/steve-jobs.jpg`
const IMG_POS = '50% 25%'
/** Photo Matthew Yohe, CC BY-SA 3.0 (Wikimedia Commons) : crédit obligatoire. */
const IMG_CREDIT = 'Photo : Matthew Yohe · CC BY-SA 3.0'
const VIDEO_POSTER = `${A}/vsl-montage.jpg`

const NETS: { n: Net; views: number }[] = [
  { n: 'instagram', views: 9592 },
  { n: 'tiktok', views: 1173 },
  { n: 'youtube', views: 42 },
  { n: 'linkedin', views: 40000 },
  { n: 'twitter', views: 189 },
  { n: 'threads', views: 120931 },
  { n: 'facebook', views: 3200 },
]
const NETS_VIEWS = NETS.reduce((a, v) => a + v.views, 0)
const REPUB = 98400
const TRIAL = 71200
const TEAM = [
  { who: 'Marie', av: 'marie', role: 'Associée', views: 14200 },
  { who: 'Théo', av: 'theo', role: 'Sales', views: 12600 },
  { who: 'Inès', av: 'ines', role: 'Marketing', views: 10247 },
]
const STRANGERS = ['paul', 'lea', 'marc', 'sarah', 'hugo']
const RECYCLE_VIEWS = NETS_VIEWS + REPUB
const REPOST_VIEWS = RECYCLE_VIEWS + TRIAL + TEAM.reduce((a, t) => a + t.views, 0)

/** Un nombre qui file vers sa nouvelle valeur à chaque changement. Sans changement, il est immobile. */
function Roll({ value, ms = 700 }: { value: number; ms?: number }) {
  const speed = useContext(SpeedCtx)
  const still = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const cur = useRef(value)
  const initial = useRef(value)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const a = cur.current
    if (still || a === value) { cur.current = value; el.textContent = fr(value); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const q = Math.min(1, (now - t0) / (ms / speed))
      const x = Math.round(a + (value - a) * (1 - Math.pow(1 - q, 3)))
      cur.current = x
      const next = fr(x)
      if (el.textContent !== next) el.textContent = next
      if (q < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, ms, speed, still])
  return <span ref={ref}>{fr(initial.current)}</span>
}

/** Le pied du post : « programmé » (fin de MCP), ou les 7 réseaux et les vues. */
function Foot({ lit, plan, views }: { lit: number; plan: boolean; views: number | null }) {
  return (
    <div style={{ height: POST.foot }} className="relative flex items-center border-t border-black/[0.05] px-3">
      <div className="flex -space-x-1">
        {NETS.map((v, i) => (
          <motion.span key={v.n} initial={false} animate={{ scale: lit > i ? 1 : 0, opacity: lit > i ? 1 : 0 }} transition={{ type: 'spring', stiffness: 520, damping: 16 }} className="block rounded-lg ring-2 ring-white">
            <NetDot n={v.n} size={18} />
          </motion.span>
        ))}
      </div>
      <motion.span initial={false} animate={{ opacity: views === null ? 0 : 1 }} className="ml-auto whitespace-nowrap text-[13px] font-semibold tabular-nums">
        <Roll value={views ?? 0} /> vues
      </motion.span>
      <motion.div initial={false} animate={{ opacity: plan ? 1 : 0 }} transition={{ duration: 0.3 }} className="pointer-events-none absolute inset-y-0 left-3 right-3 flex items-center gap-2 bg-white">
        <NetDot n="linkedin" size={18} />
        <span className="text-[11.5px] font-medium text-neutral-500">Programmé demain à 8 heures</span>
      </motion.div>
    </div>
  )
}

/** Le post rédigé par Claude à partir des clips. Immobile tant que `boom` et `dim` ne changent pas. */
function PostCard({ foot, boom = false, dim = false, kind = 'Post LinkedIn' }: { foot: ReactNode; boom?: boolean; dim?: boolean; kind?: string }) {
  const profile = useProfile()
  const { real, said } = useMine()
  const text = real ? said(0, 110) : ''
  return (
    <div className="absolute" style={{ left: POST.left, top: POST.top, width: POST.w }}>
      <Boom on={boom} className="rounded-2xl">
        <motion.div initial={false} animate={dim ? { filter: 'grayscale(1)', opacity: 0.6, scale: 0.96 } : { filter: 'grayscale(0)', opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease }} className={`${card} overflow-hidden`}>
          <div style={{ height: POST.head }} className="flex items-center gap-2 px-3">
            <Avatar name={profile?.name ?? 'Marc'} src={profile?.photo} fallback={MARC} size={28} />
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-semibold leading-tight">{profile?.name ?? 'Marc Dufraisse'}</p>
              <p className="text-[10.5px] leading-tight text-neutral-500">{kind}</p>
            </div>
          </div>
          <p style={{ height: POST.text }} className="line-clamp-2 px-3 text-[12px] leading-snug">
            {text || <><b>Fake it until you make it.</b> Ce que 3 ans de vidéos m’ont appris sur le début.</>}
          </p>
          <div className="relative overflow-hidden" style={{ height: POST.img }}>
            <MeMedia image i={0} poster={POST_IMG} pos={IMG_POS} />
            {!real && <a href="https://commons.wikimedia.org/wiki/File:Steve_Jobs_Headshot_2010-CROP.jpg" target="_blank" rel="noopener noreferrer" className="absolute bottom-1 right-1.5 text-[7px] text-white/70">{IMG_CREDIT}</a>}
          </div>
          {foot}
        </motion.div>
      </Boom>
    </div>
  )
}

/** Fin de MCP, début de Réseaux : le post écrit et programmé. */
export function McpEndFrame() {
  return (
    <div className="absolute inset-0 bg-[#f4f4f0]">
      <PostCard foot={<Foot lit={0} plan views={null} />} />
    </div>
  )
}

/** Fin de Réseaux, début de Republication : le post sur 7 réseaux et ses vues. */
export function NetsEndFrame() {
  return (
    <div className="absolute inset-0 bg-[#f4f4f0]">
      <PostCard foot={<Foot lit={7} plan={false} views={NETS_VIEWS} />} />
    </div>
  )
}

/** Fin de Republication, début de Reels d'essai : le post republié. */
export function RecycleEndFrame() {
  return (
    <div className="absolute inset-0 bg-[#f4f4f0]">
      <PostCard foot={<Foot lit={7} plan={false} views={RECYCLE_VIEWS} />} />
    </div>
  )
}

/** Fin de Reels d'essai, début de Shooting : le même post, relancé partout. */
export function RepostEndFrame() {
  return (
    <div className="absolute inset-0 bg-[#f4f4f0]">
      <PostCard foot={<Foot lit={7} plan={false} views={REPOST_VIEWS} />} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Empire dans Claude (MCP)                                            */
/* ------------------------------------------------------------------ */

export const D_MCP = [700, 2800, 3000, 2600]
/** Le message à Claude : bulle à droite, les 5 clips en pièce jointe sur une rangée, puis le texte. */
const BUBBLE = { left: 52, right: 14, top: 84 }
const THUMB = { w: 32, gap: 5, scale: 32 / BURST_W }
/** Le clip où Kevin cite Steve Jobs : Empire y trouve la photo du post. */
const JOBS_CLIP = 1
/** Centre de la rangée de miniatures, relatif au centre de l'éclat. */
const ROW = { x: (BUBBLE.left + 286 - BUBBLE.right) / 2 - BURST_ORIGIN.left, y: BUBBLE.top + 10 + (THUMB.w * 16) / 9 / 2 - BURST_ORIGIN.top }

/** Un clip de l'éclat qui devient une miniature propre : ses textes s'effacent quand il rapetisse. */
function Clip({ b, i, small, hot = false }: { b: (typeof BURST5)[number]; i: number; small: boolean; hot?: boolean }) {
  const hook = useClipHook(b, i)
  const { filmed } = useMine()
  return (
    <div className={`relative aspect-[9/16] overflow-hidden rounded-lg bg-[#141414] shadow-[0_10px_24px_rgba(0,0,0,0.35)] transition-shadow duration-300 ${hot ? 'ring-[6px] ring-[#dafc68]' : 'ring-1 ring-white/20'}`}>
      <MeMedia i={i} src={b.vid} poster={b.img} />
      <motion.div initial={false} animate={{ opacity: small ? 0 : 1 }} transition={{ duration: 0.25 }}>
        <span className="absolute inset-x-1 top-[12%] rounded-[4px] bg-white px-1 py-[2px] text-center text-[9px] md:text-[7.5px] font-bold leading-tight text-neutral-900">{hook}</span>
        {!filmed && <span className="absolute inset-x-0.5 bottom-[16%] text-center text-[10px] md:text-[8.5px] font-extrabold uppercase leading-tight text-white [text-shadow:0_1px_2px_#000,0_0_4px_#000]">{b.sub[0]} <span className="text-[#dafc68]">{b.sub[1]}</span></span>}
      </motion.div>
    </div>
  )
}

/**
 * Les 5 clips se rangent en pièce jointe d'un message à Claude, Claude pilote Empire (appels du vrai serveur MCP :
 * empire_write_post, empire_schedule), et le post sort, écrit et programmé.
 */
export function McpScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_MCP, play, onDone, true)
  const boom = useAfter(s === 3, 450)
  const ask = 'Écris un post LinkedIn avec ces 5 clips et programme-le demain à 8\u00a0heures.'
  const { real, shots } = useMine()
  const tools: { t: string; d: string; img?: string }[] = [
    real ? { t: 'empire_find_image', d: 'Image du post · tirée de ta vidéo', img: shots[0]?.thumb ?? real.photo ?? POST_IMG } : { t: 'empire_find_image', d: 'Tu cites Steve Jobs · photo trouvée', img: POST_IMG },
    { t: 'empire_write_post', d: 'Post LinkedIn écrit dans ta voix' },
    { t: 'empire_schedule', d: 'Programmé demain à 8 heures' },
  ]
  const chat = s === 1 || s === 2
  const rowH = (THUMB.w * 16) / 9
  return (
    <motion.div initial={false} animate={{ backgroundColor: s === 0 ? '#0b0b0c' : s === 3 ? '#f4f4f0' : '#f7f5f0' }} transition={{ duration: 0.6 }} className="absolute inset-0 overflow-hidden">
      <motion.div initial={false} animate={{ opacity: chat ? 1 : 0, y: s === 0 ? -12 : s === 3 ? -40 : 0 }} transition={{ duration: 0.45, ease }} className="absolute inset-x-3.5 top-10 flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#d97757] text-[12px] font-black text-white">✳</span>
        <p className="text-[16px] font-bold tracking-tight">Claude</p>
        <span className="ml-auto rounded-full bg-black/[0.06] px-2 py-0.5 text-[9.5px] font-semibold text-neutral-600">Empire connecté</span>
      </motion.div>

      <motion.div initial={false} animate={{ opacity: chat ? 1 : 0, scale: chat ? 1 : 0.96, y: s === 3 ? -40 : 0 }} transition={{ duration: 0.4, ease, delay: s === 1 ? 0.25 : 0 }} style={{ left: BUBBLE.left, right: BUBBLE.right, top: BUBBLE.top }} className="absolute origin-top-right rounded-2xl rounded-br-md bg-[#e9e6df] px-3 pb-2.5 pt-2.5">
        <div style={{ height: rowH }} />
        <p className="mt-1.5 text-[10px] font-semibold text-neutral-500">5 clips · interview.mp4</p>
        <p className="mt-1.5 min-h-[34px] text-[12px] leading-snug">{s >= 1 && (play ? <Typed text={ask} speed={14} delay={900} /> : ask)}</p>
      </motion.div>

      <div className="absolute" style={BURST_ORIGIN}>
        {BURST5.map((b, i) => (
          <motion.div
            key={b.img}
            initial={false}
            animate={
              s === 0 ? { x: b.x, y: b.y, rotate: b.rot, scale: 1, opacity: 1 }
                : s === 3 ? { x: 0, y: IMG_TOP + POST.img / 2 - BURST_ORIGIN.top, rotate: 0, scale: 0.7, opacity: 0 }
                  : { x: ROW.x + (i - 2) * (THUMB.w + THUMB.gap), y: ROW.y, rotate: 0, scale: THUMB.scale, opacity: 1 }
            }
            transition={s === 3 ? { duration: 0.5, ease, delay: i * 0.04 } : { ...spring, delay: i * 0.06 }}
            style={{ marginLeft: -BURST_W / 2, marginTop: -75, width: BURST_W }}
            className="absolute"
          >
            <Clip b={b} i={i} small={s !== 0} hot={s === 2 && i === JOBS_CLIP} />
          </motion.div>
        ))}
      </div>

      {s >= 2 && (
        <motion.div initial={false} animate={{ opacity: chat ? 1 : 0, y: s === 3 ? -40 : 0 }} transition={{ duration: 0.4, ease }} className="absolute inset-x-3.5 top-[250px] space-y-2">
          {tools.map((x, i) => (
            <motion.div key={x.t} initial={{ opacity: 0, x: -24, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ ...spring, delay: i * 0.7 }} className={`${card} flex items-center gap-2 px-2.5 py-2`}>
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#111] text-[9px] font-black text-empire">E</span>
              <div className="min-w-0 flex-1"><p className="font-mono text-[10px] text-neutral-500">{x.t}</p><p className="text-[11.5px] font-semibold">{x.d}</p></div>
              {x.img && <motion.img initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...spring, delay: 0.3 + i * 0.7 }} src={x.img} alt="" style={{ objectPosition: IMG_POS }} className="h-8 w-8 shrink-0 rounded-md object-cover ring-1 ring-black/10" />}
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.45 + i * 0.7, type: 'spring', stiffness: 500, damping: 12 }} className="flex h-4 w-4 items-center justify-center rounded-full bg-empire"><Check size={10} strokeWidth={3} /></motion.span>
            </motion.div>
          ))}
        </motion.div>
      )}

      {s === 3 && (
        <motion.div initial={{ opacity: 0, scale: 0.55, y: 60 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.1 }} className="absolute inset-0">
          <PostCard boom={boom} foot={<Foot lit={0} plan views={null} />} />
        </motion.div>
      )}
      <Flash on={s === 3} />
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Sept réseaux                                                        */
/* ------------------------------------------------------------------ */

/** L'exemple sans compte lu : Marc Dufraisse, jamais le compte de Kevin (sa règle, 17 décembre 2026). */
const MARC = '/founders/marc.jpg'
export const D_NETS = [700, 4400, 2800, 1600]
const HANDLE = 'ia.marcdufraisse'
/** La vidéo montée, et les posts écrits qu'Empire en tire, chacun au format de son réseau. */
const WRITTEN: { n: Net; text: string; meta: string }[] = [
  { n: 'linkedin', text: 'Fake it until you make it.\nCe que 3 ans de vidéos m’ont appris sur le début : personne ne commence légitime.', meta: 'Fondateur d’Empire · 1 j' },
  { n: 'twitter', text: '3 ans de vidéos, 1 leçon : commence avant d’être prêt.', meta: '1 h' },
  { n: 'threads', text: 'Personne ne commence légitime. On le devient en publiant.', meta: '2 h' },
]
/** La vidéo, en grand puis rangée en haut quand les posts apparaissent. */
const VID_BIG = { left: 48, top: 62, width: 190, height: 338 }
const VID_SMALL = { left: 103, top: 50, width: 80, height: 142 }
const CARD_TOP = [204, 314, 424]
const FAN = [{ x: -5, r: -2 }, { x: 6, r: 1.8 }, { x: -3, r: -1.2 }]
const WORDS_EX = ['PERSONNE', 'NE', 'COMMENCE', 'LÉGITIME', 'ON', 'LE', 'DEVIENT', 'EN', 'PUBLIANT']

/** La vidéo montée, au format reel : hook en haut, sous-titres mot par mot, le mot dit en lime. */
function Montage({ play, small }: { play: boolean; small: boolean }) {
  // Ses mots seulement sur sa propre vidéo : sur celle de l'exemple, ils ne collent pas à ce qu'on voit dire.
  const { filmed: real, said } = useMine()
  const hook = (real && said(0, 44)) || 'Personne ne commence légitime'
  const mineWords = real ? said(0, 80).replace(/[…]/g, '').split(/\s+/).filter(Boolean).slice(0, 9).map((w) => w.toUpperCase()) : []
  const WORDS = mineWords.length >= 4 ? mineWords : WORDS_EX
  const [k, setK] = useState(0)
  useEffect(() => {
    if (!play) return
    const t = setInterval(() => setK((v) => (v + 1) % WORDS.length), 330)
    return () => clearInterval(t)
  }, [play, WORDS.length])
  const g = k < 4 ? 0 : 4
  const line = WORDS.slice(g, g === 0 ? 4 : WORDS.length)
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#141414] shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
      <MeMedia i={0} src={`${A}/vsl-montage.mp4`} poster={VIDEO_POSTER} />
      <div className="absolute inset-x-0 top-0 h-1/3" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.55), transparent)' }} />
      <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.55), transparent)' }} />
      <motion.div initial={false} animate={{ opacity: small ? 0 : 1 }} transition={{ duration: 0.25 }}>
        <p className="absolute inset-x-3 top-[9%] text-center text-[17px] font-black leading-[1.08] tracking-tight text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.6)]">{hook}</p>
        <p className="absolute inset-x-2 bottom-[13%] flex flex-wrap justify-center gap-x-1 text-center text-[15px] font-black leading-tight [text-shadow:0_2px_4px_#000]">
          {line.map((w, i) => <span key={g + i} className={g + i === k ? 'text-[#dafc68]' : 'text-white'}>{w}</span>)}
        </p>
      </motion.div>
    </div>
  )
}

/** Un post écrit par Empire, au look de son réseau. */
function NetPost({ w, k }: { w: (typeof WRITTEN)[number]; k: number }) {
  const profile = useProfile()
  const { real, said } = useMine()
  // Sur ton compte : tes propres phrases, chacune au format de son réseau (LinkedIn plus long, X et Threads courts).
  const text = (real && said(k, w.n === 'linkedin' ? 140 : 90)) || w.text
  const name = profile?.name ?? 'Marc Dufraisse'
  const av = <Avatar name={name} src={profile?.photo} fallback={MARC} size={26} />
  const handle = profile?.handle ?? HANDLE
  const when = real ? w.meta.replace(/^.*· /, '') : w.meta
  const metaLi = real ? [real.job, when].filter(Boolean).join(' · ') : w.meta
  const meta = w.n === 'twitter' ? `@${handle} · ${when}` : w.n === 'linkedin' ? metaLi : when
  const head =
    w.n === 'threads' ? (
      <div className="flex min-w-0 items-baseline gap-1.5 leading-tight"><p className="truncate text-[11px] font-bold">{handle}</p><p className="text-[9px] text-neutral-400">{meta}</p></div>
    ) : (
      <div className="min-w-0 leading-tight"><p className="truncate text-[11px] font-bold">{name}</p><p className="truncate text-[9px] text-neutral-500">{meta}</p></div>
    )
  return (
    <div className={`${card} h-full px-3 py-2.5 shadow-[0_10px_26px_rgba(0,0,0,0.12)]`}>
      <div className="flex items-center gap-2">
        {av}
        {head}
        <span className="ml-auto"><NetDot n={w.n} size={16} /></span>
      </div>
      <p className={`mt-1.5 whitespace-pre-line text-[11.5px] leading-snug text-neutral-900 ${w.n === 'linkedin' ? 'line-clamp-2' : 'line-clamp-3'}`}>{text}</p>
      {w.n === 'linkedin' && <p className="text-[10.5px] font-semibold text-neutral-500">…voir plus</p>}
    </div>
  )
}

/**
 * Multidiffusion : le post laisse place à la vidéo montée, qui se range en haut et donne un post écrit par réseau.
 * Puis tout se range dans le pied du post : 7 réseaux allumés, et les vues s'emballent.
 */
export function NetworksScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_NETS, play, onDone, true)
  const split = useAfter(s === 1, 1700) || s >= 2
  const fly = (i: number) => 0.35 + i * 0.16
  const landed = useSeq(s >= 2 && play, NETS.map((_, i) => fly(i) * 1000 + 250))
  const boom = useAfter(s === 2, 1700) || s === 3
  const lit = s >= 2 ? landed : 0
  const views = NETS.slice(0, lit).reduce((a, v) => a + v.views, 0)
  const away = s === 1
  const vidMid = VID_SMALL.top + VID_SMALL.height / 2
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#f4f4f0]">
      <motion.div initial={false} animate={{ opacity: away ? 0 : 1, scale: away ? 0.94 : 1 }} transition={{ duration: 0.45, ease, delay: s === 2 ? 0.15 : 0 }} className="absolute inset-0">
        <PostCard boom={boom} foot={<Foot lit={lit} plan={s < 2} views={lit > 0 ? views : null} />} />
      </motion.div>

      <motion.p initial={false} animate={{ opacity: away ? 1 : 0, y: away ? 0 : -12 }} transition={{ duration: 0.4, ease }} className="absolute inset-x-0 top-[24px] text-center text-[12px] font-semibold text-neutral-900">
        {split ? '1 vidéo → 1 post écrit par réseau' : 'Ta vidéo montée'}
      </motion.p>

      {s >= 1 && (
        <motion.div
          initial={{ ...VID_BIG, opacity: 0, scale: 0.7 }}
          animate={s === 1 ? { ...(split ? VID_SMALL : VID_BIG), opacity: 1, scale: 1 } : { ...VID_SMALL, top: FOOT_Y - 70, opacity: 0, scale: 0.2 }}
          transition={s === 1 ? { type: 'spring', stiffness: 200, damping: 24 } : { duration: 0.45, ease: 'easeIn' }}
          className="absolute z-10"
        >
          <Montage play={play} small={split} />
        </motion.div>
      )}

      {s >= 1 && WRITTEN.map((w, i) => (
        <motion.div
          key={w.n}
          initial={{ x: 0, y: vidMid - CARD_TOP[i] - 50, scale: 0.3, rotate: 0, opacity: 0 }}
          animate={s === 1 ? (split ? { x: FAN[i].x, y: 0, scale: 1, rotate: FAN[i].r, opacity: 1 } : { x: 0, y: vidMid - CARD_TOP[i] - 50, scale: 0.3, rotate: 0, opacity: 0 }) : { x: -90 + i * 14, y: FOOT_Y - CARD_TOP[i] - 50, scale: 0.15, rotate: 0, opacity: 0 }}
          transition={s === 1 ? { type: 'spring', stiffness: 240, damping: 20, delay: split ? 0.15 + i * 0.2 : 0 } : { duration: 0.4, ease: 'easeIn', delay: i * 0.1 }}
          style={{ top: CARD_TOP[i], zIndex: 11 + i }}
          className="absolute inset-x-3.5 h-[102px]"
        >
          <NetPost w={w} k={i} />
        </motion.div>
      ))}

      <motion.div initial={false} animate={{ opacity: s === 1 && split ? 1 : 0 }} transition={{ duration: 0.35, delay: s === 1 ? 0.9 : 0 }} className="absolute inset-x-0 top-[544px] flex items-center justify-center gap-1.5">
        <span className="mr-1 text-[11px] font-semibold text-neutral-500">et aussi</span>
        {NETS.filter((v) => !WRITTEN.some((w) => w.n === v.n)).map((v) => <NetDot key={v.n} n={v.n} size={18} />)}
      </motion.div>
      <Flash on={split && s === 1} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Republication                                                       */
/* ------------------------------------------------------------------ */

export const D_RECYCLE = [700, 1800, 2400, 2400]
/** Huit mois plus tard, le post s'endort ; Empire le republie tout seul, et la relance tombe dans son compteur. */
export function RecycleScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_RECYCLE, play, onDone, true)
  const out = useAfter(s === 2, 300) || s === 3
  const gone = useAfter(s === 3, 250)
  const boom = useAfter(s === 3, 900)
  const views = NETS_VIEWS + (gone ? REPUB : 0)
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#f4f4f0]">
      <motion.p initial={false} animate={{ opacity: s === 1 ? 1 : 0, y: s === 1 ? 0 : -16 }} transition={{ duration: 0.45, ease }} className="absolute inset-x-0 top-[52px] text-center">
        <span className="rounded-full bg-[#111] px-3 py-1.5 text-[12px] font-semibold text-white">8 mois plus tard</span>
      </motion.p>
      <PostCard dim={s === 1} boom={boom} foot={<Foot lit={7} plan={false} views={views} />} />
      <motion.div
        initial={false}
        animate={gone ? { x: 60, y: FOOT_Y - 480 - 22, scale: 0.4, opacity: 0 } : out ? { x: 0, y: 0, scale: 1, opacity: 1 } : { x: 0, y: 40, scale: 0.8, opacity: 0 }}
        transition={gone ? { duration: 0.35, ease: 'easeIn' } : { type: 'spring', stiffness: 380, damping: 18 }}
        style={{ top: 480 }}
        className={`${card} absolute inset-x-3.5 flex h-[44px] items-center gap-2.5 px-3`}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-empire"><Repeat2 size={13} strokeWidth={2.6} /></span>
        <div className="leading-tight">
          <p className="text-[12px] font-semibold">Republié automatiquement</p>
          <p className="text-[10px] text-neutral-500">Règle : plus de 10 000 vues</p>
        </div>
        <p className="ml-auto whitespace-nowrap text-[13px] font-semibold tabular-nums text-emerald-600">+{fr(REPUB)}</p>
      </motion.div>
      <Flash on={out && s === 2} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Reels d'essai + équipe                                              */
/* ------------------------------------------------------------------ */

export const D_TRIAL = [700, 3000, 3000, 2600]
const REEL_BIG = { left: 58, top: 66, width: 170, height: 302 }
const REEL_SMALL = { left: 14, top: 66, width: 84, height: 150 }
const STRANGER_POS = [{ x: 18, y: 96 }, { x: 238, y: 130 }, { x: 14, y: 236 }, { x: 240, y: 268 }, { x: 22, y: 330 }]
const TEAM_TOP = 262

/** Le post en reel : image plein cadre, hook en haut. */
function TrialReel({ small }: { small: boolean }) {
  const { real, said } = useMine()
  const hook = (real && said(0, 40)) || 'Fake it until you make it'
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#111] shadow-[0_18px_40px_rgba(0,0,0,0.3)]">
      <MeMedia image i={0} poster={POST_IMG} pos={IMG_POS} />
      <div className="absolute inset-x-0 top-0 h-1/3" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)' }} />
      <motion.p initial={false} animate={{ opacity: small ? 0 : 1 }} className="absolute inset-x-3 top-[10%] text-center text-[16px] font-black leading-[1.08] text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.6)]">{hook}</motion.p>
      <div className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5"><NetDot n="instagram" size={11} /><span className="text-[8px] font-semibold text-white">Essai</span></div>
    </div>
  )
}

/**
 * Reels d'essai + équipe, via l'API : le reel n'est montré qu'à des gens qui ne te suivent pas,
 * puis ton équipe le repartage sur LinkedIn depuis Empire. Tout retombe dans le compteur du post.
 */
export function TrialScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_TRIAL, play, onDone, true)
  const seen = useSeq(s === 1 && play, STRANGER_POS.map((_, i) => 500 + i * 380))
  const strangers = s === 1 ? seen : s > 1 ? STRANGER_POS.length : 0
  const shared = useSeq(s === 2 && play, TEAM.map((_, i) => 450 + i * 550))
  const team = s === 2 ? shared : s > 2 ? TEAM.length : 0
  const sink = s === 3
  const boom = useAfter(s === 3, 900)
  const trialViews = Math.round((TRIAL * strangers) / STRANGER_POS.length)
  const teamViews = TEAM.slice(0, team).reduce((a, t) => a + t.views, 0)
  const away = s === 1 || s === 2
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#f4f4f0]">
      <motion.div initial={false} animate={{ opacity: away ? 0 : 1, scale: away ? 0.94 : 1 }} transition={{ duration: 0.45, ease, delay: sink ? 0.35 : 0 }} className="absolute inset-0">
        <PostCard kind="Reel Instagram" boom={boom} foot={<Foot lit={7} plan={false} views={sink ? REPOST_VIEWS : RECYCLE_VIEWS} />} />
      </motion.div>

      <motion.p initial={false} animate={{ opacity: away ? 1 : 0 }} transition={{ duration: 0.35 }} className="absolute inset-x-0 top-[26px] text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111] px-3 py-1.5 text-[11px] font-semibold text-white">
          {s === 2 ? <><Code2 size={12} /> Ton équipe repartage, via l’API Empire</> : <><UserX size={12} /> Reel d’essai · montré aux non-abonnés</>}
        </span>
      </motion.p>

      {s >= 1 && (
        <motion.div
          initial={{ ...REEL_BIG, opacity: 0, scale: 0.7 }}
          animate={sink ? { ...REEL_SMALL, top: FOOT_Y - 75, left: 150, opacity: 0, scale: 0.2 } : { ...(s === 2 ? REEL_SMALL : REEL_BIG), opacity: 1, scale: 1 }}
          transition={sink ? { duration: 0.4, ease: 'easeIn' } : { type: 'spring', stiffness: 200, damping: 24 }}
          className="absolute z-10"
        >
          <TrialReel small={s === 2} />
        </motion.div>
      )}

      {s === 1 && STRANGER_POS.map((p, i) => (
        <motion.div key={i} initial={{ opacity: 0, scale: 0.4 }} animate={strangers > i ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }} transition={{ type: 'spring', stiffness: 420, damping: 16 }} style={{ left: p.x, top: p.y }} className="absolute z-20 flex flex-col items-center">
          <span className="rounded-full ring-2 ring-white"><Avatar name={STRANGERS[i]} size={30} /></span>
          <span className="mt-0.5 whitespace-nowrap rounded-full bg-white px-1.5 text-[8px] font-semibold text-neutral-600 shadow-sm">Pas abonné</span>
        </motion.div>
      ))}

      <motion.div
        initial={false}
        animate={s === 1 ? { left: 14, top: 392, width: 258, opacity: 1 } : s === 2 ? { left: 108, top: 92, width: 164, opacity: 1 } : { left: 108, top: 92, width: 164, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 26 }}
        className={`${card} absolute px-3 py-2.5`}
      >
        <p className="text-[18px] font-black leading-none tabular-nums">+<Roll value={s >= 2 ? TRIAL : trialViews} /> <span className="text-[11px] font-semibold text-neutral-500">vues</span></p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-100">
          <motion.div initial={false} animate={{ width: strangers ? '94%' : '0%' }} transition={{ duration: 1.6, ease }} className="h-full rounded-full bg-empire" />
        </div>
        <p className="mt-1 text-[10px] font-semibold text-neutral-500">94 % de non-abonnés</p>
      </motion.div>

      {s >= 2 && TEAM.map((t, i) => (
        <motion.div
          key={t.who}
          initial={{ opacity: 0, y: 30, scale: 0.9 }}
          animate={sink ? { opacity: 0, x: 60, y: FOOT_Y - (TEAM_TOP + i * 64) - 26, scale: 0.3 } : team > i ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 30, scale: 0.9 }}
          transition={sink ? { duration: 0.35, ease: 'easeIn', delay: i * 0.08 } : { type: 'spring', stiffness: 380, damping: 20 }}
          style={{ top: TEAM_TOP + i * 64 }}
          className={`${card} absolute inset-x-3.5 flex h-[54px] items-center gap-2.5 px-3`}
        >
          <Avatar name={t.av} size={32} />
          <div className="min-w-0 leading-tight">
            <p className="text-[12px] font-semibold">{t.who} <span className="font-normal text-neutral-500">· {t.role}</span></p>
            <p className="flex items-center gap-1 text-[10px] text-neutral-500"><NetDot n="linkedin" size={11} /> a repartagé ton post</p>
          </div>
          <p className="ml-auto whitespace-nowrap text-[12.5px] font-semibold tabular-nums text-emerald-600">+{fr(t.views)}</p>
        </motion.div>
      ))}

      <motion.p initial={false} animate={{ opacity: s === 2 && team === TEAM.length ? 1 : 0 }} className="absolute inset-x-0 top-[462px] text-center text-[13px] font-semibold tabular-nums">
        +<Roll value={teamViews} /> vues grâce à l’équipe
      </motion.p>
      <Flash on={s === 2} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Shooting IA                                                         */
/* ------------------------------------------------------------------ */

export const D_SHOOT = [700, 2400, 2800, 3600]
const SHOT_RECTS = [
  { left: 12, top: 56, width: 262, height: 200 },
  { left: 12, top: 264, width: 127, height: 190 },
  { left: 147, top: 264, width: 127, height: 190 },
]
const VIEWFINDER = { left: 0, top: 30, width: 286, height: 470 }
/** La photo du post s'ouvre en appareil photo, un selfie, et trois images pro s'en détachent. */
export function ShootScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_SHOOT, play, onDone, true)
  const profile = useProfile()
  const landed = useSeq(s === 2 && play, [1000, 1250, 1500])
  const photoRect = s === 0 ? { left: POST.left, top: IMG_TOP, width: POST.w, height: POST.img } : VIEWFINDER
  return (
    <motion.div initial={false} animate={{ backgroundColor: s === 1 ? '#000000' : '#f4f4f0' }} transition={{ duration: 0.5 }} className="absolute inset-0 overflow-hidden">
      <motion.div initial={false} animate={{ opacity: s === 0 ? 1 : 0, scale: s === 0 ? 1 : 0.94 }} transition={{ duration: 0.4, ease }} className="absolute inset-0">
        <PostCard foot={<Foot lit={7} plan={false} views={REPOST_VIEWS} />} />
      </motion.div>

      <motion.div initial={false} animate={{ ...photoRect, opacity: s >= 2 ? 0 : 1, scale: s >= 2 ? 1.08 : 1 }} transition={{ duration: 0.65, ease }} className="absolute overflow-hidden bg-black">
        <Img src={profile?.photo} fallback={KEVIN} className="absolute inset-0 h-full w-full object-cover" />
        <motion.div initial={false} animate={{ opacity: s === 0 ? 1 : 0 }} transition={{ duration: 0.5, delay: 0.25 }} className="absolute inset-0"><MeMedia image i={0} poster={POST_IMG} pos={IMG_POS} /></motion.div>
      </motion.div>

      <motion.div initial={false} animate={{ opacity: s === 1 ? 1 : 0, y: s === 1 ? 0 : 40 }} transition={{ duration: 0.45, ease, delay: s === 1 ? 0.4 : 0 }} className="absolute inset-x-0 bottom-0 flex h-[106px] items-center justify-center">
        <motion.span animate={s === 1 ? { scale: [1, 1, 0.82, 1] } : { scale: 1 }} transition={{ duration: 2, times: [0, 0.8, 0.88, 1] }} className="flex h-[58px] w-[58px] items-center justify-center rounded-full ring-[3px] ring-white ring-offset-2 ring-offset-black"><Camera size={22} className="text-white" /></motion.span>
      </motion.div>

      {s === 1 && play && <Gesture agent="lea" from={[-84,-280]} x={145} y={539} at={1.72} left label="Photo"/>}
      {s === 2 && SHOT_RECTS.map((r, i) => (
        <motion.div key={SHOTS3[i]} initial={{ ...VIEWFINDER, opacity: 0 }} animate={{ ...r, opacity: 1 }} transition={{ type: 'spring', stiffness: 170, damping: 20, delay: 0.25 + i * 0.25, opacity: { duration: 0.2, delay: 0.25 + i * 0.25 } }} className="absolute z-10">
          <Boom on={landed > i} className="h-full w-full rounded-2xl">
            <div className="h-full w-full overflow-hidden rounded-2xl bg-neutral-200">
              <img src={SHOTS3[i]} alt="" style={{ objectPosition: '50% 22%' }} className="h-full w-full object-cover" />
            </div>
          </Boom>
        </motion.div>
      ))}
      {s === 3 && <div className="absolute inset-0 z-20"><ShotsFrame /></div>}
      <Flash on={s === 2} />
    </motion.div>
  )
}
