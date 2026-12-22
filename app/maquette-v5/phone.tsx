'use client'

/**
 * MAQUETTE V5 : le téléphone du site (cadre, îlot, écran clair) et ce qui s'y passe pour chaque
 * fonctionnalité. Chaque scène montre le résultat, jamais un réglage. Images réelles de /formats et /demo.
 */

import { createContext, useContext, useEffect, useRef, useState, type ImgHTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useMotionPreference } from './motionPreference'
import { ArrowUp, BatteryFull, Bookmark, Check, ChevronLeft, Clapperboard, Compass, Heart, Home, Link2, Lock, MessageCircle, MousePointer2, Search, Send, Signal, Sparkles, SquarePlus } from 'lucide-react'
import { NetIcon, type Net } from '../maquette-v2/ui'
import { useProfile } from './profile'

export const ease = [0.22, 1, 0.36, 1] as const
export const KEVIN = '/founders/kevin-ig.jpg'
const INK = '#17191c'

/* ------------------------------------------------------------------ */
/* Le déroulé d'une scène                                              */
/* ------------------------------------------------------------------ */

/** La vitesse des scènes : plus de 1 les accélère (sur ordinateur, chaque scène doit tenir dans son cran de scroll). */
export const SpeedCtx = createContext(1)

/** Vrai quand la scène d'avant vient de finir à l'écran : la scène peut partir de son image de fin. Sinon elle part sur son propre contenu. */
export const ChainCtx = createContext(false)

/** Devient vrai après `ms`, ou tout de suite si la scène d'avant n'a pas été vue jusqu'au bout. */
export function useChainGo(play: boolean, ms: number) {
  const chained = useContext(ChainCtx)
  return useAfter(play, ms) || !chained
}

/**
 * Avance d'étape en étape, puis prévient quand la scène est finie.
 * `intro` : l'étape 0 n'est que l'image de fin de la scène d'avant ; on la saute si celle-ci n'a pas été vue jusqu'au bout.
 */
export function useSteps(durations: number[], play: boolean, onDone: () => void, intro = false) {
  const speed = useContext(SpeedCtx)
  const chained = useContext(ChainCtx)
  const still = useMotionPreference()
  const start = intro && !chained ? 1 : 0
  const [step, setStep] = useState(start)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    if (!play || still) return
    setStep(start)
    let i = start
    let t: ReturnType<typeof setTimeout>
    const next = () => {
      t = setTimeout(() => {
        i += 1
        if (i >= durations.length) { done.current(); return }
        setStep(i)
        next()
      }, durations[i] / speed)
    }
    next()
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, still])
  return still ? Math.max(0, durations.length - 1) : step
}

/** Devient vrai un certain temps après le début d'une étape : c'est le moment où le curseur clique. */
export function useAfter(active: boolean, ms: number) {
  const speed = useContext(SpeedCtx)
  const still = useMotionPreference()
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (still) return
    if (!active) { setOn(false); return }
    const t = setTimeout(() => setOn(true), ms / speed)
    return () => clearTimeout(t)
  }, [active, ms, speed, still])
  return still ? active : on
}

/** Une suite d'apparitions à l'intérieur d'une étape : rend le nombre d'éléments déjà montrés. */
export function useSeq(active: boolean, times: number[]) {
  const speed = useContext(SpeedCtx)
  const still = useMotionPreference()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!active || still) return
    setN(0)
    const ts = times.map((ms, i) => setTimeout(() => setN(i + 1), ms / speed))
    return () => ts.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, still])
  return still ? (active ? times.length : 0) : n
}

export const total = (d: number[]) => d.reduce((a, b) => a + b, 0)

/* ------------------------------------------------------------------ */
/* Le téléphone                                                        */
/* ------------------------------------------------------------------ */

const W = 300
const H = 620

