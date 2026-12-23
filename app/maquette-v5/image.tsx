'use client'

/**
 * « Cloner une image » : l'image trouvée, sa photo glissée sur le visage, un clic sur « Traduire », et c'est tout.
 * Kevin, 23 décembre 2026 : comme sur le clone vidéo, « tu glisses, déposes, petite pop-up et ça remplace mon visage, en mode magie ».
 * Le même jour : aucun gros bouton, on clique sur « Traduire » dans l'image, et la fin reste sur sa version (V5Client ne la rejoue pas).
 */

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Check, Heart, Languages, MessageCircle, Send } from 'lucide-react'
import { Boom, Flash } from './chain'
import { Gesture } from './gesture'
import { Detect, KEVIN, Pill, useAfter, useSteps, type SceneProps } from './phone'

const A = '/maquette-v5/image'
const fr = (n: number) => n.toLocaleString('fr-FR').replace(/\s/g, ' ')

/** Les vrais chiffres de l'image d'origine, relevés le 22 décembre 2026. */
const ORIGINAL = { likes: 160_000, comments: 539, shares: 36_900 }

export const D_IMAGE = [2100, 3000, 2500, 3500]
/** Le visage de l'image d'origine, dans l'écran du téléphone : là où la photo est déposée et d'où part la transformation. */
const FACE = { x: 44, y: 150 }
/** L'instant du dépôt dans l'étape 1, en secondes. */
const DROP = 1.65
/** L'instant du clic sur « Traduire » dans l'étape 2, en secondes. */
const TRANSLATE = 1.95

/** Le compteur monte jusqu'à sa valeur ; il part de la valeur finale si les animations sont coupées. */
function Count({ to }: { to: number }) {
  const still = useReducedMotion()
  const [n, setN] = useState(still ? to : 0)
  useEffect(() => {
    if (still) { setN(to); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1100)
      setN(Math.round(to * (1 - (1 - p) ** 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, still])
  return <>{fr(n)}</>
}

function Stats({ likes, comments, shares }: { likes: number; comments: number; shares: number }) {
  return (
    <div className="px-4 pt-5">
      <p className="flex items-center gap-2 whitespace-nowrap text-[40px] font-bold leading-[1.1] tracking-tight tabular-nums"><Heart size={32} className="fill-[#ff3040] text-[#ff3040]" /><Count to={likes} /><span className="text-[19px] font-semibold text-white/70">likes</span></p>
      <p className="mt-2 flex gap-5 text-[18px] tabular-nums text-white/70">
        <span className="flex items-center gap-1.5"><MessageCircle size={19} />{fr(comments)}</span>
        <span className="flex items-center gap-1.5"><Send size={19} />{fr(shares)}</span>
      </p>
    </div>
  )
}

/** Les éclats qui partent du visage quand il change. */
function Sparks() {
  return <>{Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2, d = 70 + (i % 3) * 34
    return <motion.i key={i} aria-hidden initial={{ x: 0, y: 0, scale: 0, opacity: 1 }} animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, scale: [0, 1.3, 0], opacity: [1, 1, 0] }} transition={{ duration: 0.95, delay: (i % 4) * 0.05, ease: 'easeOut' }}
      className={`absolute size-1.5 rounded-full ${i % 3 ? 'bg-empire' : 'bg-white'}`} style={{ left: FACE.x, top: FACE.y }} />
  })}</>
}

/** Vrai quand les quatre images sont décodées, ou après 4 s : la scène ne joue qu'une fois, elle ne doit pas partir sur du vide. */
function useImages() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    let alive = true
    const go = () => { if (alive) setOk(true) }
    const t = setTimeout(go, 4000)
    Promise.all([`${A}/origine.jpg`, `${A}/clone-en.jpg`, `${A}/clone.jpg`, KEVIN].map((src) => {
      const img = new Image()
      img.src = src
      return img.decode().catch(() => {})
    })).then(go)
    return () => { alive = false; clearTimeout(t) }
  }, [])
  return ok
}

