'use client'

/**
 * Les 6 animations qui manquaient à la page /tarifs (Kevin, 17 décembre 2026 : « fait ça ») :
 * Envoie tes idées, Contenus en cascade, Réaction automatique, Écran de fin « Abonne-toi », Clipping par ton équipe,
 * Live chaque semaine. Même écran que les autres scènes (simple1, simple2, simple3), même rythme en étapes.
 * Chaque scène montre ce que la fonctionnalité fait vraiment dans l'app (src/data/productUpdates.ts côté app) :
 * pas de chiffre inventé sur les résultats, les vues de l'équipe sont celles de la scène des reels d'essai.
 */

import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarCheck, Check, Link2, Mic, Radio, RotateCw, Send, Scan, UserPlus } from 'lucide-react'
import { Avatar, Clip, card, ease, useAfter, useSeq, useSteps, type SceneProps } from './phone'
import { NetDot } from './scenes2'

const A = '/maquette-v5'
const CREAM = '#f4f4f0'
const POP = { type: 'spring', stiffness: 320, damping: 20 } as const
const fr = (n: number) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')

function Head({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="absolute inset-x-0 top-[40px] px-4 text-center">
      <p className="text-[15px] font-semibold tracking-tight text-neutral-900">{children}</p>
      {sub && <p className="mt-0.5 text-[11px] text-neutral-500">{sub}</p>}
    </div>
  )
}

