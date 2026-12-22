'use client'

/** « Cloner une image » : l'image trouvée, les zones repérées, la même avec Kevin, puis une vraie image de son Instagram. */

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Check, Eye, Heart, MessageCircle, Send } from 'lucide-react'
import { Detect, KEVIN, Pill, useSteps, type SceneProps } from './phone'

const A = '/maquette-v5/image'
const fr = (n: number) => n.toLocaleString('fr-FR').replace(/\s/g, ' ')

/**
 * Les vrais chiffres, relevés le 22 décembre 2026 (post de Kevin : le 23). Instagram n'affiche pas les vues d'une photo : elles viennent
 * des statistiques du compte. Sans `views`, la ligne des vues n'apparaît pas, on n'en invente pas.
 */
const ORIGINAL = { likes: 160_000, comments: 539, shares: 36_900 }
/** Un post de Kevin : `from` est l'image dont il est parti, montrée juste avant. */
const MINE: { src: string; from: string; likes: number; comments: number; views?: number }[] = [
  { src: `${A}/insta.jpg`, from: `${A}/insta-origine.jpg`, likes: 183, comments: 19 },
]

const DUR = { found: 2000, zones: 2300, done: 2800, from: 2000, post: 3600 }
export const D_IMAGE = [DUR.found, DUR.zones, DUR.done, ...MINE.flatMap(() => [DUR.from, DUR.post])]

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

function Stats({ likes, comments, shares, views }: { likes: number; comments: number; shares?: number; views?: number }) {
  return (
    <div className="px-4 pt-5">
      {views !== undefined && <p className="flex items-center gap-2 whitespace-nowrap text-[40px] font-bold leading-[1.1] tracking-tight tabular-nums"><Eye size={32} /><Count to={views} /><span className="text-[19px] font-semibold text-white/70">vues</span></p>}
      <p className="flex items-center gap-2 whitespace-nowrap text-[40px] font-bold leading-[1.1] tracking-tight tabular-nums"><Heart size={32} className="fill-[#ff3040] text-[#ff3040]" /><Count to={likes} /><span className="text-[19px] font-semibold text-white/70">likes</span></p>
      <p className="mt-2 flex gap-5 text-[18px] tabular-nums text-white/70">
        <span className="flex items-center gap-1.5"><MessageCircle size={19} />{fr(comments)}</span>
        {shares !== undefined && <span className="flex items-center gap-1.5"><Send size={19} />{fr(shares)}</span>}
      </p>
    </div>
  )
}

export function ImageScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_IMAGE, play, onDone)
  const post = s >= 3 ? MINE[Math.min(Math.floor((s - 3) / 2), MINE.length - 1)] : null
  const posted = s >= 3 && (s - 3) % 2 === 1
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0b0c] pt-[30px] text-white">
      {/* Les images suivantes chargent dès le début : aucune étape ne s'ouvre sur du noir. */}
      <div aria-hidden className="absolute size-0 overflow-hidden">{MINE.flatMap((m) => [m.from, m.src]).map((u) => <img key={u} src={u} alt="" />)}</div>
      <div className="flex h-[50px] items-center gap-2.5 px-3 text-[13px] font-semibold">
        {s === 2 || posted
          ? <><img src={KEVIN} alt="" className="size-8 rounded-full object-cover" />kevin.dufraisse</>
          : <>Une image vue sur Instagram</>}
      </div>
      {post ? (
        <motion.div key={posted ? post.src : post.from} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
          <img src={posted ? post.src : post.from} alt="" className={`w-full bg-white ${posted ? 'h-[340px] object-cover' : 'h-[260px] object-contain'}`} />
          {posted
            ? <Stats likes={post.likes} comments={post.comments} views={post.views} />
            : <p className="px-4 pt-5 text-[23px] font-semibold leading-snug">Une autre image.<br /><span className="text-white/60">La même, en français.</span></p>}
        </motion.div>
      ) : (
        <>
          <div className="relative h-[240px]">
            <img src={`${A}/origine.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover object-left" />
            <motion.img src={`${A}/clone.jpg`} alt="" initial={false} animate={{ clipPath: s >= 2 ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)' }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0 h-full w-full object-cover object-left" />
            {s === 1 && <><Detect box={[4, 22, 76, 118]} label="Visage" delay={0.15} /><Detect box={[72, 62, 172, 146]} label="Texte" delay={0.75} /></>}
          </div>
          {s === 0 && <Stats {...ORIGINAL} />}
          {s === 1 && <p className="px-4 pt-5 text-[23px] font-semibold leading-snug">Empire repère le texte et le visage.<br /><span className="text-white/60">Tu changes ce que tu veux.</span></p>}
          {s === 2 && <div className="px-4 pt-5"><Pill><Check size={12} /> Ton visage, ta langue</Pill><p className="mt-3 text-[23px] font-semibold leading-snug">Prête à publier.</p></div>}
        </>
      )}
    </div>
  )
}