export function ImageScene({ play: visible, onDone }: SceneProps) {
  const play = useImages() && visible
  const s = useSteps(D_IMAGE, play, onDone)
  const taken = useAfter(play && s === 1, 450)
  const dropped = useAfter(play && s === 1, DROP * 1000)
  const mine = s >= 2
  // Centre du visage dans l'image elle-même : elle commence à 80 px du haut de l'écran.
  const at = `${FACE.x}px ${FACE.y - 80}px`
  const cover = 'absolute inset-0 h-full w-full object-cover object-left'
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0b0c] pt-[30px] text-white">
      {/* La photo déposée charge dès le début : le curseur ne porte jamais une vignette vide. */}
      <img src={KEVIN} alt="" aria-hidden className="absolute size-0" />
      <div className="flex h-[50px] items-center gap-2.5 px-3 text-[13px] font-semibold">
        {mine ? <><img src={KEVIN} alt="" className="size-8 rounded-full object-cover" />kevin.dufraisse</> : <>Une image vue sur Instagram</>}
      </div>
      <div className="relative h-[240px] overflow-hidden">
        <img src={`${A}/origine.jpg`} alt="" className={cover} />
        <motion.img src={`${A}/clone-en.jpg`} alt="" initial={false} animate={{ clipPath: mine ? `circle(340px at ${at})` : `circle(0px at ${at})` }} transition={{ duration: mine ? 0.9 : 0, ease: [0.3, 0, 0.3, 1] }} className={cover} />
        <motion.img src={`${A}/clone.jpg`} alt="" initial={false} animate={{ clipPath: s === 3 ? 'inset(0 0% 0 0)' : 'inset(0 66% 0 0)', opacity: s === 3 ? 1 : 0 }} transition={{ clipPath: { duration: s === 3 ? 1 : 0, ease: 'easeInOut' }, opacity: { duration: 0 } }} className={cover} />
        {s === 1 && !dropped && <Detect box={[4, 14, 78, 112]} label="Visage" delay={0.3} />}
        {s === 2 && <motion.span aria-hidden initial={{ scale: 0, opacity: 1 }} animate={{ scale: 6.8, opacity: [1, 1, 0] }} transition={{ duration: 0.9, ease: [0.3, 0, 0.3, 1] }} className="absolute size-[100px] rounded-full border-2 border-empire shadow-[0_0_24px_#dafc68]" style={{ left: FACE.x - 50, top: FACE.y - 130 }} />}
        {/* La traduction balaie la pancarte, de la première lettre à la dernière. */}
        {s === 3 && <motion.span aria-hidden initial={{ left: '34%', opacity: 1 }} animate={{ left: '100%', opacity: [1, 1, 0] }} transition={{ duration: 1, ease: 'easeInOut' }} className="absolute inset-y-0 w-[3px] bg-empire shadow-[0_0_18px_4px_#dafc68]" />}
      </div>
      {s === 0 && play && <Stats {...ORIGINAL} />}
      {s === 1 && (
        <div className="flex flex-col items-center px-4 pt-7">
          <motion.img src={KEVIN} alt="" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: taken ? 0.25 : 1, scale: taken ? 0.94 : 1 }} transition={{ duration: 0.3 }} className="size-[92px] rounded-2xl object-cover ring-2 ring-empire" />
          <p className="mt-4 text-center text-[23px] font-semibold leading-snug">Glisse ta photo<br />sur son visage.</p>
        </div>
      )}
      {s === 1 && dropped && (
        <motion.div initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 20 }} className="absolute left-[60px] top-[176px] z-20 w-[196px] origin-top-left rounded-2xl bg-white p-2.5 text-black shadow-[0_16px_40px_rgba(0,0,0,0.55)]">
          <div className="flex items-center gap-2.5">
            <img src={KEVIN} alt="" className="size-10 rounded-xl object-cover" />
            <p className="whitespace-nowrap text-[13.5px] font-bold leading-tight tracking-tight">Je mets ton visage</p>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-black/10"><motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.1, delay: 0.15, ease: 'easeInOut' }} className="h-full origin-left rounded-full bg-[#111]" /></div>
        </motion.div>
      )}
      {play && s === 1 && <Gesture big x={FACE.x} y={FACE.y} at={DROP} dur={1.15} agent="lea" carry={KEVIN} from={[99, 243]} />}
      {s === 2 && <>
        <Flash on />
        <Sparks />
        <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: [0.6, 1, 1, 0.88, 1.04], opacity: 1 }} transition={{ duration: TRANSLATE + 0.15, times: [0, 0.15, 0.92, 0.96, 1], opacity: { duration: 0.25 } }} className="absolute left-[128px] top-[272px] z-10 flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[14px] font-bold text-black shadow-[0_8px_24px_rgba(0,0,0,0.5)]"><Languages size={16} />Traduire</motion.span>
        <Gesture big left x={190} y={290} at={TRANSLATE} dur={0.9} agent="lea" from={[-60, 150]} />
      </>}
      {mine && <div className="px-4 pt-7">
        <Boom on={s === 3} className="w-fit rounded-full"><Pill><Check size={12} /> {s === 3 ? 'Ton visage, ta langue' : 'Ton visage'}</Pill></Boom>
        {s === 3 && <motion.p initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4, delay: 0.8 }} className="mt-3 text-[23px] font-semibold leading-snug">Prête à publier.</motion.p>}
      </div>}
    </div>
  )
}