function useScale() {
  const [s, setS] = useState(1)
  useEffect(() => {
    // Le téléphone tient toujours sous l'en-tête et les onglets, quelle que soit la hauteur d'écran.
    const f = () => {
      const w = window.innerWidth
      if (w < 1024) return setS(Math.max(0.72, Math.min(w < 640 ? 0.9 : 1, (window.innerHeight - 330) / H)))
      const room = (window.innerHeight - 200) / H
      setS(Math.max(0.82, Math.min(w >= 1280 ? 1.12 : 1, room)))
    }
    f()
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return s
}

/** Même cadre que les scènes du site : bord 7 px, liseré, rayon 39 px, écran clair. */
export function Phone({ children, scale }: { children: ReactNode; scale?: number }) {
  const auto = useScale()
  const s = scale ?? auto
  return (
    <div style={{ width: W * s, height: H * s }} className="relative mx-auto">
      <div style={{ width: W, height: H, transform: `scale(${s})`, borderColor: '#292b2c', outlineColor: '#626568', color: INK }} className="absolute left-0 top-0 origin-top-left overflow-hidden rounded-[39px] border-[7px] bg-white shadow-[0_30px_70px_rgba(0,0,0,0.55)] outline outline-1">
        <div data-screen className="relative h-full w-full overflow-hidden rounded-[31px] bg-white">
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

export function Layer({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  return (
    <motion.div key={id} initial={{ opacity: 0, y: 8, scale: 0.99 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 1.005 }} transition={{ duration: 0.32, ease }} className={`absolute inset-0 ${className}`}>
      {children}
    </motion.div>
  )
}

export function Rise({ children, delay = 0, className = '', cur }: { children: ReactNode; delay?: number; className?: string; cur?: string }) {
  return <motion.div data-cur={cur} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay }} className={className}>{children}</motion.div>
}

/**
 * Le curseur d'Empire : il va de point en point dans l'écran (repère 286 x 606) et clique à l'arrivée.
 * C'est lui qui dit « quelqu'un travaille pour toi » dans chaque scène.
 */
export function Cursor({ path, duration = 1.3, delay = 0, click = true, label = '', tone = 'empire', side = 'right' }: { path: [number, number][]; duration?: number; delay?: number; click?: boolean; label?: string; tone?: 'empire' | 'person'; side?: 'right' | 'left' }) {
  const xs = path.map((q) => q[0])
  const ys = path.map((q) => q[1])
  const glide = [0.45, 0, 0.2, 1] as const
  const move = { duration, delay, ease: glide }
  const color = tone === 'empire' ? '#dafc68' : '#3797f0'
  const end = delay + duration
  return (
    <>
      {/* La traîne : trois points qui suivent le curseur, de plus en plus pâles. */}
      {[0.06, 0.12, 0.18].map((lag, k) => (
        <motion.span key={lag} initial={{ x: xs[0] - 3, y: ys[0] - 3, opacity: 0 }} animate={{ x: xs.map((v) => v - 3), y: ys.map((v) => v - 3), opacity: [0, 0.55 - k * 0.15, 0.55 - k * 0.15, 0] }} transition={{ x: { duration, delay: delay + lag, ease: glide }, y: { duration, delay: delay + lag, ease: glide }, opacity: { duration: duration + 0.25, delay: delay + lag, times: [0, 0.12, 0.8, 1] } }} style={{ background: color, width: 8 - k * 2, height: 8 - k * 2 }} className="pointer-events-none absolute left-0 top-0 z-30 rounded-full blur-[1px]" />
      ))}
      <motion.div initial={{ x: xs[0], y: ys[0], opacity: 0 }} animate={{ x: xs, y: ys, opacity: 1 }} transition={{ x: move, y: move, opacity: { duration: 0.25, delay } }} className="pointer-events-none absolute left-0 top-0 z-30">
        <motion.span animate={{ opacity: [0.22, 0.5, 0.22], scale: [0.85, 1.15, 0.85] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} style={{ background: color }} className="absolute -left-3 -top-3 h-7 w-7 rounded-full blur-md" />
        {click && (
          <>
            <motion.span initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 0.4, 2.4], opacity: [0, 0.55, 0] }} transition={{ duration: 0.55, delay: end }} style={{ background: color }} className="absolute -left-3 -top-3 h-6 w-6 rounded-full" />
            <motion.span initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: [0.2, 3.2], opacity: [0.9, 0] }} transition={{ duration: 0.7, delay: end + 0.05, ease: 'easeOut' }} style={{ borderColor: color }} className="absolute -left-3 -top-3 h-6 w-6 rounded-full border-2" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <motion.i key={deg} initial={{ x: 0, y: 0, opacity: 0 }} animate={{ x: Math.cos((deg * Math.PI) / 180) * 17, y: Math.sin((deg * Math.PI) / 180) * 17, opacity: [0, 1, 0] }} transition={{ duration: 0.5, delay: end, ease: 'easeOut' }} style={{ background: color }} className="absolute left-0 top-0 block h-[3px] w-[3px] rounded-full" />
            ))}
          </>
        )}
        <motion.div animate={click ? { scale: [1, 0.8, 1] } : {}} transition={{ duration: 0.3, delay: end - 0.05 }} style={{ transformOrigin: '0 0' }}>
          <MousePointer2 size={20} className="fill-[#111] text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]" />
        </motion.div>
        {/* Jamais « Empire » à côté du curseur : seulement le prénom d'une personne quand c'est elle qui clique. */}
        {label && label !== 'Empire' && <span className={`absolute ${side === 'left' ? 'right-[2px]' : 'left-[15px]'} top-[17px] flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-[0_2px_6px_rgba(0,0,0,0.2)] ${tone === 'empire' ? 'bg-empire text-black' : 'bg-[#3797f0] text-white'}`}>{label}</span>}
      </motion.div>
    </>
  )
}

