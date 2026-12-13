'use client'

/**
 * L'effet « waouh » de l'accueil (Kevin, 13 décembre 2026) :
 * - LiveReveal : pendant qu'Empire lit son compte, ce qu'il trouve apparaît en direct, ligne par ligne
 *   (son post le plus vu, ce qu'il fait, ses concurrents un par un), puis « ton mois est prêt ».
 * - MonthReveal : son mois de contenus, avec ses posts, sa tête et les reels de ses concurrents.
 *   La première semaine est lisible, la suite est floutée : il crée son compte pour la récupérer.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight, Check, Clapperboard, FileText, HelpCircle, LayoutGrid, Lock, Mail, MessageSquare, Repeat2 } from 'lucide-react'
import { Modal } from './gates'
import { median } from './insight'
import { captionedPosts, fetchViralMany, fmtViews, shortCaption, useCompetitors, useInsight, type AutoCompetitor, type Profile } from './profile'

const ease = [0.22, 1, 0.36, 1] as const

function CountUp({ to, ms = 1100 }: { to: number; ms?: number }) {
  const still = useReducedMotion()
  const [v, setV] = useState(still ? to : 0)
  useEffect(() => {
    if (still) { setV(to); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms)
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, ms, still])
  return <span className="tabular-nums">{fmtViews(v)}</span>
}

function Img({ src, className = '' }: { src?: string | null; className?: string }) {
  const [bad, setBad] = useState(false)
  if (!src || bad) return <span className={`block bg-gradient-to-b from-white/10 to-white/[0.03] ${className}`} />
  return <img src={src} alt="" onError={() => setBad(true)} className={`object-cover ${className}`} />
}

type RowState = 'wait' | 'busy' | 'done'

function Row({ state, title, children, i }: { state: RowState; title: string; children?: ReactNode; i: number }) {
  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease, delay: i * 0.06 }}
      className={`relative flex items-center gap-3 overflow-hidden rounded-xl px-2.5 py-2 transition-colors duration-300 ${state === 'busy' ? 'bg-empire/[0.06]' : ''}`}>
      {state === 'busy' && <motion.span aria-hidden className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-empire/10 to-transparent" animate={{ x: ['-6rem', '40rem'] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }} />}
      <span className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${state === 'done' ? 'bg-empire' : state === 'busy' ? '' : 'bg-white/[0.06] ring-1 ring-white/10'}`}>
        {state === 'done'
          ? <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 15 }}><Check className="h-3.5 w-3.5 text-black" strokeWidth={3.5} /></motion.span>
          : state === 'busy' ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-empire border-t-transparent" /> : null}
      </span>
      <div className="relative min-w-0 flex-1">
        <p className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${state === 'wait' ? 'text-neutral-600' : 'text-neutral-400'}`}>{title}</p>
        <div className={`mt-0.5 min-h-[20px] text-[13.5px] ${state === 'wait' ? 'text-neutral-600' : 'text-white'}`}>{children}</div>
      </div>
    </motion.li>
  )
}

/** Ses concurrents qui arrivent un par un, chacun avec les vues de son meilleur reel. */
function CompetitorFaces({ list }: { list: AutoCompetitor[] }) {
  const top = list.slice(0, 6)
  const best = Math.max(0, ...list.map((c) => c.best?.views || 0))
  return (
    <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
      <div className="flex -space-x-2">
        {top.map((c, i) => (
          <motion.span key={c.handle} initial={{ opacity: 0, scale: 0.3, x: -6 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 18, delay: 0.15 + i * 0.22 }}
            className="relative block h-7 w-7 shrink-0 overflow-hidden rounded-full border-2 border-[#101012] bg-white/15" title={`@${c.handle}`}>
            {c.photo ? <Img src={c.photo} className="h-full w-full" /> : <span className="flex h-full w-full items-center justify-center text-[10px] font-bold uppercase">{c.handle[0]}</span>}
          </motion.span>
        ))}
      </div>
      <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + top.length * 0.22 }} className="truncate">
        <b className="font-semibold">{list.length} comptes</b>{best ? <span className="text-neutral-400"> · jusqu’à <span className="text-empire"><CountUp to={best} ms={1400} /></span> vues</span> : null}
      </motion.span>
    </div>
  )
}

/**
 * Sous sa carte « Connecté » : ce qu'Empire trouve, en direct. Chaque ligne passe d'attente à en cours à cochée,
 * et la dernière ouvre son mois. Rien d'inventé : chaque ligne vient de son compte ou de ses concurrents.
 */