function Show({ on, children, className = '', delay = 0, y = 14 }: { on: boolean; children: ReactNode; className?: string; delay?: number; y?: number }) {
  return (
    <AnimatePresence>
      {on && (
        <motion.div initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ ...POP, delay }} className={className}>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Badge({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full bg-empire px-2.5 py-1 text-[11px] font-bold text-black shadow-[0_4px_14px_rgba(0,0,0,0.12)] ${className}`}>{children}</span>
}

/* ------------------------------------------------------------------ */
/* Envoie tes idées à Empire                                           */
/* ------------------------------------------------------------------ */

const SENT = [
  { icon: Link2, kind: 'Lien vers un Reel', title: 'Squeezie a mis 700 000 € dans une vidéo', img: `${A}/squeezie-reel.jpg` },
  { icon: Mic, kind: 'Un vocal', title: 'Ce que mes clients me demandent le plus', img: null },
  { icon: Scan, kind: 'Capture d’écran', title: 'Pourquoi LEGO a failli couler', img: A + '/t-lego.jpg' },
]

function Wave() {
  return (
    <span className="flex h-5 items-center gap-[2px]">
      {[6, 12, 8, 16, 10, 14, 6, 12, 9, 15, 7, 11].map((h, i) => (
        <motion.i key={i} animate={{ height: [h * 0.5, h, h * 0.5] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.06 }} className="block w-[2.5px] rounded-full bg-white/90" />
      ))}
    </span>
  )
}

/** Il envoie un reel, un vocal, une note au bot ; chacun devient une carte dans ses idées. */
export const D_SEND = [700, 3400, 3000]
export function SendIdeasScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_SEND, play, onDone)
  const n = useSeq(play && s === 1, [200, 1300, 2400])
  const board = s >= 2
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: CREAM }}>
      <div className="absolute inset-x-0 top-0 flex h-[74px] items-end gap-2 bg-white px-4 pb-2.5 shadow-[0_1px_0_rgba(0,0,0,0.06)]">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111] text-[13px] font-extrabold text-empire">E</span>
        <div><p className="text-[13px] font-semibold leading-tight">Empire</p><p className="text-[10.5px] text-neutral-500">Mes idées</p></div>
      </div>
      <motion.div initial={false} animate={{ opacity: board ? 0 : 1, y: board ? -30 : 0 }} transition={{ duration: 0.45, ease }} className="absolute inset-x-3 top-[90px] flex flex-col items-end gap-2">
        <Show on={n >= 1 || s > 1} className="w-[190px] overflow-hidden rounded-2xl rounded-br-md bg-[#2aabee] p-1.5 text-white">
          <img src={SENT[0].img!} alt="" className="h-[120px] w-full rounded-xl object-cover object-top" />
          <p className="px-1 pt-1 text-[10.5px] opacity-90">instagram.com/reel/…</p>
        </Show>
        <Show on={n >= 2 || s > 1} className="flex items-center gap-2 rounded-2xl rounded-br-md bg-[#2aabee] px-3 py-2 text-white">
          <Mic size={14} /><Wave /><span className="text-[10.5px] tabular-nums opacity-90">0:12</span>
        </Show>
        <Show on={n >= 3 || s > 1} className="max-w-[210px] rounded-2xl rounded-br-md bg-[#2aabee] px-3 py-2 text-[12px] leading-snug text-white">
          <img alt="" src={SENT[2].img!} className="mb-1 h-12 w-full rounded-md object-cover" />
          Capture d’écran · LEGO
        </Show>
        <Show on={n >= 3 || s > 1} delay={0.5} className="self-start rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[11.5px] text-neutral-800 shadow-sm">
          C’est dans tes idées ✓
        </Show>
      </motion.div>
      <AnimatePresence>
        {board && (
          <motion.div initial={{ y: 420 }} animate={{ y: 0 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 22 }} className="absolute inset-x-0 bottom-0 top-[96px] rounded-t-3xl bg-white px-3 pt-4 shadow-[0_-10px_40px_rgba(0,0,0,0.12)]">
            <p className="px-1 text-[14px] font-semibold">Tes idées</p>
            <p className="px-1 text-[10.5px] text-neutral-500">Tout ce que tu envoies arrive ici</p>
            <div className="mt-3 flex flex-col gap-2">
              {SENT.map((x, i) => (
                <motion.div key={x.title} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ ...POP, delay: 0.3 + i * 0.18 }} className={`${card} flex items-center gap-2.5 p-2.5`}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f1f1ec]">{x.img ? <img src={x.img} alt="" className="h-full w-full object-cover" /> : <x.icon size={16} />}</span>
                  <span className="min-w-0"><span className="block text-[10px] font-semibold uppercase tracking-wide text-neutral-400">{x.kind}</span><span className="block truncate text-[12px] font-semibold">{x.title}</span></span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Contenus en cascade                                                 */
/* ------------------------------------------------------------------ */

const CASCADE_TEXT = 'Personne ne commence légitime. On le devient en publiant, une vidéo après l’autre.'
function Typing({ text, run }: { text: string; run: boolean }) {
  const words = text.split(' ')
  const n = useSeq(run, words.map((_, i) => 150 + i * 120))
  return <>{words.slice(0, run ? n : words.length).join(' ')}{run && n < words.length && <span className="ml-0.5 inline-block h-3 w-[2px] translate-y-0.5 animate-pulse bg-neutral-900" />}</>
}

/** Sa vidéo devient un post LinkedIn ; puis un post écrit devient une vidéo sous-titrée. */
export const D_CASCADE = [700, 3600, 3400]
export function CascadeFlowScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_CASCADE, play, onDone)
  const back = s >= 2
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: CREAM }}>
      <Head sub={back ? 'Ton post devient une vidéo' : 'Ta vidéo devient un post'}>{back ? 'Et l’inverse' : 'Contenus en cascade'}</Head>
      <AnimatePresence mode="wait">
        {!back ? (
          <motion.div key="to-post" exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.35 }} className="absolute inset-0">
            <div className="absolute left-1/2 top-[92px] h-[170px] w-[96px] -translate-x-1/2 overflow-hidden rounded-xl bg-black shadow-[0_12px_30px_rgba(0,0,0,0.25)] ring-2 ring-white">
              <Clip src={`${A}/vsl-c1.mp4`} poster={`${A}/vsl-c1.jpg`} />
            </div>
            <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: s >= 1 ? 1 : 0 }} transition={{ duration: 0.4 }} className="absolute left-[142px] top-[268px] h-[20px] w-[3px] origin-top rounded bg-empire" />
            <Show on={s >= 1} delay={0.3} className={`${card} absolute inset-x-3 top-[296px] overflow-hidden`}>
              <p className="flex items-center gap-2 px-3 pt-3 text-[12px] font-semibold"><Avatar name="Toi" src={`${A}/vsl-c1.jpg`} size={24} />Toi<span className="ml-auto"><NetDot n="linkedin" size={18} /></span></p>
              <p className="h-[72px] px-3 py-2 text-[12px] leading-snug"><Typing text={CASCADE_TEXT} run={s === 1} /></p>
              <p className="flex items-center gap-1.5 border-t border-black/[0.05] px-3 py-2 text-[11px] font-semibold text-[#0a66c2]"><Check size={12} /> Prêt à publier</p>
            </Show>
          </motion.div>
        ) : (
          <motion.div key="to-video" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="absolute inset-0">
            <div className={`${card} absolute inset-x-3 top-[92px] p-3`}>
              <p className="flex items-center gap-2 text-[12px] font-semibold"><Avatar name="Toi" src={`${A}/vsl-c2.jpg`} size={22} />Toi<span className="ml-auto"><NetDot n="linkedin" size={16} /></span></p>
              <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-snug text-neutral-700">{CASCADE_TEXT}</p>
            </div>
            <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.4, delay: 0.3 }} className="absolute left-[142px] top-[186px] h-[20px] w-[3px] origin-top rounded bg-empire" />
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...POP, delay: 0.6 }} className="absolute left-[50px] top-[214px] h-[330px] w-[186px] overflow-hidden rounded-2xl bg-black shadow-[0_18px_40px_rgba(0,0,0,0.3)]">
              <Clip src={`${A}/vsl-c2.mp4`} poster={`${A}/vsl-c2.jpg`} />
              <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">Ton post, en vidéo</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Réaction automatique                                                */
/* ------------------------------------------------------------------ */

const TAKES = [
  { label: 'Tu regardes l’écran', img: `${A}/vsl-c3.jpg` },
  { label: 'Intro « Écoute ça »', img: `${A}/vsl-c1.jpg` },
  { label: 'Fin « Dis-moi en commentaire »', img: `${A}/vsl-c2.jpg` },
]

function Toggle({ on, title, sub }: { on: boolean; title: string; sub: string }) {
  return (
    <div className={`${card} flex items-center gap-3 p-3`}>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition duration-300 ${on ? 'bg-empire' : 'bg-[#f1f1ec] text-neutral-400'}`}><RotateCw size={17} /></span>
      <div className="min-w-0"><p className="text-[12.5px] font-semibold leading-tight">{title}</p><p className="text-[10.5px] text-neutral-500">{sub}</p></div>
      <span className={`ml-auto flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[2px] transition duration-300 ${on ? 'bg-[#111]' : 'bg-neutral-300'}`}><motion.i animate={{ x: on ? 16 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="block h-[18px] w-[18px] rounded-full bg-white shadow" /></span>
    </div>
  )
}

/** Ses prises filmées une fois, un reel viral, « Auto » : la réaction se monte toute seule et part au calendrier. */
export const D_AUTOREAC = [700, 2800, 2600, 3600]
export function AutoReactionScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_AUTOREAC, play, onDone)
  const auto = useAfter(play && s === 2, 1100) || s >= 3
  const cal = useAfter(play && s === 3, 1800)
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: CREAM }}>
      <AnimatePresence mode="wait">
        {s < 3 ? (
          <motion.div key="setup" exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0">
            <Head sub="Une seule fois, avec la caméra d’Empire">Tes prises</Head>
            <div className="absolute inset-x-3 top-[96px] grid grid-cols-3 gap-1.5">
              {TAKES.map((t, i) => (
                <motion.div key={t.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: s >= 1 ? 1 : 0, y: s >= 1 ? 0 : 16 }} transition={{ ...POP, delay: i * 0.25 }}>
                  <div className="relative aspect-[9/14] overflow-hidden rounded-xl ring-1 ring-black/10">
                    <img src={t.img} alt="" className="h-full w-full object-cover" />
                    <span className="absolute right-1 top-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-empire text-black"><Check size={11} strokeWidth={3} /></span>
                  </div>
                  <p className="mt-1 text-center text-[9.5px] font-semibold leading-tight text-neutral-700">{t.label}</p>
                </motion.div>
              ))}
            </div>
            <Show on={s >= 2} className="absolute inset-x-3 top-[300px] flex flex-col gap-2">
              <div className={`${card} flex items-center gap-2.5 p-2.5`}>
                <span className="relative h-[64px] w-[40px] shrink-0 overflow-hidden rounded-lg bg-black"><Clip src={`${A}/reac-lego-raw.mp4`} poster={`${A}/reac-lego.jpg`} /></span>
                <span className="min-w-0"><span className="block text-[10px] font-semibold uppercase tracking-wide text-neutral-400">Réagir</span><span className="block text-[12px] font-semibold leading-snug">LEGO a failli faire faillite</span></span>
              </div>
              <Toggle on={auto} title="Auto" sub="Empire monte la réaction tout seul" />
            </Show>
          </motion.div>
        ) : (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease }} className="absolute inset-0 bg-black">
            <Clip src={`${A}/reac-lego.mp4`} poster={`${A}/reac-lego.jpg`} />
            <span className="absolute left-1/2 top-[40px] -translate-x-1/2"><Badge><RotateCw size={12} /> Montée toute seule</Badge></span>
            <Show on={cal} className="absolute inset-x-3 bottom-4">
              <div className={`${card} flex items-center gap-2.5 p-2.5`}>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-empire"><CalendarCheck size={16} /></span>
                <span className="text-[12px] font-semibold">Dans ton calendrier</span>
              </div>
            </Show>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * Accueil du site, juste après « Cloner » (Kevin, 17 décembre 2026 : « ajouter votre visage en train de regarder
 * automatiquement sur des vidéos virales, filmer une fois et soyez présent sur toutes les vidéos »). Il se filme une
 * fois en regardant son téléphone, puis sa tête se pose en haut de 3 vidéos virales l'une après l'autre, sans refilmer.
 */