/**
 * Le curseur qui vise un vrai élément de l'écran, repéré par data-cur : il clique toujours sur le bon bouton,
 * au bon endroit, même quand la mise en page bouge. Il attend son délai, mesure la cible, puis part.
 */
export function Aim({ to, from = [236, 520], delay = 0, duration = 1, click = true, label = '', tone = 'empire', side = 'right', dx = 0, dy = 0 }: { to: string | string[]; from?: string | [number, number]; delay?: number; duration?: number; click?: boolean; label?: string; tone?: 'empire' | 'person'; side?: 'right' | 'left'; dx?: number; dy?: number }) {
  const probe = useRef<HTMLSpanElement>(null)
  const [path, setPath] = useState<[number, number][] | null>(null)
  useEffect(() => {
    const t = setTimeout(() => {
      const root = probe.current?.closest('[data-screen]') as HTMLElement | null
      if (!root) return
      const r = root.getBoundingClientRect()
      const k = r.width / root.offsetWidth || 1
      const at = (id: string): [number, number] | null => {
        const el = root.querySelector(`[data-cur="${id}"]`)
        if (!el) return null
        const e = el.getBoundingClientRect()
        return [(e.left + e.width / 2 - r.left) / k, (e.top + e.height / 2 - r.top) / k]
      }
      const ends = (Array.isArray(to) ? to : [to]).map(at).filter((q): q is [number, number] => !!q)
      if (!ends.length) return
      const start = typeof from === 'string' ? at(from) ?? [236, 520] : from
      setPath([start, ...ends.map((e): [number, number] => [e[0] + dx, e[1] + dy])])
    }, delay * 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <><span ref={probe} className="hidden" />{path && <Cursor path={path} duration={duration} click={click} label={label} tone={tone} side={side} />}</>
}

/** Le cadre de détection : quatre coins qui se referment sur ce qu'Empire regarde, avec son étiquette. */
export function Detect({ box, label, delay = 0, tone = 'empire' }: { box: [number, number, number, number]; label: string; delay?: number; tone?: 'empire' | 'white' }) {
  const [x, y, w, h] = box
  const c = tone === 'empire' ? '#dafc68' : '#ffffff'
  const corner = 'absolute h-3 w-3'
  return (
    <motion.div initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease, delay }} style={{ left: x, top: y, width: w, height: h }} className="pointer-events-none absolute z-20">
      <span className={`${corner} left-0 top-0 rounded-tl-md border-l-2 border-t-2`} style={{ borderColor: c }} />
      <span className={`${corner} right-0 top-0 rounded-tr-md border-r-2 border-t-2`} style={{ borderColor: c }} />
      <span className={`${corner} bottom-0 left-0 rounded-bl-md border-b-2 border-l-2`} style={{ borderColor: c }} />
      <span className={`${corner} bottom-0 right-0 rounded-br-md border-b-2 border-r-2`} style={{ borderColor: c }} />
      <motion.span initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: delay + 0.3 }} style={{ background: c }} className="absolute -top-[9px] left-2 whitespace-nowrap rounded-full px-1.5 py-[1px] text-[8.5px] font-bold text-black">{label}</motion.span>
    </motion.div>
  )
}