export function LiveReveal({ profile, loading, tagline, onMonth, onSee }: { profile: Profile | null; loading: boolean; tagline?: string; onMonth: () => void; onSee: () => void }) {
  const comp = useCompetitors()
  const ins = useInsight()
  const posts = profile?.posts ?? []
  const best = [...posts].filter((p) => p.views > 0).sort((a, b) => b.views - a.views)[0] ?? null
  const mid = median(posts.map((p) => p.views))
  const times = best && mid ? Math.round(best.views / mid) : 0
  const what = (tagline || ins.value?.tagline || ins.value?.niche || comp.niche || '').trim()
  // La recherche des concurrents peut ne rien rendre : passé 30 s, on n'attend plus.
  const [late, setLate] = useState(false)
  useEffect(() => { if (!profile) { setLate(false); return } const t = setTimeout(() => setLate(true), 30000); return () => clearTimeout(t) }, [profile?.handle]) // eslint-disable-line react-hooks/exhaustive-deps
  // Le rythme : même quand tout est déjà là (compte relu), chaque ligne se coche après la précédente.
  const still = useReducedMotion()
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!profile) { setTick(0); return }
    if (still) { setTick(9); return }
    setTick(1)
    const id = setInterval(() => setTick((t) => (t >= 4 ? t : t + 1)), 1000)
    return () => clearInterval(id)
  }, [profile?.handle, still]) // eslint-disable-line react-hooks/exhaustive-deps
  const readDone = !!profile && tick >= 1
  const whatDone = readDone && tick >= 2 && (!!what || (!ins.loading && !loading))
  const compDone = whatDone && tick >= 3 && !comp.loading && (comp.list.length > 0 || !!comp.needNiche || late || (!ins.loading && !comp.loading && tick >= 4))
  const ready = compDone && tick >= 4
  const st = (done: boolean, prevDone: boolean): RowState => (done ? 'done' : prevDone ? 'busy' : 'wait')
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }}
      className="mt-3 w-full max-w-xl rounded-2xl border border-white/10 bg-[#0e0e10] p-2 text-left" data-live-reveal>
      <ul className="space-y-0.5">
        <Row i={0} state={st(readDone && !loading, true)} title={best ? 'Ton post le plus vu' : 'Ton compte'}>
          {!readDone || !profile ? <span className="block text-neutral-400">Empire lit tes derniers posts…{profile && <PostScan posts={profile.posts} />}</span>
            : best ? (
              <span className="flex min-w-0 items-center gap-2.5">
                <Img src={best.thumb} className="h-10 w-8 shrink-0 rounded-md" />
                <span className="min-w-0">
                  <span className="block truncate">{shortCaption(best.caption, 60) || 'Ton meilleur post'}</span>
                  <span className="block text-[12.5px] text-neutral-400"><span className="font-semibold text-empire"><CountUp to={best.views} /></span> vues{times >= 2 ? <> · <b className="font-semibold text-white">×{times}</b> ta moyenne</> : null}</span>
                </span>
              </span>
            ) : <span>{profile.followers ? <><CountUp to={profile.followers} /> abonnés</> : `@${profile.handle}`}</span>}
        </Row>
        <Row i={1} state={st(whatDone, readDone)} title="Ce que tu fais">
          {what && whatDone ? <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{what}</motion.span> : whatDone ? <span className="text-neutral-400">Pas assez clair dans tes posts</span> : readDone ? <span className="text-neutral-400">Empire comprend ce que tu vends…</span> : <span>En attente</span>}
        </Row>
        <Row i={2} state={st(compDone, whatDone)} title="Ceux qui percent dans ta niche">
          {comp.list.length && compDone ? <CompetitorFaces list={comp.list} />
            : comp.needNiche ? <span className="text-neutral-400">Dis ce que tu vends juste en dessous</span>
              : readDone ? <span className="text-neutral-400">Empire cherche tes concurrents…</span> : <span>En attente</span>}
        </Row>
      </ul>
      <AnimatePresence>
        {ready && (
          <motion.div key="ready" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ duration: 0.45, ease }} className="overflow-hidden">
            <div className="px-1 pb-1 pt-2">
              <motion.button type="button" onClick={onMonth} whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.98 }}
                className="relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-empire px-4 py-3 font-bold text-black shadow-[0_0_40px_rgba(218,252,104,0.25)]">
                <motion.span aria-hidden className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/50 to-transparent" animate={{ x: ['-6rem', '36rem'] }} transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.2, ease: 'linear' }} />
                <span className="relative">Ton mois est prêt · Voir</span><ArrowRight className="relative h-4 w-4" />
              </motion.button>
              <button type="button" onClick={onSee} className="mx-auto mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-neutral-400 hover:text-white">Voir ce qu’Empire fait pour toi <ArrowDown className="h-3.5 w-3.5" /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Son mois                                                            */
