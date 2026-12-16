'use client'

/**
 * Les écrans de l'analyse, faits avec le compte de la personne : sa photo, son nom, ses vrais posts, la vraie vidéo
 * de son concurrent, son post refait dans le format proposé. Pour qu'elle voie ce qu'elle va avoir, pas un exemple.
 * Aucun chiffre inventé : seulement ceux de son compte et de ses concurrents.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import { Check, ChevronLeft, Heart, Link2, MessageCircle, MoreHorizontal, Play, Repeat2, Scissors, Send, ThumbsUp } from 'lucide-react'
import { Avatar, Phone, Typed, ease } from './phone'
import { NetDot } from './scenes2'
import { fmtViews, shortCaption, slugOf, type AutoCompetitor, type Profile, type ProfilePost, type Reel, type Remake } from './profile'

export type RemakeMode = 'copy' | 'clone' | 'reaction'
export type Visual =
  | { kind: 'remake'; reel: Reel; about?: string }
  | { kind: 'formats'; remakes: Remake[]; post?: ProfilePost }
  | { kind: 'watch'; people: AutoCompetitor[] }
  | { kind: 'cascade'; post: ProfilePost; toLinkedin: boolean }
  | { kind: 'repost'; post: ProfilePost; count: number }
  | { kind: 'nets'; post: ProfilePost }
  | { kind: 'trial'; post: ProfilePost }
  | { kind: 'link'; post: ProfilePost }
  | { kind: 'welcome'; followers: number; gained: number }
  | { kind: 'keyword'; post: ProfilePost; comments: number }
  | { kind: 'sales'; posts: ProfilePost[] }
  | { kind: 'mail'; subject: string; body: string; post?: ProfilePost }
  | { kind: 'long' }
  | { kind: 'shoot'; post?: ProfilePost }

/** Une image de son compte : un fond sombre si le CDN la refuse, jamais une image cassée. */
function Pic({ src, className = '' }: { src?: string | null; className?: string }) {
  const [bad, setBad] = useState(false)
  if (!src || bad) return <span className={`block bg-gradient-to-br from-neutral-300 to-neutral-400 ${className}`} />
  return <img src={src} alt="" draggable={false} onError={() => setBad(true)} className={`object-cover ${className}`} />
}
/** Sa photo de profil, ou son initiale. */
function Me({ p, size = 28, ring = false }: { p: Profile; size?: number; ring?: boolean }) {
  const [bad, setBad] = useState(false)
  const cls = `shrink-0 rounded-full ${ring ? 'ring-2 ring-[#dafc68]' : ''}`
  if (p.photo && !bad) return <img src={p.photo} alt="" onError={() => setBad(true)} style={{ width: size, height: size }} className={`${cls} object-cover`} />
  return <span style={{ width: size, height: size, fontSize: size * 0.42 }} className={`${cls} flex items-center justify-center bg-[#dafc68] font-bold uppercase text-black`}>{p.handle[0]}</span>
}
/** Une vidéo de concurrent qui joue en boucle ; sa vignette si la vidéo ne vient pas. */
function Vid({ reel, className = '' }: { reel: Reel; className?: string }) {
  const [bad, setBad] = useState(false)
  if (reel.video && !bad) return <video src={reel.video} poster={reel.thumb} autoPlay muted loop playsInline onError={() => setBad(true)} className={`object-cover ${className}`} />
  return <Pic src={reel.thumb} className={className} />
}
/** Ses posts avec image (ses reels d'abord, les plus vus) : là où on voit sa tête. */
const shotsOf = (p: Profile) => p.posts.filter((x) => x.thumb && !x.textOnly)
/**
 * Sa tête en grand : une de ses vidéos (qui joue si on l'a), sinon la vignette d'un de ses posts qui bouge doucement,
 * sinon sa photo de profil sur fond flou. Jamais une photo d'exemple.
 */
function Face({ p, i = 0, className = '' }: { p: Profile; i?: number; className?: string }) {
  const shots = shotsOf(p)
  const m = shots.length ? shots[i % shots.length] : null
  const [bad, setBad] = useState(false)
  if (m?.video && !bad) return <video src={m.video} poster={m.thumb} autoPlay muted loop playsInline onError={() => setBad(true)} className={`object-cover ${className}`} />
  if (m) return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div initial={{ scale: 1.02 }} animate={{ scale: 1.12 }} transition={{ duration: 7, repeat: Infinity, repeatType: 'reverse', ease: 'linear' }} className="h-full w-full"><Pic src={m.thumb} className="h-full w-full" /></motion.div>
    </div>
  )
  return (
    <div className={`overflow-hidden bg-[#1b1c1f] ${className}`}>
      <div className="relative flex h-full w-full items-center justify-center">
        {p.photo && <Pic src={p.photo} className="absolute inset-0 h-full w-full scale-125 opacity-50 blur-xl" />}
        <span className="relative"><Me p={p} size={110} ring /></span>
      </div>
    </div>
  )
}
/** Une accroche de reel : carte blanche, texte noir, comme Empire la monte. */
function Hook({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`rounded-lg bg-white px-2.5 py-1.5 text-center text-[13px] font-extrabold leading-tight text-black shadow-[0_4px_16px_rgba(0,0,0,0.35)] ${className}`}>{children}</p>
}
/** Le texte d'un de ses posts, ou à défaut sa bio. */
const textOf = (p: Profile, i = 0, n = 140) => {
  const said = p.posts.map((x) => x.caption).filter(Boolean) as string[]
  return shortCaption(said[i] ?? said[0] ?? p.bio, n) || ''
}