/** Un reflet qui traverse ce qu'Empire est en train de fabriquer. */
export function Shimmer({ delay = 0, repeat = 0 }: { delay?: number; repeat?: number }) {
  return <motion.span aria-hidden initial={{ x: '-120%' }} animate={{ x: '220%' }} transition={{ duration: 1.1, delay, repeat, repeatDelay: 0.5, ease: 'easeInOut' }} className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
}

/** Trois points qui pulsent : quelqu'un écrit. */
export function Dots({ className = 'bg-neutral-400' }: { className?: string }) {
  return <span className="flex items-center gap-[3px]">{[0, 1, 2].map((k) => <motion.i key={k} animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.15 }} className={`block h-[5px] w-[5px] rounded-full ${className}`} />)}</span>
}

/** Plusieurs curseurs qui partent du même point vers plusieurs cibles : les agents d'Empire travaillent en même temps. */
export function Swarm({ from, to, duration = 1.1, delay = 0, stagger = 0.16, click = true, label = true }: { from: [number, number]; to: [number, number][]; duration?: number; delay?: number; stagger?: number; click?: boolean; label?: boolean }) {
  return <>{to.map((p, i) => <Cursor key={i} path={[from, p]} duration={duration} delay={delay + i * stagger} click={click} label={label && i === to.length - 1 ? 'Empire' : ''} side="left" />)}</>
}

