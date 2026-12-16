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
    /** On a au moins une vraie vidéo de lui : seulement là, ses légendes peuvent s'écrire sur la vidéo montrée. */
    filmed: shots.some((x) => !!x.video),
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

/**
 * Sa tête dans une scène de démonstration. Règle (Loom de Kevin, 16 décembre 2026) : une animation qui montre le produit
 * doit rester compréhensible. Ses couvertures Instagram sont des images avec du texte, pas son visage : elles cassaient
 * l'avant/après. Donc :
 * - par défaut, seulement une vraie vidéo de lui ; sinon la vidéo d'exemple (Kevin) reste ;
 * - `image` : là où une image de post a du sens (l'image d'un post LinkedIn, un reel en vignette), sa vignette est permise.
 */
export function MeMedia({ i = 0, src, poster, pos, image = false }: { i?: number; src?: string; poster: string; pos?: string; image?: boolean }) {
  const { real, shots } = useMine()
  const [bad, setBad] = useState(false)
  const example = src ? <video src={src} poster={poster} autoPlay muted loop playsInline className={COVER} /> : <img src={poster} alt="" style={pos ? { objectPosition: pos } : undefined} className={COVER} />
  if (!real) return example
  const vids = shots.filter((x) => x.video)
  if (vids.length && !bad) { const m = vids[i % vids.length]; return <video src={m.video!} poster={m.thumb} autoPlay muted loop playsInline onError={() => setBad(true)} className={COVER} /> }
  if (image && shots.length) return <Drift src={shots[i % shots.length].thumb} />
  return example
}

/** Le reel d'un concurrent : sa vidéo si on l'a, sinon sa vignette qui bouge ; sans concurrent trouvé, l'exemple. */
export function RivalMedia({ i = 0, src, poster }: { i?: number; src: string; poster: string }) {
  const r = useRival(i)
  const [bad, setBad] = useState(false)
  if (!r) return <video src={src} poster={poster} autoPlay muted loop playsInline className={COVER} />
  if (r.video && !bad) return <video src={r.video} poster={r.thumb} autoPlay muted loop playsInline onError={() => setBad(true)} className={COVER} />
  return <Drift src={r.thumb} />
}