function Tag({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${dark ? 'bg-black/70 text-white backdrop-blur' : 'bg-[#dafc68] text-black'}`}>{children}</span>
}
const In = ({ d = 0, children, className = '' }: { d?: number; children: ReactNode; className?: string }) => (
  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease, delay: d }} className={className}>{children}</motion.div>
)
const cap = (s?: string, n = 90) => shortCaption(s, n) || ''

/** Rejoue l'écran tant qu'il est à l'écran : chaque tour repart de zéro. */
function useLoop(ms: number) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { amount: 0.3 })
  const [k, setK] = useState(0)
  useEffect(() => { if (!seen) return; const t = setInterval(() => setK((x) => x + 1), ms); return () => clearInterval(t) }, [seen, ms])
  return { ref, k, seen }
}

/* ------------------------------------------------------------------ */

function RemakeScreen({ v, p, mode }: { v: Extract<Visual, { kind: 'remake' }>; p: Profile; mode: RemakeMode }) {
  const r = v.reel
  const hook = shortCaption(r.caption, 54) || v.about || 'La même accroche, avec tes mots'
  // Réagir, comme dans l'app : ta tête en haut, sa vidéo en bas, l'accroche à la jonction.
  if (mode === 'reaction') return (
    <div className="absolute inset-0 bg-black">
      <div className="absolute inset-x-0 top-0 h-[42%]"><Face p={p} className="h-full w-full" /></div>
      <div className="absolute inset-x-0 bottom-0 h-[58%]"><Vid reel={r} className="h-full w-full" /></div>
      <In d={0.5} className="absolute inset-x-5 top-[42%] -translate-y-1/2"><Hook>{hook}</Hook></In>
      <span className="absolute left-3 top-9"><Tag dark>Toi qui réagis</Tag></span>
      <span className="absolute bottom-4 left-3"><Tag dark>@{r.author} · {fmtViews(r.views)} vues</Tag></span>
    </div>
  )
  // Cloner : son reel, puis un balayage, et c'est toi dedans, sans caméra.
  if (mode === 'clone') return (
    <div className="absolute inset-0 bg-black">
      <Vid reel={r} className="absolute inset-0 h-full w-full" />
      <motion.div initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ duration: 1.6, ease: 'easeInOut', delay: 1.2 }} className="absolute inset-0"><Face p={p} className="h-full w-full" /></motion.div>
      <motion.span initial={{ left: '0%', opacity: 1 }} animate={{ left: '100%', opacity: [1, 1, 0] }} transition={{ duration: 1.6, ease: 'easeInOut', delay: 1.2 }} className="absolute inset-y-0 w-[3px] bg-[#dafc68] shadow-[0_0_18px_4px_rgba(218,252,104,0.65)]" />
      <span className="absolute left-3 top-9"><motion.span initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 1.2 }} className="block"><Tag dark>Le reel de @{r.author}</Tag></motion.span></span>
      <In d={3} className="absolute inset-x-4 bottom-8 text-center"><Tag>Toi dedans, ta voix, sans te filmer</Tag></In>
    </div>
  )
  // Le refaire avec ta tête : ta version plein écran, son accroche, et l'original en petit dans le coin.
  return (
    <div className="absolute inset-0 bg-black">
      <Face p={p} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60" />
      <In d={0.4} className="absolute inset-x-5 top-[16%]"><Hook>{hook}</Hook></In>
      <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.9, type: 'spring', stiffness: 220, damping: 18 }} className="absolute bottom-16 right-3 w-[78px] overflow-hidden rounded-lg ring-2 ring-white/80">
        <Vid reel={r} className="aspect-[9/16] w-full" />
        <span className="absolute inset-x-0 bottom-0 bg-black/70 px-1 py-0.5 text-center text-[8.5px] font-bold text-white">L’original · {fmtViews(r.views)}</span>
      </motion.div>
      <In d={1.5} className="absolute bottom-4 left-3 right-[92px] flex items-center gap-1.5"><Me p={p} size={24} /><p className="truncate text-[11px] font-bold text-white">@{p.handle}</p></In>
    </div>
  )
}

const TIERS = [['S', '#ff7f7f'], ['A', '#ffbf7f'], ['B', '#ffdf7f'], ['C', '#bfff7f'], ['D', '#7fbfff']] as const
const FORMAT_NAME: Record<string, string> = { classement: 'Classement', devine: 'Devine', pourcontre: 'Pour ou contre', questions: 'Questions' }

function FormatScreen({ r, p }: { r: Remake; p: Profile }) {
  const items = (r.items || []).slice(0, 5)
  return (
    <div className="absolute inset-0 flex flex-col bg-[#101114] text-white">
      <div className="flex h-[56%] flex-col px-3 pt-9">
      <p className="text-center text-[10px] font-bold uppercase tracking-[0.14em] text-[#dafc68]">{FORMAT_NAME[r.format]}</p>
      <p className="mt-1 line-clamp-2 text-center text-[13px] font-extrabold leading-tight">{r.title}</p>
      <div className="mt-2 min-h-0 flex-1 overflow-hidden">
        {r.format === 'classement' && (
          <div className="space-y-1">
            {TIERS.map(([t, c], i) => (
              <div key={t} className="flex h-[30px] overflow-hidden rounded-md bg-white/[0.06]">
                <span style={{ background: c }} className="flex w-8 shrink-0 items-center justify-center text-[13px] font-black text-black">{t}</span>
                {items[i] && <motion.span initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.6, ease }} className="m-1 flex items-center truncate rounded bg-white px-2 text-[10.5px] font-bold text-black">{items[i]}</motion.span>}
              </div>
            ))}
          </div>
        )}
        {r.format === 'devine' && (
          <div className="grid grid-cols-2 gap-1.5">
            {items.slice(0, 4).map((it, i) => (
              <div key={it} className="relative flex h-[66px] items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-neutral-600 to-neutral-800">
                <motion.span initial={{ filter: 'blur(8px)', opacity: 0.5 }} animate={{ filter: 'blur(0px)', opacity: 1 }} transition={{ delay: 1 + i * 0.8 }} className="px-2 text-center text-[12px] font-bold">{it}</motion.span>
                <motion.span initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 1 + i * 0.8 }} className="absolute text-3xl font-black text-white/70">?</motion.span>
              </div>
            ))}
          </div>
        )}
        {r.format === 'pourcontre' && (
          <div className="grid h-full grid-cols-2 gap-2">
            {(['Pour', 'Contre'] as const).map((side, s) => (
              <div key={side} className={`rounded-lg p-2 ${s ? 'bg-red-500/15' : 'bg-green-500/15'}`}>
                <p className={`text-center text-[12px] font-black ${s ? 'text-red-400' : 'text-green-400'}`}>{side.toUpperCase()}</p>
                {items.filter((_, i) => i % 2 === s).map((it, i) => <motion.p key={it} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + (i * 2 + s) * 0.6 }} className="mt-1.5 rounded bg-white px-1.5 py-1 text-[10.5px] font-semibold leading-tight text-black">{it}</motion.p>)}
              </div>
            ))}
          </div>
        )}
        {r.format === 'questions' && (
          <div className="space-y-1.5">
            {items.slice(0, 2).map((q, i) => (
              <motion.div key={q} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 + i * 0.9 }} className="overflow-hidden rounded-xl bg-white text-black">
                <p className="bg-gradient-to-r from-[#833ab4] via-[#fd1d1d] to-[#fcb045] px-2 py-1 text-center text-[9.5px] font-bold text-white">Pose-moi une question</p>
                <p className="px-2.5 py-2 text-[11.5px] font-semibold leading-snug">{q}</p>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      </div>
      {/* Toi, face caméra, sous le format : c'est ce que tu vas publier. */}
      <div className="relative min-h-0 flex-1">
        <Face p={p} i={1} className="absolute inset-0 h-full w-full" />
        {r.hook && <In d={0.8} className="absolute inset-x-3 bottom-4"><p className="text-center text-[12px] font-extrabold uppercase leading-tight text-white [text-shadow:0_1px_3px_#000,0_0_6px_#000]">{shortCaption(r.hook, 60)}</p></In>}
      </div>
    </div>
  )
}
function FormatsScreen({ v, p, k }: { v: Extract<Visual, { kind: 'formats' }>; p: Profile; k: number }) {
  const list = v.remakes.filter((r) => FORMAT_NAME[r.format])
  if (!list.length) return null
  const r = list[k % list.length]
  return <AnimatePresence mode="wait"><motion.div key={r.format} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0"><FormatScreen r={r} p={p} /></motion.div></AnimatePresence>
}

function WatchScreen({ v }: { v: Extract<Visual, { kind: 'watch' }> }) {
  return (
    <div className="absolute inset-0 bg-[#f4f4f2] px-3 pt-10 text-black">
      <p className="text-center text-[11px] font-bold">Tes concurrents, ce matin</p>
      <div className="mt-3 space-y-2">
        {v.people.slice(0, 4).map((c, i) => (
          <In key={c.handle} d={0.2 + i * 0.35} className="flex items-center gap-2.5 rounded-xl bg-white p-2 shadow-sm">
            <Pic src={c.best?.thumb} className="h-[78px] w-[46px] shrink-0 rounded-md" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5"><Pic src={c.photo} className="h-5 w-5 rounded-full" /><p className="truncate text-[11.5px] font-bold">@{c.handle}</p></div>
              <p className="mt-1 line-clamp-2 text-[10.5px] text-neutral-500">{cap(c.best?.caption, 60)}</p>
              {!!c.best?.views && <span className="mt-1 inline-block rounded-full bg-black px-2 py-0.5 text-[10px] font-bold text-white">{fmtViews(c.best.views)} vues</span>}
            </div>
          </In>
        ))}
      </div>
    </div>
  )
}

function LinkedinCard({ p, text, img, d = 0 }: { p: Profile; text: string; img?: string; d?: number }) {
  return (
    <In d={d} className="rounded-xl bg-white p-3 text-black shadow-md">
      <div className="flex items-center gap-2"><Me p={p} size={30} /><div className="min-w-0"><p className="truncate text-[12px] font-bold">{p.name || p.handle}</p><p className="text-[10px] text-neutral-500">Maintenant</p></div><span className="ml-auto"><NetDot n="linkedin" size={20} /></span></div>
      <p className="mt-2 line-clamp-4 text-[11.5px] leading-snug"><Typed text={text} speed={16} delay={d + 0.3} /></p>
      {img && <Pic src={img} className="mt-2 h-[110px] w-full rounded-md" />}
      <div className="mt-2 flex gap-4 text-neutral-500"><ThumbsUp className="h-3.5 w-3.5" /><MessageCircle className="h-3.5 w-3.5" /><Repeat2 className="h-3.5 w-3.5" /><Send className="h-3.5 w-3.5" /></div>
    </In>
  )
}

function PostTile({ post, className = '' }: { post: ProfilePost; className?: string }) {
  return (
    <div className={`${/\babsolute\b/.test(className) ? '' : 'relative'} overflow-hidden rounded-xl ${className}`}>
      <Pic src={post.thumb} className="absolute inset-0 h-full w-full" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
      {!!post.views && <span className="absolute bottom-2 left-2 flex items-center gap-1 text-[11px] font-bold text-white"><Play className="h-3 w-3 fill-white" />{fmtViews(post.views)}</span>}
    </div>
  )
}

/** Son post, publié pour de vrai : sur LinkedIn, sur X et sur Threads, chacun avec son look. */
function NetsScreen({ post, p }: { post: ProfilePost; p: Profile }) {
  const name = p.name || p.handle
  return (
    <div className="absolute inset-0 space-y-2 bg-[#f3f2ef] px-2.5 pt-9 text-black">
      <In d={0.1} className="rounded-xl bg-white p-2.5 shadow-sm">
        <div className="flex items-center gap-2"><Me p={p} size={28} /><div className="min-w-0 leading-tight"><p className="truncate text-[11.5px] font-bold">{name}</p><p className="truncate text-[9.5px] text-neutral-500">{p.job ? `${p.job} · ` : ''}1 h</p></div><span className="ml-auto"><NetDot n="linkedin" size={18} /></span></div>
        <p className="mt-1.5 line-clamp-3 text-[10.5px] leading-snug">{textOf(p, 0, 160)}</p>
        <Pic src={post.thumb} className="mt-1.5 h-[92px] w-full rounded-md" />
        <div className="mt-1.5 flex gap-4 text-neutral-500"><ThumbsUp className="h-3 w-3" /><MessageCircle className="h-3 w-3" /><Repeat2 className="h-3 w-3" /><Send className="h-3 w-3" /></div>
      </In>
      <In d={0.9} className="rounded-xl bg-white p-2.5 shadow-sm">
        <div className="flex gap-2"><Me p={p} size={26} /><div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate text-[11px] leading-tight"><b className="truncate">{name}</b><span className="truncate text-neutral-500">@{p.handle} · 1 h</span><span className="ml-auto shrink-0"><NetDot n="twitter" size={15} /></span></p>
          <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug">{textOf(p, 1, 110)}</p>
          <Pic src={(shotsOf(p)[1] ?? post).thumb} className="mt-1.5 h-[64px] w-full rounded-lg" />
        </div></div>
      </In>
      <In d={1.7} className="rounded-xl bg-white p-2.5 shadow-sm">
        <div className="flex gap-2"><Me p={p} size={26} /><div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[11px] leading-tight"><b className="truncate">{p.handle}</b><span className="text-neutral-400">2 h</span><span className="ml-auto flex items-center gap-1.5 text-neutral-400"><MoreHorizontal className="h-3 w-3" /><NetDot n="threads" size={15} /></span></p>
          <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug">{textOf(p, 2, 110)}</p>
        </div></div>
      </In>
      <In d={2.4} className="flex items-center justify-center gap-1.5 pt-0.5 text-[10px] font-semibold text-neutral-500">Et aussi {(['instagram', 'tiktok', 'youtube', 'facebook'] as const).map((n) => <NetDot key={n} n={n} size={15} />)}</In>
    </div>
  )
}

/** LinkedIn : le post sans lien (un lien dans le post coupe sa portée), et le lien suivi en premier commentaire. */
function LinkScreen({ post, p }: { post: ProfilePost; p: Profile }) {
  const name = p.name || p.handle
  return (
    <div className="absolute inset-0 bg-[#f3f2ef] px-2.5 pt-9 text-black">
      <div className="rounded-xl bg-white p-2.5 shadow-sm">
        <div className="flex items-center gap-2"><Me p={p} size={28} /><div className="min-w-0 leading-tight"><p className="truncate text-[11.5px] font-bold">{name}</p><p className="text-[9.5px] text-neutral-500">1 h</p></div><span className="ml-auto"><NetDot n="linkedin" size={18} /></span></div>
        <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-snug">{textOf(p, 0, 110)}</p>
        <PostTile post={post} className="mt-1.5 h-[150px] w-full" />
        <div className="mt-1.5 flex gap-4 border-b border-neutral-100 pb-1.5 text-neutral-500"><ThumbsUp className="h-3 w-3" /><MessageCircle className="h-3 w-3" /><Repeat2 className="h-3 w-3" /><Send className="h-3 w-3" /></div>
        <In d={0.7} className="mt-2 flex gap-1.5">
          <Me p={p} size={22} />
          <div className="min-w-0 flex-1 rounded-lg rounded-tl-none bg-[#f2f2f2] px-2 py-1.5">
            <p className="flex items-center gap-1 text-[10px] font-bold">{name} <span className="rounded bg-neutral-600 px-1 text-[8px] font-semibold text-white">Auteur</span></p>
            <p className="mt-0.5 text-[10.5px]">Le lien est ici 👉</p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-[#0a66c2]"><Link2 className="h-3 w-3" />graab.me/{slugOf(p.handle)} <span className="rounded bg-[#dafc68] px-1 text-[9px] text-black">suivi</span></p>
          </div>
        </In>
        <In d={1.1} className="mt-1 pl-7 text-[9.5px] font-semibold text-neutral-400">Premier commentaire, posté tout seul par Empire</In>
      </div>
      <In d={1.6} className="mt-2.5 rounded-xl bg-black p-3 text-white"><p className="text-[11.5px] font-bold">Chaque clic est compté</p><p className="mt-0.5 text-[10.5px] text-white/70">Tu vois quel post t’amène des rendez-vous et des ventes.</p></In>
    </div>
  )
}

/** Un nouvel abonné de son compte reçoit son message, et lui répond. */
function WelcomeScreen({ v, p }: { v: Extract<Visual, { kind: 'welcome' }>; p: Profile }) {
  const who = 'marie.guibaud'
  return (
    <div className="absolute inset-0 flex flex-col bg-white text-black">
      <div className="flex items-center gap-2 border-b border-neutral-200 px-3 pb-2.5 pt-10"><ChevronLeft size={18} /><Avatar name="marie" size={30} /><div className="min-w-0"><p className="truncate text-[12.5px] font-semibold leading-none">{who}</p><p className="mt-0.5 text-[9.5px] text-neutral-500">Abonnée à @{p.handle} depuis 2 min</p></div></div>
      <div className="flex-1 space-y-2 p-3">
        <In d={0.2} className="flex flex-col items-center gap-1 py-1"><Avatar name="marie" size={54} /><p className="text-[12px] font-bold">{who}</p><p className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[9.5px] text-neutral-500">vient de s’abonner à ton compte</p></In>
        <In d={0.9} className="ml-auto flex max-w-[86%] items-end gap-1.5"><p className="rounded-[18px] rounded-br-md bg-[#3797f0] px-3 py-2 text-[11.5px] leading-snug text-white">Salut Marie, merci pour le follow ! Tu es là pour quoi : du contenu gratuit, ou te faire aider ?</p><Me p={p} size={20} /></In>
        <In d={1.3} className="text-right text-[9px] text-neutral-400">Envoyé depuis @{p.handle} par Empire</In>
        <In d={2.2} className="flex max-w-[82%] items-end gap-1.5"><Avatar name="marie" size={20} /><p className="rounded-[18px] rounded-bl-md bg-[#efefef] px-3 py-2 text-[11.5px] leading-snug">Me faire aider, j’ai un projet 🙂</p></In>
        <In d={2.9} className="mx-auto w-fit"><Tag><Check className="h-3 w-3" strokeWidth={3} /> Rangée dans tes leads</Tag></In>
      </div>
      <p className="pb-3 text-center text-[9.5px] text-neutral-400">Exemple : ton message, tu l’écris une fois dans Empire</p>
    </div>
  )
}

const SALES_OFFER = 'Je prends de nouveaux clients ce mois-ci.'
const SALES_CTA = 'Écris-moi « INFO » en message.'
const SALES_STEPS = ['Post de vente', 'Story de vente', 'Reel de vente', 'Sur LinkedIn', 'En post texte'] as const
/** Le même message de vente, décliné : post dans sa grille, story, reel, post LinkedIn, post texte. Il revient chaque semaine. */
function SalesScreen({ v, p }: { v: Extract<Visual, { kind: 'sales' }>; p: Profile }) {
  const [k, setK] = useState(0)
  useEffect(() => { const t = setInterval(() => setK((x) => Math.min(SALES_STEPS.length - 1, x + 1)), 1800); return () => clearInterval(t) }, [])
  const name = p.name || p.handle
  return (
    <div className="absolute inset-0 bg-white text-black">
      <div className="absolute inset-x-3 top-9 z-10 flex gap-1">{SALES_STEPS.map((x, i) => <span key={x} className={`h-[3px] flex-1 rounded-full ${i <= k ? 'bg-[#dafc68]' : 'bg-black/15'}`} />)}</div>
      <div className="absolute left-1/2 top-[46px] z-10 -translate-x-1/2"><AnimatePresence mode="wait"><motion.span key={k} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="block"><Tag dark>{SALES_STEPS[k]}</Tag></motion.span></AnimatePresence></div>
      <AnimatePresence mode="wait">
        <motion.div key={k} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0">
          {k === 0 && (
            <div className="absolute inset-0 px-2 pt-[78px]">
              <div className="flex items-center gap-2 px-1"><Me p={p} size={30} /><div><p className="text-[11.5px] font-bold">@{p.handle}</p><p className="text-[9.5px] text-neutral-500">{p.followers != null ? `${fmtViews(p.followers)} abonnés` : ''}</p></div></div>
              <div className="mt-2 grid grid-cols-3 gap-0.5">
                <div className="flex aspect-[3/4] flex-col items-center justify-center bg-black p-1.5 text-center ring-2 ring-[#dafc68]"><p className="text-[10px] font-extrabold leading-tight text-[#dafc68]">{SALES_OFFER}</p></div>
                {v.posts.slice(0, 8).map((x) => <Pic key={x.id} src={x.thumb} className="aspect-[3/4] w-full" />)}
              </div>
            </div>
          )}
          {k === 1 && (
            <div className="absolute inset-0 bg-black">
              <Face p={p} className="absolute inset-0 h-full w-full opacity-90" />
              <div className="absolute inset-x-0 top-[72px] flex items-center gap-1.5 px-3"><Me p={p} size={24} /><p className="text-[11px] font-bold text-white">{p.handle}</p><span className="text-[10px] text-white/70">2 h</span></div>
              <p className="absolute inset-x-5 top-[38%] rounded-xl bg-white px-3 py-2 text-center text-[15px] font-extrabold leading-tight">{SALES_OFFER}</p>
              <p className="absolute inset-x-6 bottom-12 rounded-full bg-[#dafc68] py-2 text-center text-[11px] font-bold">Réponds « INFO » 👇</p>
            </div>
          )}
          {k === 2 && (
            <div className="absolute inset-0 bg-black">
              <Face p={p} i={1} className="absolute inset-0 h-full w-full" />
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70" />
              <div className="absolute inset-x-5 top-[22%]"><Hook>{SALES_OFFER}</Hook></div>
              <p className="absolute inset-x-3 bottom-[18%] text-center text-[13px] font-extrabold uppercase leading-tight text-white [text-shadow:0_1px_3px_#000]">{SALES_CTA}</p>
              <div className="absolute bottom-4 left-3 flex items-center gap-1.5"><Me p={p} size={22} /><p className="text-[11px] font-bold text-white">@{p.handle}</p></div>
            </div>
          )}
          {k === 3 && (
            <div className="absolute inset-0 bg-[#f3f2ef] px-2.5 pt-[78px]">
              <div className="rounded-xl bg-white p-2.5 shadow-sm">
                <div className="flex items-center gap-2"><Me p={p} size={28} /><div className="min-w-0 leading-tight"><p className="truncate text-[11.5px] font-bold">{name}</p><p className="text-[9.5px] text-neutral-500">1 h</p></div><span className="ml-auto"><NetDot n="linkedin" size={18} /></span></div>
                <p className="mt-2 text-[11px] leading-snug"><b>{SALES_OFFER}</b><br />{textOf(p, 0, 90)}<br /><br />{SALES_CTA}</p>
                <Face p={p} i={2} className="mt-2 h-[150px] w-full rounded-md" />
              </div>
            </div>
          )}
          {k === 4 && (
            <div className="absolute inset-0 bg-white px-3 pt-[80px]">
              <div className="flex gap-2"><Me p={p} size={30} /><div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 text-[11.5px] leading-tight"><b className="truncate">{name}</b><span className="truncate text-neutral-500">@{p.handle} · 1 h</span><span className="ml-auto"><NetDot n="twitter" size={15} /></span></p>
                <p className="mt-1 text-[12px] leading-snug">{SALES_OFFER}<br /><br />{SALES_CTA}</p>
              </div></div>
              <div className="mt-4 rounded-xl bg-black p-3 text-white"><p className="text-[11.5px] font-bold">Le même message, partout</p><p className="mt-0.5 text-[10.5px] text-white/70">Empire le republie chaque semaine, sans que tu le reprogrammes.</p></div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}


function Screen({ v, p, mode, k }: { v: Visual; p: Profile; mode: RemakeMode; k: number }) {
  switch (v.kind) {
    case 'remake': return <RemakeScreen v={v} p={p} mode={mode} />
    case 'formats': return <FormatsScreen v={v} p={p} k={k} />
    case 'watch': return <WatchScreen v={v} />
    case 'cascade': return (
      <div className="absolute inset-0 flex flex-col gap-2 bg-[#f3f2ef] px-3 pt-10">
        <In className="flex items-center gap-2"><PostTile post={v.post} className="h-[120px] w-[68px] shrink-0" /><p className="text-[11.5px] font-semibold text-neutral-600">{v.toLinkedin ? 'Ta vidéo' : 'Ton post LinkedIn'} · {fmtViews(v.post.views)} vues</p></In>
        <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.5 }} className="mx-auto h-5 w-0.5 origin-top bg-[#dafc68]" />
        {v.toLinkedin
          ? <LinkedinCard p={p} text={cap(v.post.caption, 220) || 'Ta vidéo, réécrite en post.'} d={0.8} />
          : <In d={0.8} className="relative flex h-[300px] items-center justify-center overflow-hidden rounded-xl bg-black"><Me p={p} size={90} ring /><p className="absolute inset-x-3 bottom-4 text-center text-[13px] font-extrabold text-white">{cap(v.post.caption, 60)}</p></In>}
        <p className="text-center text-[10.5px] text-neutral-500">Écrit par Empire à partir de {v.toLinkedin ? 'ta vidéo' : 'ton post'}</p>
      </div>
    )
    case 'repost': return (
      <div className="absolute inset-0 bg-black">
        <PostTile post={v.post} className="absolute inset-0 rounded-none" />
        <In d={0.4} className="absolute left-3 right-3 top-10 flex flex-wrap gap-1.5"><Tag><Repeat2 className="h-3 w-3" /> Republié automatiquement</Tag></In>
        <In d={0.9} className="absolute inset-x-3 bottom-10 rounded-xl bg-white/95 p-3 text-black"><p className="text-[12px] font-bold">{cap(v.post.caption, 70) || 'Ton post'}</p><p className="mt-1 text-[11px] text-neutral-600">Il avait fait {fmtViews(v.post.views)} vues. Empire le republie, il repart chercher des vues.</p></In>
      </div>
    )
    case 'nets': return <NetsScreen post={v.post} p={p} />
    case 'trial': return (
      <div className="absolute inset-0 bg-black">
        <PostTile post={v.post} className="absolute inset-0 rounded-none" />
        <In d={0.3} className="absolute left-3 top-10"><Tag>Reel d’essai · montré aux non-abonnés</Tag></In>
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.span key={i} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8 + i * 0.35 }} style={{ left: `${[8, 70, 14, 66, 40][i]}%`, top: `${[30, 38, 55, 62, 76][i]}%` }} className="absolute flex flex-col items-center">
            <span className="rounded-full ring-2 ring-white"><Avatar name={['paul', 'lea', 'marc', 'sarah', 'hugo'][i]} size={36} /></span>
            <span className="mt-0.5 rounded bg-black/70 px-1 text-[9px] font-bold text-white">Pas abonné</span>
          </motion.span>
        ))}
      </div>
    )
    case 'link': return <LinkScreen post={v.post} p={p} />
    case 'welcome': return <WelcomeScreen v={v} p={p} />
    case 'keyword': return (
      <div className="absolute inset-0 flex flex-col bg-white text-black">
        <PostTile post={v.post} className="mt-8 h-[230px] w-full rounded-none" />
        <div className="space-y-2 p-3">
          <p className="flex items-center gap-1 text-[11px] font-bold"><Heart className="h-3.5 w-3.5" /><MessageCircle className="h-3.5 w-3.5" /> {fmtViews(v.comments)} commentaires</p>
          <In d={0.5} className="flex items-center gap-2"><Avatar name="theo" size={24} /><p className="text-[12px]"><b>theo.martin</b> commente ton mot</p></In>
          <In d={1.3} className="ml-auto flex max-w-[85%] items-end gap-1.5"><p className="rounded-[18px] rounded-br-md bg-[#3797f0] px-3 py-2 text-[12px] text-white">Voici ta ressource, comme promis</p><Me p={p} size={20} /></In>
          <In d={1.9} className="text-center text-[10.5px] text-neutral-500">Envoyé en DM, tout seul, à chaque commentaire</In>
        </div>
      </div>
    )
    case 'sales': return <SalesScreen v={v} p={p} />
    case 'mail': return (
      <div className="absolute inset-0 bg-white px-3 pt-10 text-black">
        <p className="text-[10.5px] text-neutral-500">Newsletter · de {p.name || p.handle}</p>
        <p className="mt-1 text-[14px] font-extrabold leading-tight">{v.subject}</p>
        {v.post && <Pic src={v.post.thumb} className="mt-2 h-[120px] w-full rounded-lg" />}
        <p className="mt-2 text-[11.5px] leading-relaxed text-neutral-700"><Typed text={shortCaption(v.body, 320)} speed={10} delay={0.4} /></p>
      </div>
    )
    case 'long': return (
      <div className="absolute inset-0 flex flex-col bg-[#111] px-3 pt-12 text-white">
        <div className="relative flex h-[120px] items-center justify-center rounded-lg bg-gradient-to-br from-neutral-700 to-neutral-900"><Me p={p} size={70} /><span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 text-[10px]">Ta vidéo longue</span></div>
        <div className="relative mt-3 h-2 rounded-full bg-white/15">{[0.18, 0.41, 0.63, 0.86].map((x, i) => <motion.span key={x} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.4 + i * 0.3 }} style={{ left: `${x * 100}%` }} className="absolute -top-1.5 h-5 w-0.5 bg-[#dafc68]" />)}</div>
        <div className="mt-4 grid grid-cols-4 gap-1.5">{[0, 1, 2, 3].map((i) => <In key={i} d={1.4 + i * 0.25} className="flex aspect-[9/16] items-center justify-center rounded-md bg-gradient-to-b from-neutral-600 to-neutral-800"><Scissors className="h-4 w-4 text-[#dafc68]" /></In>)}</div>
        <p className="mt-3 text-center text-[11px] text-white/70">Notre équipe la monte et la découpe en reels</p>
      </div>
    )
    case 'shoot': return (
      <div className="absolute inset-0 bg-[#f4f4f2] px-3 pt-10 text-black">
        <p className="text-center text-[11px] font-bold">Avec une photo de toi</p>
        <In d={0.3} className="relative mt-2 h-[120px] overflow-hidden rounded-lg bg-black"><Pic src={p.photo} className="absolute right-0 top-0 h-full w-1/2 object-top" /><p className="absolute left-2 top-1/2 w-1/2 -translate-y-1/2 text-[14px] font-black leading-tight text-white">{cap(v.post?.caption, 40) || p.name}</p><span className="absolute bottom-1 left-2 text-[9px] text-white/70">Miniature YouTube</span></In>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <In d={0.8} className="relative aspect-[9/16] overflow-hidden rounded-lg"><Pic src={p.photo} className="absolute inset-0 h-full w-full saturate-150" /><span className="absolute bottom-1 left-1.5 text-[9px] font-bold text-white drop-shadow">Couverture du reel</span></In>
          <In d={1.2} className="relative aspect-[9/16] overflow-hidden rounded-lg bg-white"><Pic src={p.photo} className="absolute inset-x-0 top-0 h-2/3 w-full grayscale" /><span className="absolute bottom-1 left-1.5 text-[9px] font-bold">Image du post</span></In>
        </div>
      </div>
    )
  }
}

/** Le téléphone de l'analyse : l'écran de la recommandation, fait avec son compte, qui se rejoue tant qu'on le regarde. */
export function PersonaPhone({ v, p, mode = 'copy', scale = 0.6 }: { v: Visual; p: Profile; mode?: RemakeMode; scale?: number }) {
  const { ref, k } = useLoop(v.kind === 'formats' ? 5000 : 9000)
  return (
    <div ref={ref} className="relative mx-auto w-fit">
      <Phone scale={scale}>
        <AnimatePresence mode="wait">
          <motion.div key={`${v.kind}-${mode}-${k}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0 overflow-hidden">
            <Screen v={v} p={p} mode={mode} k={k} />
          </motion.div>
        </AnimatePresence>
      </Phone>
    </div>
  )
}
