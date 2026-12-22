'use client'

/**
 * MAQUETTE V5 : le fil rouge. Chaque scène finit sur une image, la suivante démarre exactement dessus.
 * Ici, les images de passage partagées entre deux fichiers de scènes, et l'effet « boom » commun.
 * Une image de passage est immobile (aucune animation d'entrée) : la scène suivante l'affiche telle quelle, puis l'anime.
 */

import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { MeMedia, useMine } from './mine'

const A = '/maquette-v5'

/** Les 5 clips éclatés de la vidéo longue, sur fond sombre. Fin de Long, début de MCP. */
export const BURST5: { img: string; vid: string; x: number; y: number; rot: number; hook: string; sub: [string, string] }[] = [
  { img: `${A}/vsl-c1.jpg`, vid: `${A}/vsl-c1.mp4`, x: -86, y: -150, rot: -10, hook: 'Personne ne te dit ça', sub: ['le vrai', 'secret'] },
  { img: `${A}/vsl-c2.jpg`, vid: `${A}/vsl-c2.mp4`, x: 0, y: -176, rot: 3, hook: 'Fake it until you make it', sub: ['comme disait', 'Steve Jobs'] },
  { img: `${A}/vsl-c3.jpg`, vid: `${A}/vsl-c3.mp4`, x: 86, y: -150, rot: 10, hook: 'Arrête de faire ça', sub: ['ça te coûte', 'cher'] },
  { img: `${A}/vsl-c4.jpg`, vid: `${A}/vsl-c4.mp4`, x: -64, y: 56, rot: -6, hook: 'Ma méthode en 30 s', sub: ['étape', 'une'] },
  { img: `${A}/vsl-c5.jpg`, vid: `${A}/vsl-c5.mp4`, x: 64, y: 56, rot: 7, hook: "J'aurais aimé savoir ça", sub: ['avant de', 'lancer'] },
]

/** Un clip découpé : l'image, son hook en haut et ses sous-titres en bas, comme un vrai reel monté. */
export function ClipCard({ b, i = 0 }: { b: (typeof BURST5)[number]; i?: number }) {
  const hook = useClipHook(b, i)
  const { filmed } = useMine()
  return (
    <div className="relative aspect-[9/16] overflow-hidden rounded-lg bg-[#141414] shadow-[0_10px_24px_rgba(0,0,0,0.5)] ring-1 ring-white/20">
      <MeMedia i={i} src={b.vid} poster={b.img} />
      <span className="absolute inset-x-1 top-[12%] rounded-[4px] bg-white px-1 py-[2px] text-center text-[9px] md:text-[7.5px] font-bold leading-tight text-neutral-900">{hook}</span>
      {!filmed && <span className="absolute inset-x-0.5 bottom-[16%] text-center text-[10px] md:text-[8.5px] font-extrabold uppercase leading-tight text-white [text-shadow:0_1px_2px_#000,0_0_4px_#000]">{b.sub[0]} <span className="text-[#dafc68]">{b.sub[1]}</span></span>}
    </div>
  )
}

/** Le hook d'un clip : les premiers mots d'une de tes légendes quand ton compte est lu, sinon celui de l'exemple. */
export function useClipHook(b: (typeof BURST5)[number], i: number) {
  const { filmed, said } = useMine()
  return (filmed && said(i, 30)) || b.hook
}
/** Centre de l'éclat dans l'écran (286 x 606), et taille d'un clip. */
export const BURST_ORIGIN = { left: 143, top: 320 }
export const BURST_W = 84