/* ------------------------------------------------------------------ */

type Fmt = { key: string; label: string; Icon: typeof Clapperboard; net: string }
const FMTS: Record<string, Fmt> = {
  remake: { key: 'remake', label: 'Reel refait', Icon: Clapperboard, net: 'Instagram · TikTok' },
  post: { key: 'post', label: 'Post LinkedIn', Icon: FileText, net: 'LinkedIn' },
  classement: { key: 'classement', label: 'Classement', Icon: LayoutGrid, net: 'Reel' },
  reaction: { key: 'reaction', label: 'Réaction', Icon: Repeat2, net: 'Reel' },
  questions: { key: 'questions', label: 'Questions', Icon: HelpCircle, net: 'Reel' },
  carrousel: { key: 'carrousel', label: 'Carrousel', Icon: MessageSquare, net: 'Instagram' },
  newsletter: { key: 'newsletter', label: 'Newsletter', Icon: Mail, net: 'Email' },
}
// Une semaine type d'Empire : un contenu par jour, des formats qui changent.
const WEEK = ['remake', 'post', 'classement', 'reaction', 'carrousel', 'questions', 'newsletter'] as const
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

type Item = { fmt: Fmt; title: string; thumb: string | null; from?: string; face: boolean }

function useMonth(profile: Profile): Item[] {
  const comp = useCompetitors()
  const ins = useInsight()
  return useMemo(() => {
    const mine = captionedPosts(profile.posts).sort((a, b) => b.views - a.views)
    const reels = comp.list.flatMap((c) => (c.reels.length ? c.reels : [c.best]).map((r) => ({ r, c }))).filter((x) => x.r.thumb).sort((a, b) => b.r.views - a.r.views)
    const remakes = ins.value?.remakes ?? []
    const nl = ins.value?.newsletter?.subject
    let a = 0, b = 0, c = 0
    const myPost = () => mine.length ? mine[a++ % mine.length] : null
    const theirReel = () => reels.length ? reels[b++ % reels.length] : null
    const remakeOf = (f: string) => remakes.find((x) => x.format === f) ?? remakes[c++ % Math.max(1, remakes.length)]
    const out: Item[] = []
    for (let d = 0; d < 28; d++) {
      const key = WEEK[d % 7]
      const fmt = FMTS[key]
      if (key === 'remake' || key === 'reaction') {
        const x = theirReel()
        const p = x ? null : myPost()
        out.push({ fmt, title: shortCaption(x?.r.caption, 60) || shortCaption(p?.caption, 60) || 'Le reel qui perce dans ta niche', thumb: x?.r.thumb || p?.thumb || null, from: x ? `d’après @${x.c.handle}` : undefined, face: true })
      } else if (key === 'classement' || key === 'questions') {
        const r = remakeOf(key === 'questions' ? 'questions' : 'classement')
        const p = myPost()
        out.push({ fmt, title: r?.title || shortCaption(p?.caption, 60) || 'Ton sujet, du pire au meilleur', thumb: p?.thumb || null, face: true })
      } else if (key === 'newsletter') {
        const p = myPost()
        out.push({ fmt, title: (d < 7 && nl) || shortCaption(p?.caption, 60) || 'Ta newsletter de la semaine', thumb: null, face: false })
      } else {
        const p = myPost()
        out.push({ fmt, title: shortCaption(p?.caption, 70) || 'Ton idée, écrite avec tes mots', thumb: p?.thumb || null, face: key === 'carrousel' })
      }
    }
    return out
  }, [profile, comp.list, ins.value]) // eslint-disable-line react-hooks/exhaustive-deps
}

function DayCard({ it, day, i, photo, locked }: { it: Item; day: string; i: number; photo: string | null; locked: boolean }) {
  const I = it.fmt.Icon
  return (
    <motion.div initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.4, ease, delay: 0.15 + i * 0.045 }}
      className="relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#141416]">
      <div className="relative aspect-[4/5] w-full">
        {it.thumb ? <Img src={it.thumb} className="h-full w-full" />
          : <span className="flex h-full w-full items-center justify-center bg-[radial-gradient(80%_60%_at_50%_30%,rgba(218,252,104,0.14),transparent)]"><I className="h-6 w-6 text-empire" /></span>}
        <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/30" />
        <span className="absolute left-1.5 top-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-white">{day}</span>
        {it.face && photo && <img src={photo} alt="" className="absolute right-1.5 top-1.5 h-6 w-6 rounded-full border-2 border-empire object-cover" />}
        <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[10px] font-semibold text-empire"><I className="h-3 w-3" />{it.fmt.label}</span>
      </div>
      {!locked && <p className="mx-2 my-1.5 line-clamp-2 h-[2.6em] overflow-hidden text-[11.5px] leading-[1.3] text-neutral-200">{it.title}</p>}
    </motion.div>
  )
}

