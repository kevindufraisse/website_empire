'use client'

/**
 * MAQUETTE V5 : ce que la roue montre du visiteur. Quand son compte est lu, ses vidéos, ses posts et sa photo
 * remplacent ceux de l'exemple (Kevin) dans chaque scène. Sans compte lu, l'exemple reste tel quel.
 */

import { useState } from 'react'
import { motion } from 'framer-motion'
import { captionedPosts, shortCaption, useCompetitors, useProfile, type Profile, type ProfilePost } from './profile'

export type MineShot = { thumb: string; video?: string | null; caption?: string; views: number }

/** Son compte lu (jamais l'exemple), ses posts avec image (les plus vus d'abord), et ses légendes. */
export function useMine() {
  const p: Profile | null = useProfile()
  const real = p && !p.example ? p : null
  const shots: MineShot[] = real ? real.posts.filter((x: ProfilePost) => x.thumb && !x.textOnly).map((x) => ({ thumb: x.thumb, video: x.video, caption: x.caption, views: x.views })) : []
  const said = real ? captionedPosts(real.posts).map((x) => x.caption || '').filter(Boolean) : []
  return {
    real,
    photo: real?.photo ?? null,
    name: real?.name ?? '',
    handle: real?.handle ?? '',
    shots,
    /** Une de ses légendes, raccourcie : la i-ème, ou la première. Vide s'il n'en a pas. */
    said: (i: number, max: number) => shortCaption(said[i] ?? said[0] ?? '', max),
  }
}

/** Le reel de son concurrent qui a le plus percé (vidéo si on l'a, sinon sa vignette), ou null. */
export function useRival(i = 0) {
  const { list, example } = useCompetitors()
  const p = useProfile()
  if (example || !p || p.example) return null
  const sorted = [...list].sort((a, b) => b.best.views - a.best.views)
  const c = sorted[i] ?? sorted[0]
  return c ? { handle: c.handle, photo: c.photo, thumb: c.best.thumb, video: c.best.video ?? null, views: c.best.views, caption: c.best.caption ?? '' } : null
}

const COVER = 'absolute inset-0 h-full w-full object-cover'

/** Une image qui bouge doucement, pour qu'une vignette vive comme une vidéo. */
function Drift({ src, pos }: { src: string; pos?: string }) {
  return (
    <motion.img
      src={src}
      alt=""
      initial={{ scale: 1.02 }}
      animate={{ scale: 1.12 }}
      transition={{ duration: 7, repeat: Infinity, repeatType: 'reverse', ease: 'linear' }}
      style={{ objectPosition: pos ?? '50% 30%' }}
      className={COVER}
    />
  )
}

/** Sa photo de profil quand il n'a aucun post en image : fond flou, portrait net au centre. */
function Portrait({ src }: { src: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#141414]">
      <img src={src} alt="" className={`${COVER} scale-125 opacity-60 blur-xl`} />
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.img src={src} alt="" initial={{ scale: 1 }} animate={{ scale: 1.06 }} transition={{ duration: 5, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }} className="aspect-square w-[62%] rounded-full object-cover ring-4 ring-white/80 shadow-[0_20px_50px_rgba(0,0,0,0.5)]" />
      </div>
    </div>
  )
}

/**
 * Une de ses vidéos (la i-ème de ses posts), sinon sa vignette qui bouge, sinon sa photo ; sans compte lu, la vidéo d'exemple.
 * `src`/`poster` : l'exemple. Une vidéo qui ne charge plus (lien expiré) retombe sur sa vignette.
 */
export function MeMedia({ i = 0, src, poster, pos }: { i?: number; src?: string; poster: string; pos?: string }) {
  const { real, shots, photo } = useMine()
  const [bad, setBad] = useState(false)
  if (!real || (!shots.length && !photo)) {
    return src ? <video src={src} poster={poster} autoPlay muted loop playsInline className={COVER} /> : <img src={poster} alt="" style={pos ? { objectPosition: pos } : undefined} className={COVER} />
  }
  if (!shots.length) return <Portrait src={photo!} />
  const m = shots[i % shots.length]
  if (m.video && !bad) return <video src={m.video} poster={m.thumb} autoPlay muted loop playsInline onError={() => setBad(true)} className={COVER} />
  return <Drift src={m.thumb} />
}

/** Le reel d'un concurrent : sa vidéo si on l'a, sinon sa vignette qui bouge ; sans concurrent trouvé, l'exemple. */
export function RivalMedia({ i = 0, src, poster }: { i?: number; src: string; poster: string }) {
  const r = useRival(i)
  const [bad, setBad] = useState(false)
  if (!r) return <video src={src} poster={poster} autoPlay muted loop playsInline className={COVER} />
  if (r.video && !bad) return <video src={r.video} poster={r.thumb} autoPlay muted loop playsInline onError={() => setBad(true)} className={COVER} />
  return <Drift src={r.thumb} />
}