const VIRALS = [
  { src: `${A}/squeezie.mp4`, poster: `${A}/squeezie-raw.jpg` },
  { src: `${A}/copie-source.mp4`, poster: '/demo/leadmagnet-source-20261104.jpg' },
  { src: `${A}/clone-flamant.mp4`, poster: `${A}/clone-flamant-avant.jpg` },
]
/** Sa tête qui regarde, sans parler : le haut de la vraie réaction LEGO (le bas de la vidéo est le reel). */
function WatchingFace() {
  return (
    <div className="relative w-full overflow-hidden bg-black" style={{ aspectRatio: '9 / 5.2' }}>
      <video src={`${A}/reac-lego-raw.mp4`} poster={`${A}/kevin-reac.jpg`} autoPlay muted loop playsInline className="absolute inset-x-0 top-0 w-full" style={{ aspectRatio: '9 / 16' }} />
    </div>
  )
}
export const D_AUTOREAC_HOME = [3800, 3000, 2600, 2600, 3000]
/** Le chrono de la prise : 0:00 à 2:00 en accéléré, puis « Prise enregistrée ». */
function RecTimer({ run }: { run: boolean }) {
  const [sec, setSec] = useState(0)
  useEffect(() => {
    if (!run) return
    setSec(0)
    const t0 = Date.now()
    const id = setInterval(() => { const n = Math.min(120, Math.round(((Date.now() - t0) / 1800) * 120)); setSec(n); if (n >= 120) clearInterval(id) }, 50)
    return () => clearInterval(id)
  }, [run])
  const saved = sec >= 120
  return saved
    ? <span className="inline-flex items-center gap-1 rounded-full bg-empire px-2 py-0.5 text-[10.5px] font-bold text-black"><Check size={11} strokeWidth={3} />Prise enregistrée</span>
    : <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] font-semibold text-white"><motion.span className="h-2 w-2 rounded-full bg-red-500" animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1, repeat: Infinity }} />REC {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</span>
}
export function AutoReactHomeScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_AUTOREAC_HOME, play, onDone)
  const split = s >= 1
  const v = Math.min(2, Math.max(0, s - 1))
  const done = s >= 4
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0b0c] text-white">
      <div className={`absolute inset-0 flex flex-col ${split ? 'justify-start' : 'justify-center'}`}>
        <motion.div layout transition={{ duration: 0.7, ease }} className={split ? 'relative z-10 border-b-2 border-empire' : 'relative z-10 mx-3 overflow-hidden rounded-2xl ring-2 ring-empire'}>
          {/* Chaque nouvelle vidéo : la même prise se repose dessus (petit rebond). */}
          <WatchingFace />
          {split && <motion.span key={v} aria-hidden initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.9 }} className="absolute inset-0 bg-empire/40" />}
          <span className={`absolute left-2 ${split ? 'bottom-2' : 'top-2'}`}>{split ? <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10.5px] font-semibold text-white"><Check size={11} className="text-empire" strokeWidth={3} />Ta prise enregistrée, la même</span> : <RecTimer run={play && s === 0} />}</span>
        </motion.div>
        {split && (
          <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="relative flex-1 overflow-hidden">
            <AnimatePresence initial={false}>
              <motion.div key={v} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-20%', opacity: 0 }} transition={{ duration: 0.55, ease }} className="absolute inset-0">
                <Clip src={VIRALS[v].src} poster={VIRALS[v].poster} />
                <span className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[10.5px] font-semibold text-white">Vidéo virale d’Internet n°{v + 1}</span>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </div>
      <Show on={!split} className="absolute inset-x-0 bottom-[64px] px-5 text-center">
        <p className="text-[17px] font-semibold leading-snug tracking-tight">Tu te filmes une seule fois</p>
        <p className="mt-1 text-[12px] text-white/70">2 minutes, en regardant ton téléphone</p>
      </Show>
      <Show on={!split} className="absolute inset-x-0 top-[44px] text-center">
        <p className="text-[12px] font-semibold text-white/80">Étape 1 : ta prise</p>
      </Show>
      <AnimatePresence mode="wait">
        {split && !done && (
          <motion.div key={v} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={POP} className="absolute inset-x-0 bottom-5 z-20 flex justify-center">
            <Badge className="whitespace-nowrap"><RotateCw size={12} /> Ta prise posée dessus, sans refilmer</Badge>
          </motion.div>
        )}
      </AnimatePresence>
      <Show on={done} className="absolute inset-x-3 bottom-4 z-20">
        <div className={`${card} flex items-center gap-2.5 p-2.5 text-black`}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-empire"><CalendarCheck size={16} /></span>
          <span className="min-w-0"><span className="block text-[12px] font-semibold">Une prise, toutes les vidéos virales</span><span className="block text-[10.5px] text-neutral-500">Chaque réaction montée et rangée dans ton calendrier</span></span>
        </div>
      </Show>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Écran de fin « Abonne-toi »                                         */
/* ------------------------------------------------------------------ */

/** Les 5 dernières secondes du reel : sa photo, son nom, sa couleur, « Abonne-toi », puis « Abonné ». */
export const D_ENDSUB = [700, 2400, 2000, 2400]
export function EndSubscribeScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_ENDSUB, play, onDone)
  const end = s >= 2
  const done = useAfter(play && s === 3, 700) || false
  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <Clip src={`${A}/vsl-c3.mp4`} poster={`${A}/vsl-c3.jpg`} />
      <div className="absolute inset-x-3 bottom-5 h-1 overflow-hidden rounded-full bg-white/25">
        <motion.div initial={{ width: '10%' }} animate={{ width: s >= 1 ? '100%' : '10%' }} transition={{ duration: s >= 1 ? 4.2 : 0, ease: 'linear' }} className="h-full bg-white" />
      </div>
      <Show on={s >= 1 && !end} className="absolute inset-x-0 top-[44px] flex justify-center">
        <span className="whitespace-nowrap rounded-full bg-black/60 px-2.5 py-1 text-[10.5px] font-semibold text-white">Les 5 dernières secondes</span>
      </Show>
      <AnimatePresence>
        {end && (
          <motion.div initial={{ opacity: 0, y: 40, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }} className="absolute inset-x-5 top-[44%] rounded-2xl bg-white p-3.5 text-center shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
            <span className="mx-auto block w-fit rounded-full p-[3px]" style={{ background: '#ff2d55' }}><Avatar name="Toi" src={`${A}/vsl-c3.jpg`} size={46} /></span>
            <p className="mt-1.5 text-[13px] font-semibold text-neutral-900">Ton nom</p>
            <p className="text-[10.5px] text-neutral-500">pour ne rien rater</p>
            <motion.span initial={false} animate={{ backgroundColor: done ? '#e5e5e5' : '#ff2d55', color: done ? '#111' : '#fff' }} className="mt-2.5 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-bold">
              {done ? <><Check size={13} strokeWidth={3} /> Abonné</> : <><UserPlus size={13} /> Abonne-toi</>}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Clipping par ton équipe                                             */
/* ------------------------------------------------------------------ */

/** Mêmes personnes et mêmes vues que la scène des reels d'essai (simple2, TEAM). */
const TEAM = [
  { who: 'Marie', role: 'Associée', net: 'linkedin', views: 14200 },
  { who: 'Théo', role: 'Sales', net: 'instagram', views: 12600 },
  { who: 'Inès', role: 'Marketing', net: 'tiktok', views: 10247 },
] as const

/** Son post part chez son équipe, qui le republie toute seule sur ses comptes. */
export const D_CLIPPING = [700, 3400, 2600]
export function ClippingScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_CLIPPING, play, onDone)
  const n = useSeq(play && s === 1, [300, 1200, 2100])
  const shown = s >= 2 ? 3 : n
  const sum = TEAM.slice(0, shown).reduce((a, t) => a + t.views, 0)
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: CREAM }}>
      <Head sub="Tout seul, via l’API Empire">Ton équipe repartage</Head>
      <div className={`${card} absolute inset-x-3 top-[92px] flex items-center gap-2.5 p-2.5`}>
        <span className="relative h-[76px] w-[46px] shrink-0 overflow-hidden rounded-lg bg-black"><img src={`${A}/vsl-c1.jpg`} alt="" className="h-full w-full object-cover" /></span>
        <span className="min-w-0"><span className="block text-[10px] font-semibold uppercase tracking-wide text-neutral-400">Ton reel</span><span className="block text-[12px] font-semibold leading-snug">Personne ne commence légitime</span></span>
        <Send size={15} className="ml-auto shrink-0 text-neutral-400" />
      </div>
      <div className="absolute inset-x-3 top-[196px] flex flex-col gap-2">
        {TEAM.map((t, i) => (
          <Show key={t.who} on={shown > i} className={`${card} flex items-center gap-2.5 p-2.5`}>
            <Avatar name={t.who} size={32} />
            <span className="min-w-0"><span className="block text-[12px] font-semibold leading-tight">{t.who} <span className="font-normal text-neutral-500">· {t.role}</span></span><span className="block text-[10.5px] text-neutral-500">a repartagé ton post</span></span>
            <span className="ml-auto flex shrink-0 items-center gap-1.5"><NetDot n={t.net} size={18} /><span className="text-[11.5px] font-bold tabular-nums text-emerald-600">+{fr(t.views)}</span></span>
          </Show>
        ))}
      </div>
      <Show on={s >= 2} className="absolute inset-x-3 top-[392px]">
        <div className="rounded-2xl bg-[#111] p-3 text-center text-white">
          <p className="text-[10.5px] text-white/60">Vues en plus, sans rien faire</p>
          <p className="text-[22px] font-extrabold tabular-nums tracking-tight text-empire">+{fr(sum)}</p>
        </div>
      </Show>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Live chaque semaine                                                 */