/** Un nombre qui monte jusqu'à sa valeur, en français. */
export function Count({ to, ms = 1100, delay = 0 }: { to: number; ms?: number; delay?: number }) {
  const from = Math.round(to * 0.6)
  const ref = useRef<HTMLSpanElement>(null)
  const still = useMotionPreference()
  const format = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (still) { el.textContent = format(to); return }
    let raf = 0
    el.textContent = format(from)
    const t = setTimeout(() => {
      const t0 = performance.now()
      const tick = (now: number) => {
        const q = Math.min(1, (now - t0) / ms)
        const next = format(Math.round(from + (to - from) * (1 - Math.pow(1 - q, 3))))
        if (el.textContent !== next) el.textContent = next
        if (q < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => { clearTimeout(t); cancelAnimationFrame(raf) }
    // La mise en forme est fixe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, from, ms, delay, still])
  return <span ref={ref}>{format(from)}</span>
}

/** Un texte qui se tape, lettre par lettre. */
export function Typed({ text, speed = 20, delay = 0 }: { text: string; speed?: number; delay?: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    setN(0)
    let i = 0
    let iv: ReturnType<typeof setInterval>
    const t = setTimeout(() => {
      iv = setInterval(() => { i += 1; setN(i); if (i >= text.length) clearInterval(iv) }, speed)
    }, delay)
    return () => { clearTimeout(t); clearInterval(iv) }
  }, [text, speed, delay])
  return <>{text.slice(0, n)}{n < text.length && <span className="ml-px inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-current" />}</>
}

/** Une vidéo plein écran, muette, en boucle. */
export function Clip({ src, poster, className = 'absolute inset-0 h-full w-full object-cover' }: { src: string; poster?: string; className?: string }) {
  // Tant que la vidéo n'a pas sa première image, un chargement animé au lieu d'un écran noir.
  const [ready, setReady] = useState(false)
  return (
    <>
      {!ready && <MediaLoading />}
      <video src={src} poster={poster} autoPlay muted loop playsInline onLoadedData={() => setReady(true)} className={className} />
    </>
  )
}

/** Un écran qui charge : un dégradé qui passe, le logo qui tourne, et le temps écoulé. */
export function MediaLoading() {
  const [s, setS] = useState(0)
  useEffect(() => { const id = setInterval(() => setS((x) => x + 1), 1000); return () => clearInterval(id) }, [])
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-hidden bg-gradient-to-b from-[#1a1a1d] to-[#0e0e10]">
      <motion.span className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" animate={{ x: ['-100%', '250%'] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }} />
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#dafc68] border-t-transparent" />
      <span className="text-[10px] font-semibold text-white/60">Chargement de l’exemple · {Math.max(1, 3 - s)} seconde{3 - s > 1 ? 's' : ''}</span>
    </div>
  )
}

/** La notification qui tombe en haut de l'écran : c'est elle qui dit « c'est fait ». */
export function Notif({ show, title, body }: { show: boolean; title: string; body: string }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -80, opacity: 0 }} transition={{ duration: 0.55, ease }} className="absolute inset-x-2 top-9 z-30 flex items-center gap-2.5 rounded-[18px] bg-white/95 p-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.22)] ring-1 ring-black/5 backdrop-blur">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#111] text-[15px] font-black text-empire">E</span>
          <span className="min-w-0"><span className="block truncate text-[12px] font-semibold">{title}</span><span className="block truncate text-[11px] text-neutral-500">{body}</span></span>
          <span className="ml-auto self-start text-[9px] text-neutral-400">maint.</span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Pill({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold ${dark ? 'bg-black/75 text-white backdrop-blur' : 'bg-empire text-black'}`}>{children}</span>
}

const SKIN = ['#f3cfb0', '#e2b089', '#c68e62', '#8e5c3c']
const HAIR = ['#2a1b12', '#5b3a21', '#b57a3a', '#141414', '#d8b160']
const BACK = ['#dbe7ff', '#ffe7a8', '#ffd3e2', '#d3f5df', '#e8dcff', '#ffdcc7']
const SHIRT = ['#1f2937', '#2563eb', '#be123c', '#047857', '#7c3aed', '#f5f5f4']
/** Un portrait dessiné, différent pour chaque nom : aucun vrai visage pour un compte inventé. */
function Face({ name, size }: { name: string; size: number }) {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const skin = SKIN[h % 4], hair = HAIR[(h >> 3) % 5], back = BACK[(h >> 6) % 6], shirt = SHIRT[(h >> 9) % 6]
  const long = (h >> 12) % 2 === 0
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="shrink-0 rounded-full">
      <rect width="40" height="40" fill={back} />
      {long && <path d="M9 21c0-10 5-15 11-15s11 5 11 15v12H9z" fill={hair} />}
      <path d="M5 40c0-8 6-12 15-12s15 4 15 12z" fill={shirt} />
      <rect x="17" y="23" width="6" height="7" rx="2" fill={skin} />
      <circle cx="20" cy="18" r="8" fill={skin} />
      <path d={long ? 'M12 17c0-6 3-9 8-9s8 3 8 9c-3-1-5-3-6-5-2 3-6 4-10 5z' : 'M12 16c0-5 3-8 8-8s8 3 8 8c-2-2-5-3-8-3s-6 1-8 3z'} fill={hair} />
    </svg>
  )
}

/** Les comptes inventés de la maquette ont une photo de personne qui n'existe pas (public/maquette-v5/people). */
const PEOPLE = ['marie', 'theo', 'ines', 'paul', 'lea', 'marc', 'sarah', 'hugo', 'createur']
export function Avatar({ name, src, size = 28, fallback }: { name: string; src?: string | null; size?: number; fallback?: string }) {
  // Une photo de profil qui ne charge plus (lien expiré) retombe sur l'exemple, sinon sur un portrait dessiné.
  const [broken, setBroken] = useState(false)
  const who = name.toLowerCase().split(/[^a-zà-ÿ]/)[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const stock = fallback ?? (PEOPLE.includes(who) ? `/maquette-v5/people/${who}.jpg` : undefined)
  const photo = (!broken && src) || stock
  if (photo) return <img src={photo} alt="" onError={() => setBroken(true)} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover" />
  return <Face name={name} size={size} />
}

/** Une image du compte du visiteur : si elle ne charge pas, l'image d'exemple prend sa place. */
export function Img({ src, fallback, alt = '', ...rest }: { src?: string | null; fallback: string } & Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'>) {
  const [broken, setBroken] = useState(false)
  return <img {...rest} alt={alt} src={(!broken && src) || fallback} onError={() => setBroken(true)} />
}

export function DmHeader({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-neutral-200 px-3 pb-2.5 pt-10">
      <ChevronLeft size={18} />
      <Avatar name={name} size={26} />
      <div><p className="text-[12.5px] font-semibold leading-none">{name}</p><p className="mt-0.5 text-[9.5px] text-neutral-500">En ligne</p></div>
    </div>
  )
}

function DmInput() {
  return <div className="mx-3 mb-3 flex items-center rounded-full border border-neutral-300 px-4 py-2.5 text-[11.5px] text-neutral-400">Ton message…</div>
}

export function Bubble({ me = false, children, delay = 0 }: { me?: boolean; children: ReactNode; delay?: number }) {
  return (
    <Rise delay={delay} className={`max-w-[80%] rounded-[20px] px-3.5 py-2.5 text-[12.5px] leading-snug ${me ? 'ml-auto rounded-br-md bg-[#3797f0] text-white' : 'rounded-bl-md bg-[#efefef]'}`}>
      {children}
    </Rise>
  )
}

export function Full({ src, pos = 'center' }: { src: string; pos?: string }) {
  return <img src={src} alt="" draggable={false} style={{ objectPosition: pos }} className="absolute inset-0 h-full w-full object-cover" />
}

/** Un reel 9:16 entier, comme dans l'app Instagram : la vidéo en haut, la barre d'onglets dessous. */
export function Reel({ src, video, children }: { src: string; video?: string; children?: ReactNode }) {
  // L'onglet profil, en bas : la photo du visiteur s'il a donné son @.
  const profile = useProfile()
  return (
    <div className="absolute inset-0 bg-black">
      <div className="absolute inset-x-0 top-[30px] aspect-[9/16] overflow-hidden">
        {video
          ? <Clip src={video} poster={src} className="h-full w-full object-cover" />
          : <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />}
        {children}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-[68px] items-start justify-around px-6 pt-3.5 text-white">
        <Home size={19} /><Search size={19} /><SquarePlus size={19} /><Clapperboard size={19} /><Img src={profile?.photo} fallback={KEVIN} className="h-[20px] w-[20px] rounded-full object-cover" />
      </div>
    </div>
  )
}

/** Un écran de l'app Empire, dans le crème de l'assistant du site. */
export function AppScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 bg-[#f4f4f0] px-3.5 pt-11">
      <div className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#111] text-[11px] font-black text-empire">E</span><p className="text-[16px] font-bold tracking-tight">{title}</p></div>
      <div className="mt-4 space-y-2">{children}</div>
    </div>
  )
}

export const card = 'rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.04]'

export type SceneProps = { play: boolean; onDone: () => void }

/* ------------------------------------------------------------------ */
/* Abonnés en clients                                                  */
/* ------------------------------------------------------------------ */

const HELLO = 'Salut Marie, merci pour le follow ! Tu es là pour quoi : du contenu gratuit, créer du contenu pour ta boîte, ou autre chose ? Tiens-moi au courant.'
export const D_WELCOME = [1900, 4400, 2500, 3000]
export function WelcomeScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_WELCOME, play, onDone)
  // Avec son compte : c'est depuis chez lui que le bonjour part, photo et @ à l'appui.
  const profile = useProfile()
  const [sent, setSent] = useState(false)
  // Empire tape le message dans le champ, puis l'envoie.
  useEffect(() => { if (s !== 1) return; const t = setTimeout(() => setSent(true), 3300); return () => clearTimeout(t) }, [s])
  const typing = s === 1 && !sent
  const typed1 = useAfter(s === 1, 1300)
  const typed2 = useAfter(s === 1, 2400)
  return (
    <>
      <AnimatePresence initial={false}>
        {s === 0 ? (
          <Layer id="activity" className="bg-white px-4 pt-11">
            <p className="text-[18px] font-bold tracking-tight">Notifications</p>
            <p className="mt-4 text-[11px] font-semibold text-neutral-500">Aujourd’hui</p>
            <div className="mt-3 space-y-4">
              <Rise delay={0.35} className="flex items-center gap-3"><Avatar name="marie" size={38} /><p className="text-[12.5px] leading-snug"><b>marie.guibaud</b> a commencé à te suivre. <span className="text-neutral-400">à l’instant</span></p></Rise>
              <div className="flex items-center gap-3 opacity-35"><Avatar name="paul" size={38} /><p className="text-[12.5px]"><b>paul.dev</b> a aimé ton reel. <span className="text-neutral-400">2 h</span></p></div>
              <div className="flex items-center gap-3 opacity-35"><Avatar name="ines" size={38} /><p className="text-[12.5px]"><b>ines.rh</b> a commenté : « top » <span className="text-neutral-400">5 h</span></p></div>
            </div>
          </Layer>
        ) : (
          <Layer id="dm" className="flex flex-col bg-white">
            <DmHeader name="marie.guibaud" />
            <div className="flex flex-1 flex-col justify-end gap-2 p-3">
              {(sent || s >= 2) && <Bubble me>{HELLO}</Bubble>}
              {(sent || s >= 2) && (
                <Rise delay={0.4} className="flex items-center justify-end gap-1.5 text-right text-[10px] text-neutral-400">
                  {profile?.photo && <img src={profile.photo} alt="" className="h-4 w-4 rounded-full object-cover" />}
                  <span>{profile ? `Envoyé depuis @${profile.handle} par Empire, à chaque nouvel abonné` : 'Envoyé par Empire à chaque nouvel abonné'}</span>
                </Rise>
              )}
              {s >= 2 && <Bubble delay={0.25}>Un projet, je lance mon cabinet en janvier</Bubble>}
            </div>
            {typing && <Rise className="mx-4 mb-1.5 text-[10px] font-semibold text-neutral-500">Empire écrit ton message d’accueil…</Rise>}
            <div data-cur="hello-input" className={`mx-3 mb-3 flex items-end gap-2 rounded-[22px] border px-3.5 py-2 text-[12px] leading-snug transition-colors ${typing ? 'border-[#3797f0]' : 'border-neutral-300'}`}>
              <p className="min-h-[20px] flex-1 py-0.5">{typing ? <Typed text={HELLO} speed={18} delay={1150} /> : <span className="text-neutral-400">Ton message…</span>}</p>
              <span data-cur="hello-send" className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${typing ? 'bg-[#3797f0] text-white' : 'bg-neutral-100 text-neutral-300'}`}><ArrowUp size={15} /></span>
            </div>
            {s === 1 && !typed1 && <Aim to="hello-input" from={[150, 330]} delay={0.2} duration={0.8} dx={70} />}
            {typing && typed2 && <Aim to="hello-send" from={[150, 420]} side="left" duration={0.8} />}
          </Layer>
        )}
      </AnimatePresence>
      <Notif show={s === 3} title="Lead rangé · Marie Guibaud" body="Projet en janvier · à rappeler" />
    </>
  )
}