export function BurstFrame() {
  return (
    <div className="absolute inset-0 bg-[#0b0b0c]">
      <div className="absolute" style={BURST_ORIGIN}>
        {BURST5.map((b, i) => (
          <div key={b.img} style={{ marginLeft: -BURST_W / 2, marginTop: -75, transform: `translate(${b.x}px, ${b.y}px) rotate(${b.rot}deg)`, width: BURST_W }} className="absolute">
            <ClipCard b={b} i={i} />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Les 3 images du shooting IA, en grille sur fond clair. Fin de Shooting, début de Bienvenue. */
export const SHOTS3 = [`${A}/shoot-atelier.jpg`, `${A}/shoot-cafe.jpg`, `${A}/shoot-studio.jpg`]

/**
 * Fin du shooting (Kevin, 22 décembre 2026 : améliorer chaque animation). Les trois images ne restent plus en grille
 * au-dessus d'un grand vide : elles se posent là où elles servent, comme le promet le texte de la scène.
 */
const SHOT_DESTS = [
  { label: 'Post LinkedIn' },
  { label: 'Miniature YouTube' },
  { label: 'Couverture du reel' },
]
export function ShotsFrame() {
  const pop = (i: number) => ({ initial: { opacity: 0, y: 26, scale: 0.86 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { type: 'spring' as const, stiffness: 210, damping: 20, delay: 0.1 + i * 0.32 } })
  const tag = (i: number) => <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 + i * 0.32 }} className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-neutral-600"><span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-[#dafc68] text-[8px] font-black text-black">✓</span>{SHOT_DESTS[i].label}</motion.p>
  return (
    <div className="absolute inset-0 bg-[#f4f4f0] px-3 pt-11">
      <motion.div {...pop(0)}>
        <div className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.05]">
          <div className="flex items-center gap-2 px-3 pt-2.5">
            <img src={SHOTS3[2]} alt="" style={{ objectPosition: "50% 18%" }} className="h-6 w-6 rounded-full object-cover" />
            <span className="text-[10px] leading-tight"><b className="block text-[11px]">Toi</b><span className="text-neutral-500">Fondateur · 1 h</span></span>
          </div>
          <p className="px-3 pb-2 pt-1.5 text-[10.5px] leading-snug text-neutral-800">J’ai arrêté de payer un photographe. Voilà ce qui a changé.</p>
          <div className="relative h-[150px] overflow-hidden">
            <img src={SHOTS3[0]} alt="" style={{ objectPosition: '50% 22%' }} className="h-full w-full object-cover" />
          </div>
        </div>
        {tag(0)}
      </motion.div>
      <div className="mt-2 grid grid-cols-[1fr_96px] items-start gap-2.5">
        <motion.div {...pop(1)}>
          <div className="relative aspect-video overflow-hidden rounded-xl bg-black shadow-md">
            <img src={SHOTS3[2]} alt="" style={{ objectPosition: '50% 25%' }} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/20 to-transparent" />
            <p className="absolute left-2 top-1/2 w-[58%] -translate-y-1/2 text-[13px] font-black uppercase leading-[1.02] tracking-tight text-white [text-shadow:0_2px_6px_#000]">Le vrai <span className="text-[#ffd53d]">prix</span> d’une photo pro</p>
            <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[8px] font-semibold text-white">12:48</span>
          </div>
          {tag(1)}
        </motion.div>
        <motion.div {...pop(2)}>
          <div className="relative aspect-[9/16] overflow-hidden rounded-xl bg-black shadow-md">
            <img src={SHOTS3[1]} alt="" style={{ objectPosition: '50% 22%' }} className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 top-[38%] flex justify-center"><span className="max-w-[90%] rounded bg-white px-1 py-[2px] text-center text-[8.5px] font-black leading-tight text-black">Personne ne voit la différence</span></div>
          </div>
          {tag(2)}
        </motion.div>
      </div>
    </div>
  )
}

/**
 * Le moment « waouh » d'une scène : un flash vert, une onde, et ce qu'il entoure grossit d'un coup puis se pose.
 * `on` le déclenche (une seule fois tant qu'il reste vrai).
 */
export function Boom({ on, children, className = '' }: { on: boolean; children?: ReactNode; className?: string }) {
  return (
    <motion.div animate={on ? { scale: [1, 1.12, 1] } : { scale: 1 }} transition={{ duration: 0.55, times: [0, 0.35, 1], ease: 'easeOut' }} className={`relative ${className}`}>
      {children}
      {on && (
        <>
          <motion.span aria-hidden initial={{ opacity: 0.9, scale: 0.6 }} animate={{ opacity: 0, scale: 2.2 }} transition={{ duration: 0.8, ease: 'easeOut' }} className="pointer-events-none absolute inset-0 rounded-[inherit] ring-4 ring-[#dafc68]" />
          <motion.span aria-hidden initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(218,252,104,0.55),transparent_65%)]" />
        </>
      )}
    </motion.div>
  )
}

/** Un flash plein écran, très court : pour le moment où tout bascule. */
export function Flash({ on }: { on: boolean }) {
  if (!on) return null
  return <motion.div aria-hidden initial={{ opacity: 0.7 }} animate={{ opacity: 0 }} transition={{ duration: 0.45 }} className="pointer-events-none absolute inset-0 z-30 bg-[#dafc68] mix-blend-screen" />
}
