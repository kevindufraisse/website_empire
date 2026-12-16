'use client'

/**
 * Les écrans de l'analyse, faits avec le compte de la personne : sa photo, son nom, ses vrais posts, la vraie vidéo
 * de son concurrent, son post refait dans le format proposé. Pour qu'elle voie ce qu'elle va avoir, pas un exemple.
 * Aucun chiffre inventé : seulement ceux de son compte et de ses concurrents.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import { Check, ChevronLeft, Heart, Link2, MessageCircle, Play, Repeat2, Scissors, Send, ThumbsUp } from 'lucide-react'
import { Phone, Typed, ease } from './phone'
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
  if (mode === 'reaction') return (
    <div className="absolute inset-0 flex flex-col bg-black">
      <div className="relative h-[58%] overflow-hidden"><Vid reel={r} className="absolute inset-0 h-full w-full" /><span className="absolute left-3 top-9"><Tag dark>@{r.author} · {fmtViews(r.views)} vues</Tag></span></div>
      <div className="relative flex flex-1 items-center justify-center bg-gradient-to-b from-[#1b1c1f] to-black">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.3 }}><Me p={p} size={120} ring /></motion.div>
        <span className="absolute bottom-4 left-1/2 -translate-x-1/2"><Tag>Ta réaction, face caméra</Tag></span>
      </div>
    </div>
  )
  if (mode === 'clone') return (
    <div className="absolute inset-0 bg-black">
      <Vid reel={r} className="absolute inset-0 h-full w-full opacity-80" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/80" />
      <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 0.5 }} className="absolute left-1/2 top-[24%] -translate-x-1/2"><Me p={p} size={128} ring /></motion.div>
      <In d={1.1} className="absolute inset-x-4 bottom-8 text-center"><Tag>Ton visage, ta voix, sans te filmer</Tag><p className="mt-2 text-[12px] text-white/80">Sur le reel de @{r.author}</p></In>
    </div>
  )
  return (
    <div className="absolute inset-0 flex flex-col bg-black">
      <div className="relative h-[55%] overflow-hidden"><Vid reel={r} className="absolute inset-0 h-full w-full" /><span className="absolute left-3 top-9"><Tag dark>@{r.author} · {fmtViews(r.views)} vues</Tag></span></div>
      <div className="flex flex-1 flex-col gap-2 bg-[#f6f6f4] p-3.5 text-black">
        <div className="flex items-center gap-2"><Me p={p} size={30} /><p className="text-[12px] font-bold">Ton script, écrit par Empire</p><span className="ml-auto flex items-center gap-1 text-[10px] font-bold text-red-500"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />REC</span></div>
        <p className="rounded-xl bg-white p-3 text-[12.5px] leading-snug shadow-sm"><Typed text={v.about ? `${v.about}. Même accroche, même rythme : tu le dis avec tes mots.` : `Même accroche, même rythme que le reel de @${r.author} : tu le dis avec tes mots.`} speed={22} /></p>
        <p className="mt-auto text-[11px] text-neutral-500">Tu te filmes, Empire monte la vidéo.</p>
      </div>
    </div>
  )
}

const TIERS = [['S', '#ff7f7f'], ['A', '#ffbf7f'], ['B', '#ffdf7f'], ['C', '#bfff7f'], ['D', '#7fbfff']] as const
const FORMAT_NAME: Record<string, string> = { classement: 'Classement', devine: 'Devine', pourcontre: 'Pour ou contre', questions: 'Questions' }

function FormatScreen({ r, p }: { r: Remake; p: Profile }) {
  const items = (r.items || []).slice(0, 5)
  return (
    <div className="absolute inset-0 flex flex-col bg-[#101114] px-3 pb-3 pt-10 text-white">
      <p className="text-center text-[10px] font-bold uppercase tracking-[0.14em] text-[#dafc68]">{FORMAT_NAME[r.format]}</p>
      <p className="mt-1 text-center text-[14px] font-extrabold leading-tight">{r.title}</p>
      <div className="mt-3 flex-1">
        {r.format === 'classement' && (
          <div className="space-y-1">
            {TIERS.map(([t, c], i) => (
              <div key={t} className="flex h-[52px] overflow-hidden rounded-md bg-white/[0.06]">
                <span style={{ background: c }} className="flex w-9 shrink-0 items-center justify-center text-[15px] font-black text-black">{t}</span>
                {items[i] && <motion.span initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.6, ease }} className="m-1.5 flex items-center rounded bg-white px-2 text-[11px] font-bold text-black">{items[i]}</motion.span>}
              </div>
            ))}
          </div>
        )}
        {r.format === 'devine' && (
          <div className="grid grid-cols-2 gap-2">
            {items.slice(0, 4).map((it, i) => (
              <div key={it} className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-neutral-600 to-neutral-800">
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
          <div className="space-y-2">
            {items.slice(0, 3).map((q, i) => (
              <motion.div key={q} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 + i * 0.9 }} className="overflow-hidden rounded-xl bg-white text-black">
                <p className="bg-gradient-to-r from-[#833ab4] via-[#fd1d1d] to-[#fcb045] px-2 py-1 text-center text-[9.5px] font-bold text-white">Pose-moi une question</p>
                <p className="px-2.5 py-2 text-[11.5px] font-semibold leading-snug">{q}</p>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2 rounded-full bg-white/10 p-1 pr-3"><Me p={p} size={30} /><p className="truncate text-[11px]">{r.hook ? `« ${r.hook} »` : `@${p.handle}, face caméra`}</p></div>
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

const SEVEN = ['instagram', 'tiktok', 'youtube', 'linkedin', 'facebook', 'threads', 'twitter'] as const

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
    case 'nets': return (
      <div className="absolute inset-0 flex flex-col items-center bg-[#f4f4f2] px-3 pt-12">
        <PostTile post={v.post} className="h-[260px] w-[150px]" />
        <div className="mt-4 grid grid-cols-4 gap-2.5">
          {SEVEN.map((n, i) => (
            <motion.span key={n} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.4 + i * 0.25 }} className="relative">
              <NetDot n={n} size={38} />
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#dafc68]"><Check className="h-2.5 w-2.5" strokeWidth={3.5} /></span>
            </motion.span>
          ))}
        </div>
        <p className="mt-3 text-[11.5px] font-semibold text-neutral-600">Publié partout, sans rien refaire</p>
      </div>
    )
    case 'trial': return (
      <div className="absolute inset-0 bg-black">
        <PostTile post={v.post} className="absolute inset-0 rounded-none" />
        <In d={0.3} className="absolute left-3 top-10"><Tag>Reel d’essai · montré aux non-abonnés</Tag></In>
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.span key={i} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8 + i * 0.35 }} style={{ left: `${[8, 70, 14, 66, 40][i]}%`, top: `${[30, 38, 55, 62, 76][i]}%` }} className="absolute flex flex-col items-center">
            <span className="h-9 w-9 rounded-full bg-gradient-to-br from-neutral-300 to-neutral-500 ring-2 ring-white" />
            <span className="mt-0.5 rounded bg-black/70 px-1 text-[9px] font-bold text-white">Pas abonné</span>
          </motion.span>
        ))}
      </div>
    )
    case 'link': return (
      <div className="absolute inset-0 bg-[#f4f4f2] px-3 pt-10 text-black">
        <div className="rounded-xl bg-white p-3 shadow-md">
          <div className="flex items-center gap-2"><Me p={p} size={28} /><p className="text-[12px] font-bold">{p.name || p.handle}</p></div>
          <PostTile post={v.post} className="mt-2 h-[200px] w-full" />
          <p className="mt-2 line-clamp-2 text-[11.5px]">{cap(v.post.caption, 80)}</p>
          <In d={0.6} className="mt-2 flex items-center gap-1.5 text-[12px] font-bold text-[#0a66c2]"><Link2 className="h-3.5 w-3.5" />graab.me/{slugOf(p.handle)} <span className="rounded bg-[#dafc68] px-1.5 text-[10px] text-black">suivi</span></In>
        </div>
        <In d={1.2} className="mt-3 rounded-xl bg-black p-3 text-white"><p className="text-[11.5px] font-bold">Chaque clic est compté</p><p className="mt-0.5 text-[11px] text-white/70">Tu vois quel post t’amène des rendez-vous et des ventes.</p></In>
      </div>
    )
    case 'welcome': return (
      <div className="absolute inset-0 flex flex-col bg-white text-black">
        <div className="flex items-center gap-2 border-b border-neutral-200 px-3 pb-2.5 pt-10"><ChevronLeft size={18} /><span className="h-7 w-7 rounded-full bg-gradient-to-br from-neutral-300 to-neutral-500" /><div><p className="text-[12.5px] font-semibold leading-none">Nouvel abonné</p><p className="mt-0.5 text-[9.5px] text-neutral-500">vient de s’abonner à @{p.handle}</p></div></div>
        <div className="flex-1 space-y-2 p-3">
          <In d={0.2} className="mx-auto w-fit rounded-full bg-neutral-100 px-2.5 py-1 text-[10px] text-neutral-500">{v.gained ? `+${fmtViews(v.gained)} nouveaux abonnés depuis ta dernière visite` : `${fmtViews(v.followers)} abonnés`}</In>
          <In d={0.6} className="ml-auto flex max-w-[85%] items-end gap-1.5"><p className="rounded-[18px] rounded-br-md bg-[#3797f0] px-3 py-2 text-[12px] leading-snug text-white">Salut, merci pour le follow ! Tu es là pour quoi : du contenu gratuit, ou te faire aider ?</p><Me p={p} size={20} /></In>
          <In d={1.8} className="max-w-[80%] rounded-[18px] rounded-bl-md bg-[#efefef] px-3 py-2 text-[12px] leading-snug">Me faire aider, j’ai un projet</In>
          <In d={2.4} className="mx-auto w-fit"><Tag>Nouveau lead</Tag></In>
        </div>
        <p className="pb-3 text-center text-[10px] text-neutral-400">Exemple de message, écrit avec toi dans Empire</p>
      </div>
    )
    case 'keyword': return (
      <div className="absolute inset-0 flex flex-col bg-white text-black">
        <PostTile post={v.post} className="mt-8 h-[230px] w-full rounded-none" />
        <div className="space-y-2 p-3">
          <p className="flex items-center gap-1 text-[11px] font-bold"><Heart className="h-3.5 w-3.5" /><MessageCircle className="h-3.5 w-3.5" /> {fmtViews(v.comments)} commentaires</p>
          <In d={0.5} className="flex items-center gap-2"><span className="h-6 w-6 rounded-full bg-neutral-300" /><p className="text-[12px]"><b>un abonné</b> commente ton mot</p></In>
          <In d={1.3} className="ml-auto flex max-w-[85%] items-end gap-1.5"><p className="rounded-[18px] rounded-br-md bg-[#3797f0] px-3 py-2 text-[12px] text-white">Voici ta ressource, comme promis</p><Me p={p} size={20} /></In>
          <In d={1.9} className="text-center text-[10.5px] text-neutral-500">Envoyé en DM, tout seul, à chaque commentaire</In>
        </div>
      </div>
    )
    case 'sales': return (
      <div className="absolute inset-0 bg-white px-2 pt-10 text-black">
        <div className="flex items-center gap-2 px-1"><Me p={p} size={34} /><div><p className="text-[12px] font-bold">@{p.handle}</p><p className="text-[10px] text-neutral-500">{p.followers != null ? `${fmtViews(p.followers)} abonnés` : ''}</p></div></div>
        <div className="mt-3 grid grid-cols-3 gap-0.5">
          <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.6, type: 'spring', stiffness: 220, damping: 18 }} className="flex aspect-[3/4] flex-col items-center justify-center bg-black p-1 text-center ring-2 ring-[#dafc68]"><p className="text-[10px] font-extrabold text-[#dafc68]">POST DE VENTE</p><p className="mt-1 text-[9px] text-white">Ton offre, chaque semaine</p></motion.div>
          {v.posts.slice(0, 8).map((x) => <Pic key={x.id} src={x.thumb} className="aspect-[3/4] w-full" />)}
        </div>
        <p className="mt-3 text-center text-[11px] text-neutral-500">Story, carrousel ou reel de vente, republiés tout seuls</p>
      </div>
    )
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