/** Son mois : la première semaine lisible, la suite floutée derrière l'inscription. */
export function MonthReveal({ profile, onTake, onClose }: { profile: Profile; onTake: () => void; onClose: () => void }) {
  const items = useMonth(profile)
  const mid = median(profile.posts.map((p) => p.views))
  const week1 = items.slice(0, 7)
  const rest = items.slice(7)
  return (
    <Modal onClose={onClose} wide>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(218,252,104,0.16),transparent_70%)]" />
      <div className="relative">
        <div className="flex items-center gap-3">
          {profile.photo && <motion.img initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} src={profile.photo} alt="" className="h-11 w-11 rounded-full border-2 border-empire object-cover" />}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-empire">Préparé pour @{profile.handle}</p>
            <h2 className="mt-0.5 text-2xl font-semibold leading-tight tracking-[-0.03em] sm:text-[1.9rem]">Ton mois est prêt : {items.length} contenus.</h2>
          </div>
        </div>
        <p className="mt-2 text-sm text-neutral-400">Tirés de tes posts et des reels qui percent chez tes concurrents. Tu parles 20 minutes par semaine, Empire monte et publie.{mid ? <> Si chacun fait comme ta moyenne : <b className="text-white">≈ {fmtViews(mid * items.length)} vues</b>.</> : null}</p>

        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-neutral-400">Semaine 1</p>
        <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-7">
          {week1.map((it, i) => <DayCard key={i} it={it} day={DAYS[i]} i={i} photo={profile.photo} locked={false} />)}
        </div>

        <div className="relative mt-4">
          <div aria-hidden className="pointer-events-none select-none blur-[5px]">
            {[0, 1, 2].map((w) => (
              <div key={w} className="mb-2 grid grid-cols-7 gap-1.5">
                {rest.slice(w * 7, w * 7 + 7).map((it, i) => <DayCard key={i} it={it} day={DAYS[i]} i={7 + w * 7 + i} photo={profile.photo} locked />)}
              </div>
            ))}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#0d0d0e]/30 via-[#0d0d0e]/75 to-[#0d0d0e]/95 px-4 text-center">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.9 }} className="flex h-11 w-11 items-center justify-center rounded-2xl bg-empire text-black"><Lock className="h-5 w-5" /></motion.span>
            <p className="mt-3 text-lg font-semibold">Encore {rest.length} contenus pour toi</p>
            <p className="mt-1 max-w-sm text-sm text-neutral-300">Crée ton compte pour récupérer ton mois : Empire les prépare avec ta tête et ta voix.</p>
            <motion.button type="button" onClick={onTake} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="relative mt-4 inline-flex items-center gap-2 overflow-hidden rounded-xl bg-empire px-5 py-3 font-bold text-black shadow-[0_0_40px_rgba(218,252,104,0.3)]">
              <motion.span aria-hidden className="absolute inset-y-0 w-14 bg-gradient-to-r from-transparent via-white/50 to-transparent" animate={{ x: ['-5rem', '20rem'] }} transition={{ duration: 2, repeat: Infinity, repeatDelay: 1, ease: 'linear' }} />
              <span className="relative">Récupérer mon mois</span><ArrowRight className="relative h-4 w-4" />
            </motion.button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Le mur de reels (accueil, avant son compte)                         */
/* ------------------------------------------------------------------ */

// Le mur montre de vrais reels viraux d'autres créateurs (recherche Empire, vraies vues), jamais ceux de Kevin.
// En attendant la réponse, ou si elle ne vient pas : les visages de créateurs connus, sans chiffres.
type WallItem = { img: string; views?: number }
const WALL_FALLBACK: WallItem[] = ['hormozi', 'gray', 'welsh', 'billions', 'silicon', 'ninon'].map((n) => ({ img: `/maquette-v5/veille/${n}.jpg` }))
const WALL_QUERIES = ['entrepreneur', 'business']