/* ------------------------------------------------------------------ */

const LIVE_Q = [
  { who: 'Marie', text: 'Tu mettrais quoi comme accroche ici ?' },
  { who: 'Théo', text: 'Je peux montrer mon dernier reel ?' },
]
const GROUP = [
  { who: 'Inès', text: 'Quelqu’un a testé le format Classement ?' },
  { who: 'Paul', text: 'Oui, je poste le mien demain' },
  { who: 'Léa', text: 'Rendez-vous au live de lundi' },
]

/** Le live du lundi, les questions en direct, puis la communauté WhatsApp. */
export const D_LIVE = [700, 3400, 3200]
export function LiveScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_LIVE, play, onDone)
  const q = useSeq(play && s === 1, [900, 1900])
  const g = useSeq(play && s === 2, [400, 1200, 2000])
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: CREAM }}>
      <AnimatePresence mode="wait">
        {s < 2 ? (
          <motion.div key="live" exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0 bg-black">
            <Clip src={`${A}/vsl-montage.mp4`} poster={`${A}/vsl-montage.jpg`} />
            <span className="absolute left-3 top-[40px] inline-flex items-center gap-1 rounded-md bg-[#ff2d55] px-2 py-0.5 text-[10.5px] font-extrabold text-white"><Radio size={11} /> EN DIRECT</span>
            <span className="absolute right-3 top-[40px] rounded-md bg-black/60 px-2 py-0.5 text-[10.5px] font-semibold text-white">Live Empire · lundi</span>
            <div className="absolute inset-x-3 bottom-4 flex flex-col gap-1.5">
              {LIVE_Q.map((m, i) => (
                <Show key={m.who} on={q > i || s > 1} className="flex items-start gap-2 rounded-2xl bg-black/55 px-2.5 py-2 backdrop-blur">
                  <Avatar name={m.who} size={22} />
                  <span className="text-[11.5px] leading-snug text-white"><b>{m.who}</b> {m.text}</span>
                </Show>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div key="group" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="absolute inset-0 bg-[#efeae2]">
            <div className="flex h-[78px] items-end gap-2 bg-[#008069] px-4 pb-2.5 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111] text-[13px] font-extrabold text-empire">E</span>
              <div><p className="text-[13px] font-semibold leading-tight">Communauté Empire</p><p className="text-[10.5px] text-white/75">WhatsApp · membres</p></div>
            </div>
            <div className="flex flex-col gap-2 px-3 pt-4">
              {GROUP.map((m, i) => (
                <Show key={m.who} on={g > i} className="flex max-w-[230px] items-start gap-2 rounded-xl rounded-tl-sm bg-white px-2.5 py-2 shadow-sm">
                  <Avatar name={m.who} size={22} />
                  <span className="text-[11.5px] leading-snug"><b className="block text-[10.5px] text-[#008069]">{m.who}</b>{m.text}</span>
                </Show>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}


/** Démo sans requête réseau du scénario Make qui récupère un contenu et confirme sa réception. */
export function ApiScene({ play, onDone }: SceneProps) {
  const step = useSteps([1200, 1700, 1700, 2800], play, onDone)
  const events = [
    ['GET', '/library', 'Make demande le prochain post'],
    ['200', 'OK', 'Empire renvoie le texte et la vidéo'],
    ['POST', '/library/confirm', 'Make confirme la réception'],
  ]
  return <div className="absolute inset-0 bg-[#121316] px-4 pt-14 text-white">
    <p className="text-center text-lg font-bold">API Empire</p>
    <div className="my-6 flex items-center justify-between text-sm font-bold">
      <span className="rounded-lg bg-empire px-3 py-2 text-black">Empire</span>
      <span className="relative mx-2 h-px flex-1 bg-white/25">
        <motion.span className="absolute -top-1 h-2 w-2 rounded-full bg-empire" initial={{left:'95%'}} animate={{left:step===1?'95%':'0%'}} transition={{duration:.72}}/>
      </span>
      <span className="rounded-lg bg-[#8224ec] px-3 py-2">Make</span>
    </div>
    <p className="font-mono text-xs text-neutral-400">/api/webhook/mon-espace</p>
    {events.map(([method,path,detail],i)=><motion.div key={method} initial={false} animate={{opacity:i<=step?1:.22,y:i<=step?0:6}} className="border-b border-white/10 py-4">
      <code className="text-sm"><b className="text-empire">{method}</b> {path}</code>
      <p className="mt-1 text-xs text-neutral-300">{detail}</p>
    </motion.div>)}
    <Show on={step===3} className="mt-6 text-center"><Badge><Check size={14}/>Post récupéré dans Make</Badge></Show>
  </div>
}