/* ------------------------------------------------------------------ */
/* La fin de chaque scène : un gros chiffre qui reste                   */
/* ------------------------------------------------------------------ */

/**
 * Le dernier écran de chaque scène : le résultat en très gros, qui reste affiché.
 * `to` fait monter le chiffre (« 2,4 M » s'écrit en `value`). `children` : une image ou une vignette au-dessus, optionnelle.
 */
export function Finale({ to, value, unit, sub, children, dark = true }: { to?: number; value?: string; unit?: string; sub?: string; children?: ReactNode; dark?: boolean }) {
  return (
    <Layer id="finale" className={`flex flex-col items-center justify-center px-6 text-center ${dark ? 'bg-[#0b0b0c] text-white' : 'bg-white'}`}>
      {children && <div className="mb-6">{children}</div>}
      <motion.p initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease, delay: 0.1 }} className="text-[64px] font-semibold leading-[0.95] tracking-[-0.05em] text-[#dafc68]">
        {to !== undefined ? <Count to={to} ms={1200} delay={150} /> : value}
      </motion.p>
      {unit && <Rise delay={0.35} className="mt-2 text-[22px] font-semibold tracking-tight">{unit}</Rise>}
      {sub && <Rise delay={0.6} className={`mt-3 text-[12.5px] leading-snug ${dark ? 'text-white/55' : 'text-neutral-500'}`}>{sub}</Rise>}
    </Layer>
  )
}