function useWall(): WallItem[] {
  const [list, setList] = useState<WallItem[]>(WALL_FALLBACK)
  useEffect(() => {
    const c = new AbortController()
    fetchViralMany(WALL_QUERIES, c.signal).then((lists) => {
      const seen = new Set<string>()
      const reels = lists.flat().filter((r) => r.thumb && r.views >= 50000 && !seen.has(r.url) && !!seen.add(r.url)).sort((a, b) => b.views - a.views).slice(0, 20)
      if (reels.length >= 4) setList(reels.map((r) => ({ img: r.thumb, views: r.views })))
    })
    return () => c.abort()
  }, [])
  return list
}

function WallCard({ it, hot }: { it: WallItem; hot: boolean }) {
  return (
    <div className="relative h-[150px] w-[86px] shrink-0 overflow-hidden rounded-xl bg-white/[0.04] ring-1 ring-white/10 sm:h-[176px] sm:w-[100px]">
      <Img src={it.img} className="h-full w-full" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
      {it.views ? <span className="absolute bottom-1.5 left-1.5 text-[11px] font-semibold tabular-nums text-white">{fmtViews(it.views)}</span> : null}
      {hot && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-empire shadow-[0_0_8px_#dafc68]" />}
    </div>
  )
}

function WallRow({ items, reverse, seconds }: { items: WallItem[]; reverse?: boolean; seconds: number }) {
  const still = useReducedMotion()
  // Quatre fois la liste : de quoi couvrir un grand écran, et la boucle reprend à mi-chemin sans saut.
  const list = [...items, ...items, ...items, ...items]
  return (
    <div className="overflow-hidden">
      <motion.div className="flex w-max gap-2.5" animate={still ? undefined : { x: reverse ? ['-50%', '0%'] : ['0%', '-50%'] }} transition={{ duration: seconds, repeat: Infinity, ease: 'linear' }}>
        {list.map((it, i) => <WallCard key={i} it={it} hot={i % 5 === 2} />)}
      </motion.div>
    </div>
  )
}

/**
 * Sous le champ, avant qu'il donne son compte : un mur de reels qui défile doucement, un trait lumineux qui le parcourt
 * comme une lecture, et une seule ligne pour dire ce que c'est. Calme : rien ne clignote, rien à lire.
 */
export function ReelWall() {
  const still = useReducedMotion()
  const base = useWall()
  // Au moins 12 cartes par rangée, sinon un grand écran voit le bout du mur.
  const wall = base.length >= 12 ? base : Array.from({ length: Math.ceil(12 / Math.max(1, base.length)) }, () => base).flat()
  return (
    <div className="mt-8 flex w-screen max-w-none flex-col items-center sm:mt-10">
    <div aria-hidden className="relative w-full select-none" style={{ maskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)' }}>
      <div className="space-y-2.5">
        <WallRow items={wall} seconds={80} />
        <div className="hidden sm:block"><WallRow items={[...wall].reverse()} reverse seconds={95} /></div>
      </div>
      {!still && (
        <motion.span className="pointer-events-none absolute inset-y-0 w-40 bg-gradient-to-r from-transparent via-empire/[0.13] to-transparent"
          animate={{ x: ['-10rem', '110vw'] }} transition={{ duration: 7, repeat: Infinity, repeatDelay: 1.5, ease: [0.45, 0, 0.55, 1] }} />
      )}
    </div>
      <p className="mt-4 flex items-center justify-center gap-2 px-4 text-center text-[13px] text-neutral-400">
        <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-empire opacity-50" /><span className="relative inline-flex h-2 w-2 rounded-full bg-empire" /></span>
        Les reels qui percent en ce moment, trouvés par Empire
      </p>
    </div>
  )
}

/** Pendant la lecture de son compte : ses posts arrivent un par un, un trait les parcourt, leurs vues montent. */
export function PostScan({ posts }: { posts: { thumb: string; views: number }[] }) {
  const still = useReducedMotion()
  const list = posts.filter((p) => p.thumb).slice(0, 6)
  if (!list.length) return null
  return (
    <div className="relative mt-1 flex gap-1.5 overflow-hidden rounded-xl p-0.5">
      {list.map((p, i) => (
        <motion.div key={i} initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.4, ease, delay: i * 0.12 }}
          className="relative h-[72px] w-[44px] shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10 sm:h-[84px] sm:w-[50px]">
          <Img src={p.thumb} className="h-full w-full" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
          {p.views > 0 && <span className="absolute bottom-0.5 left-1 text-[9.5px] font-semibold text-white"><CountUp to={p.views} ms={900 + i * 150} /></span>}
        </motion.div>
      ))}
      {!still && <motion.span className="pointer-events-none absolute inset-y-0 w-12 bg-gradient-to-r from-transparent via-empire/30 to-transparent" animate={{ x: ['-3rem', '24rem'] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }} />}
    </div>
  )
}
