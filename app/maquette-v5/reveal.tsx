'use client'

/**
 * L'effet « waouh » de l'accueil (Kevin, 13 décembre 2026) :
 * - LiveReveal : pendant qu'Empire lit son compte, ce qu'il trouve apparaît en direct, ligne par ligne
 *   (son post le plus vu, ce qu'il fait, ses concurrents un par un), puis « ton mois est prêt ».
 * - AnalysisSheet : son analyse (son compte et ses concurrents lus), une recommandation claire par fonctionnalité, toute l'analyse contre son email.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight, Check } from 'lucide-react'
import { Modal } from './gates'
import { ACTION_FEATURE, SELLS, giftStart, saveEmail, savedEmail, type ActionKey, type OfferId } from './offers'
import { median } from './insight'
import { fetchViralMany, fmtViews, shortCaption, useCompetitors, useInsight, type AutoCompetitor, type Profile } from './profile'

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

function Img({ src, fallback, className = '' }: { src?: string | null; fallback?: string | null; className?: string }) {
  const [bad, setBad] = useState(0)
  const url = [src, fallback].filter(Boolean)[bad]
  if (!url) return <span className={`block bg-gradient-to-b from-white/10 to-white/[0.03] ${className}`} />
  return <img key={url} src={url} alt="" referrerPolicy="no-referrer" onError={() => setBad((b) => b + 1)} className={`object-cover ${className}`} />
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
              <span className="mt-1 flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.08] bg-gradient-to-br from-white/[0.06] to-transparent p-2">
                <span className="relative shrink-0 overflow-hidden rounded-lg shadow-[0_8px_24px_rgba(0,0,0,0.5)] ring-1 ring-white/15">
                  <Img src={best.thumb} fallback={profile.photo} className="h-[150px] w-[120px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[22px] font-extrabold leading-none tracking-tight text-empire"><CountUp to={best.views} /> <span className="text-[13px] font-semibold text-neutral-300">vues</span></span>
                  {times >= 2 && <span className="mt-1 inline-flex rounded-full bg-empire/15 px-2 py-0.5 text-[11.5px] font-bold text-empire">×{times} ta moyenne</span>}
                  <span className="mt-1 block truncate text-[12.5px] text-neutral-400">{shortCaption(best.caption, 60) || 'Ton meilleur post'}</span>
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
                <motion.span aria-hidden className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/50 to-transparent" animate={{ x: ['-6rem', '36rem'] }} transition={{ duration: 2.2, repeat: 2, repeatDelay: 1.2, ease: 'linear' }} />
                <span className="relative">Voir mon analyse gratuite</span><ArrowRight className="relative h-4 w-4" />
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
/* Le mur de reels (accueil, avant son compte)                         */
/* ------------------------------------------------------------------ */

// Le mur montre de vrais reels viraux d'autres créateurs (recherche Empire, vraies vues), jamais ceux de Kevin.
// En attendant la réponse : des cartes vides qui scintillent, jamais des visages pris au hasard.
type WallItem = { img: string; views?: number }
const WALL_FALLBACK: WallItem[] = Array.from({ length: 12 }, () => ({ img: '' }))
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
      {it.img ? <Img src={it.img} className="h-full w-full" /> : <span className="absolute inset-0 animate-pulse bg-white/[0.06]" />}
      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
      {it.views ? <span className="absolute bottom-1.5 left-1.5 text-[11px] font-semibold tabular-nums text-white">{fmtViews(it.views)}</span> : null}
      {hot && it.img && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-empire shadow-[0_0_8px_#dafc68]" />}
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

/* ------------------------------------------------------------------ */
/* Son analyse gratuite (remplace le mois)                             */
/* ------------------------------------------------------------------ */

type Analysis = {
  handle: string
  name: string
  followers: number
  postsRead: number
  median: number
  best: { caption: string; views: number; times: number } | null
  what: string
  competitors: { handle: string; views: number; caption: string }[]
  formats: { label: string; title: string }[]
  actions: string[]
}

const FORMAT_NAMES: Record<string, string> = { classement: 'Classement', devine: 'Devine', pourcontre: 'Pour ou contre', questions: 'Questions' }

function useAnalysis(profile: Profile, tagline?: string): Analysis {
  const comp = useCompetitors()
  const ins = useInsight()
  return useMemo(() => {
    const posts = profile.posts
    const mid = median(posts.map((p) => p.views))
    const top = [...posts].filter((p) => p.views > 0).sort((a, b) => b.views - a.views)[0]
    const competitors = comp.list.slice(0, 6).map((c) => ({ handle: c.handle, views: c.best?.views || 0, caption: shortCaption(c.best?.caption, 70) }))
    const remakes = ins.value?.remakes ?? []
    const formats = remakes.slice(0, 3).map((r) => ({ label: FORMAT_NAMES[r.format] || 'Reel', title: r.title }))
    const bestTxt = top ? shortCaption(top.caption, 50) : ''
    if (!formats.length && bestTxt) formats.push({ label: 'Classement', title: `${bestTxt} : du pire au meilleur` }, { label: 'Questions', title: `Les questions qu’on te pose sur « ${bestTxt} »` })
    const topComp = competitors[0]
    const actions = [
      top ? `Refais ton post le plus vu (« ${bestTxt || 'ton meilleur post'} ») dans un autre format cette semaine.` : 'Publie un reel par jour pendant 2 semaines pour trouver ce qui prend.',
      topComp ? `Copie la structure du reel de @${topComp.handle} (${fmtViews(topComp.views)} vues) avec tes mots.` : 'Choisis 3 comptes de ta niche et regarde leurs reels les plus vus du mois.',
      'Termine chaque post par ton lien, pour savoir quel contenu amène des clients.',
    ]
    return {
      handle: profile.handle, name: profile.name || `@${profile.handle}`, followers: profile.followers || 0, postsRead: posts.length, median: mid,
      best: top ? { caption: bestTxt || 'Ton meilleur post', views: top.views, times: mid ? Math.round(top.views / mid) : 0 } : null,
      what: (tagline || ins.value?.tagline || ins.value?.niche || comp.niche || '').trim(),
      competitors, formats, actions,
    }
  }, [profile, comp.list, comp.niche, ins.value, tagline])
}

function Tile({ i, label, children }: { i: number; label: string; children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45, ease, delay: 0.1 + i * 0.12 }}
      className="relative min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#141416] p-3.5">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.13em] text-neutral-500">{label}</p>
      <div className="mt-1.5 text-[13.5px] text-white">{children}</div>
    </motion.div>
  )
}

/**
 * Ses posts en barres, du plus vu au moins vu, avec sa moyenne en pointillés.
 * Au survol (ou au toucher), chaque post remonte au niveau de son meilleur : ce qu'Empire lui fait refaire.
 */
function PostsChart({ views, mid }: { views: number[]; mid: number }) {
  const [up, setUp] = useState(false)
  const vals = views.filter((v) => v > 0).slice(0, 12)
  if (vals.length < 3) return null
  const best = Math.max(...vals)
  const sum = vals.reduce((x, y) => x + y, 0)
  const ifBest = best * vals.length
  return (
    <div className="rounded-2xl border border-white/10 bg-[#121214] p-4" onMouseEnter={() => setUp(true)} onMouseLeave={() => setUp(false)} onClick={() => setUp(true)}>
      <div className="relative flex h-28 items-end gap-1.5" aria-hidden>
        {vals.map((v, i) => (
          <div key={i} className="relative flex h-full flex-1 items-end">
            <motion.span className="absolute inset-x-0 bottom-0 rounded-t-md border border-dashed border-empire/60 bg-empire/[0.06]" initial={false} animate={{ height: up ? '100%' : '0%', opacity: up ? 1 : 0 }} transition={{ duration: 0.5, ease, delay: up ? i * 0.03 : 0 }} />
            <motion.span className={`relative w-full rounded-t-md ${v === best ? 'bg-empire shadow-[0_0_24px_rgba(218,252,104,0.5)]' : 'bg-white/25'}`} initial={{ height: 0 }} animate={{ height: `${Math.max(3, (v / best) * 100)}%` }} transition={{ duration: 0.7, ease, delay: 0.1 + i * 0.04 }} />
          </div>
        ))}
        {mid > 0 && <span className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/50" style={{ bottom: `${(mid / best) * 100}%` }}><span className="absolute -top-5 right-0 text-[11px] text-neutral-400">ta moyenne</span></span>}
      </div>
      <p className="mt-3 text-[13px] text-neutral-300">
        {up
          ? <>Si tes {vals.length} prochains posts faisaient comme ton meilleur : <b className="text-empire">{fmtViews(ifBest)} vues</b> au lieu de {fmtViews(sum)}.</>
          : <>Tes {vals.length} derniers posts, du plus vu au moins vu. <span className="text-neutral-500">Survole pour voir avec ton meilleur post partout.</span></>}
      </p>
    </div>
  )
}

/** Comment chaque format d'Empire se joue, en une phrase (les règles des formats d'Empire). */
const FORMAT_HOW: Record<string, string> = {
  classement: 'Une tier list de S à D : tu classes, face caméra.',
  devine: 'Tu montres 4 photos floues, tu fais deviner, puis chacune devient nette avec son nom.',
  pourcontre: 'Chaque élément va dans « pour » ou « contre ».',
  questions: 'Une fausse FAQ, comme le sticker « Pose-moi une question » d’Instagram.',
}
const FORMAT_CTA: Record<string, string> = { classement: 'Faire ce classement', devine: 'Faire ce devine', pourcontre: 'Faire ce pour ou contre', questions: 'Faire cette FAQ' }
const NET_NAME: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', linkedin: 'LinkedIn' }

/** Une recommandation : ce qu'on a vu (sur son compte ou chez un concurrent), ce qu'il doit faire, et ce qu'Empire fait si on clique. */
type Reco = {
  key: string
  action: ActionKey
  tag: string
  thumb?: string | null
  thumbViews?: number
  title: string
  text: string
  /** Ce qu'Empire a déjà préparé pour lui : un titre, des éléments, une première phrase. */
  detail?: { label: string; value: string }[]
  cta: string
}

const followersKey = (h: string) => `empire_followers_${h.toLowerCase()}`
const quote = (s?: string, n = 60) => `« ${shortCaption(s, n) || 'ton post'} »`

/** Une recommandation par fonctionnalité, seulement quand ses vraies données la justifient. */
function useRecos(profile: Profile): Reco[] {
  const comp = useCompetitors()
  const ins = useInsight()
  // Ses abonnés à sa visite précédente, sur cet appareil : le seul « nouveaux abonnés » qu'on peut dire vrai.
  // Lu avant d'écrire : le relevé du jour ne doit jamais effacer celui de la visite d'avant.
  const [prev] = useState<{ n: number; at: number } | null>(() => {
    try { return JSON.parse(localStorage.getItem(followersKey(profile.handle)) || 'null') } catch { return null }
  })
  useEffect(() => {
    if (profile.followers == null) return
    try {
      const k = followersKey(profile.handle)
      const old = JSON.parse(localStorage.getItem(k) || 'null') as { n: number; at: number } | null
      if (!old || Date.now() - old.at > 86_400_000) localStorage.setItem(k, JSON.stringify({ n: profile.followers, at: Date.now() }))
    } catch { /* rien à comparer */ }
  }, [profile.handle, profile.followers])
  return useMemo(() => {
    const out: Reco[] = []
    const posts = profile.posts
    const net = NET_NAME[profile.net] || 'ton réseau'
    const top = [...posts].filter((p) => p.views > 0).sort((x, y) => y.views - x.views)[0]
    const reels = comp.list.flatMap((c) => (c.best ? [c.best] : [])).filter((r) => r.views > 0).sort((x, y) => y.views - x.views)
    const who = (r: { author?: string }) => `@${r.author || 'un concurrent'}`

    // Idées en vues
    const r0 = reels[0]
    if (r0) {
      out.push({ key: 'copy', action: 'copy', tag: `Chez ${who(r0)}`, thumb: r0.thumb, thumbViews: r0.views, cta: 'Refaire ce reel',
        title: `Refais ce reel de ${who(r0)}`, text: `Il a fait ${fmtViews(r0.views)} vues. Empire écrit ton script à partir de ce qu’il dit, avec tes mots, et le monte.` })
      out.push({ key: 'clone', action: 'clone', tag: `Chez ${who(r0)}`, thumb: r0.thumb, thumbViews: r0.views, cta: 'Le cloner avec mon visage',
        title: 'Publie-le avec ton visage', text: 'Le même reel, avec ton visage et ta voix, sans te filmer.' })
    }
    for (const rm of ins.value?.remakes ?? []) {
      if (!FORMAT_HOW[rm.format]) continue
      const detail = [{ label: 'Titre', value: `« ${rm.title} »` }]
      if (rm.items?.length) detail.push({ label: rm.format === 'questions' ? 'Les questions' : 'Les éléments', value: rm.items.join(' · ') })
      if (rm.hook) detail.push({ label: 'Ta première phrase', value: `« ${rm.hook} »` })
      out.push({ key: `format-${rm.format}`, action: 'format', tag: top ? `Ton post · ${fmtViews(top.views)} vues` : 'Ton post', thumb: top?.thumb, thumbViews: top?.views, cta: FORMAT_CTA[rm.format],
        title: `Refais ${quote(top?.caption, 40)} en ${FORMAT_NAMES[rm.format]}`, text: FORMAT_HOW[rm.format], detail })
    }
    const r1 = reels[1] || r0
    if (r1) {
      out.push({ key: 'reaction', action: 'reaction', tag: `Chez ${who(r1)}`, thumb: r1.thumb, thumbViews: r1.views, cta: 'Faire ma réaction',
        title: `Fais une réaction à ce reel de ${who(r1)}`, text: `Il a fait ${fmtViews(r1.views)} vues. Tu réagis dessus face caméra, Empire monte les deux ensemble.` })
    }
    if (comp.list.length >= 2) {
      const names = comp.list.slice(0, 3).map((c) => `@${c.handle}`).join(', ')
      out.push({ key: 'watch', action: 'watch', tag: 'Dans ta niche', cta: 'Suivre ces comptes',
        title: `${names} percent dans ta niche`, text: 'Chaque matin, vois leurs posts qui ont le plus de vues, et refais ceux qui marchent.' })
    }

    // Vues en abonnés
    const src = profile.net === 'linkedin' ? null : top
    if (src) {
      out.push({ key: 'cascade', action: 'cascade', tag: `Ton post · ${fmtViews(src.views)} vues`, thumb: src.thumb, thumbViews: src.views, cta: 'Écrire ce post LinkedIn',
        title: `Fais un post LinkedIn de ${quote(src.caption, 40)}`, text: 'Empire écrit le post à partir de ta vidéo, avec tes mots, et le publie.' })
    } else if (top) {
      out.push({ key: 'cascade', action: 'cascade', tag: `Ton post · ${fmtViews(top.views)} vues`, thumb: top.thumb, thumbViews: top.views, cta: 'En faire une vidéo',
        title: `Fais une vidéo de ${quote(top.caption, 40)}`, text: 'Ton post LinkedIn devient une vidéo, publiée sur tes autres réseaux.' })
    }
    const big = posts.filter((p) => p.views >= 10_000)
    if (big.length) {
      out.push({ key: 'repost', action: 'repost', tag: 'Tes posts qui ont marché', thumb: big[0].thumb, thumbViews: big[0].views, cta: big.length > 1 ? 'Les republier' : 'Le republier',
        title: big.length > 1 ? `Tes ${big.length} posts à plus de 10 000 vues peuvent repartir` : 'Ton post à plus de 10 000 vues peut repartir',
        text: 'Empire les republie tout seul, pour aller chercher de nouvelles vues.' })
    }
    if (profile.net === 'instagram' && top) {
      out.push({ key: 'trial', action: 'trial', tag: 'Ceux qui ne te suivent pas', thumb: top.thumb, thumbViews: top.views, cta: 'Lancer en reel d’essai',
        title: 'Montre tes reels à des gens qui ne te suivent pas encore', text: 'Empire publie tes reels en « reel d’essai » Instagram : ils sont montrés uniquement à des non-abonnés.' })
    }
    out.push({ key: 'nets', action: 'nets', tag: 'Tes réseaux', cta: 'Publier sur 7 réseaux',
      title: `Tes posts ne vivent que sur ${net}`, text: 'Empire publie chacun sur 7 réseaux : Instagram, TikTok, YouTube et plus.' })
    const sells = posts.filter((p) => SELLS.test(p.caption || '')).length
    if (posts.length >= 3 && sells === 0 && !/https?:\/\//i.test(profile.bio || '')) {
      out.push({ key: 'link', action: 'link', tag: 'Ce qui manque', cta: 'Créer mon lien de vente',
        title: 'Aucun lien dans tes posts', text: `Aucun de tes ${posts.length} derniers posts ne renvoie vers ce que tu vends. Crée ton lien de vente : Empire te dit quel post te rapporte des clients.` })
    }

    // Abonnés en clients
    if (profile.followers != null) {
      const gained = prev && profile.followers > prev.n ? profile.followers - prev.n : 0
      out.push({ key: 'welcome', action: 'welcome', tag: 'Tes abonnés', cta: 'Accueillir mes abonnés',
        title: gained ? `Tu as eu ${fmtViews(gained)} nouveaux abonnés : dis-leur bonjour` : `Dis bonjour à chaque nouvel abonné de tes ${fmtViews(profile.followers)}`,
        text: gained
          ? `Depuis ta dernière visite, le ${new Date(prev!.at).toLocaleDateString('fr-FR')}. Empire leur envoie un message automatique, leur réponse devient un lead.`
          : 'Empire envoie un message automatique à chaque nouveau, sa réponse devient un lead.' })
    }
    const talk = [...posts].sort((x, y) => (y.comments || 0) - (x.comments || 0))[0]
    if (talk && (talk.comments || 0) >= 10) {
      out.push({ key: 'keyword', action: 'keyword', tag: `Ton post · ${fmtViews(talk.comments || 0)} commentaires`, thumb: talk.thumb, thumbViews: talk.views, cta: 'Choisir mon mot-clé',
        title: `${quote(talk.caption, 40)} a ${fmtViews(talk.comments || 0)} commentaires`, text: 'Ajoute un mot à commenter : chaque personne qui le commente reçoit ta ressource en DM.' })
    }
    if (posts.length >= 3 && sells === 0) {
      out.push({ key: 'sales', action: 'sales', tag: 'Ce qui manque', cta: 'Lancer mes posts de vente',
        title: `Aucun de tes ${posts.length} derniers posts ne vend`, text: 'Empire publie chaque semaine une story, un carrousel ou un reel de vente.' })
    }
    const nl = ins.value?.newsletter
    if (nl?.subject) {
      out.push({ key: 'mail', action: 'mail', tag: 'Ton meilleur post', thumb: top?.thumb, thumbViews: top?.views, cta: 'Envoyer cette newsletter',
        title: 'Ton meilleur post devient une newsletter', text: 'Empire l’écrit avec tes mots, pour ta liste.', detail: [{ label: 'Objet', value: `« ${nl.subject} »` }] })
    }
    if (profile.net === 'youtube' && top) {
      out.push({ key: 'long', action: 'long', tag: `Ta vidéo · ${fmtViews(top.views)} vues`, thumb: top.thumb, thumbViews: top.views, cta: 'Découper ma vidéo',
        title: `Découpe ${quote(top.caption, 40)} en reels`, text: 'Dans les formats qui marchent, publiés sur tes réseaux.' })
    }
    return out
  }, [profile, comp.list, ins.value, prev])
}

const SECTIONS: { id: OfferId; title: string }[] = [
  { id: 'idees', title: 'Pour faire des vues' },
  { id: 'vues', title: 'Pour gagner des abonnés' },
  { id: 'clients', title: 'Pour trouver des clients' },
]

function RecoCard({ r, i, onGo }: { r: Reco; i: number; onGo: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease, delay: 0.1 + i * 0.05 }}
      className="group flex gap-4 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#16171a] to-[#0e0f11] p-3.5 transition hover:border-empire/50">
      {r.thumb !== undefined && (
        <div className="relative h-[124px] w-[76px] shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10">
          <Img src={r.thumb} className="h-full w-full" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
          {!!r.thumbViews && <span className="absolute bottom-1.5 left-1.5 text-[11px] font-bold text-white">{fmtViews(r.thumbViews)}</span>}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.13em] text-empire">{r.tag}</p>
        <p className="mt-1 text-[16px] font-semibold leading-snug text-white">{r.title}</p>
        <p className="mt-1 text-[13px] leading-snug text-neutral-400">{r.text}</p>
        {r.detail && (
          <dl className="mt-2 space-y-1 rounded-xl bg-white/[0.04] px-3 py-2 text-[12.5px] leading-snug">
            {r.detail.map((d) => <div key={d.label}><dt className="inline text-neutral-500">{d.label} : </dt><dd className="inline text-neutral-100">{d.value}</dd></div>)}
          </dl>
        )}
        <div className="mt-auto pt-3">
          <button type="button" onClick={onGo} className="inline-flex items-center gap-1.5 rounded-xl bg-empire px-3.5 py-2 text-[13px] font-bold text-black transition hover:brightness-110">{r.cta} <ArrowRight className="h-3.5 w-3.5" /></button>
        </div>
      </div>
    </motion.div>
  )
}

/**
 * Son analyse : son compte et ses concurrents lus, puis une recommandation claire par fonctionnalité d'Empire,
 * tirée de ses vrais chiffres. Les premières tout de suite, le reste contre son email. Chaque bouton ouvre les offres.
 */
export function AnalysisSheet({ profile, tagline, onOffer, onClose }: { profile: Profile; tagline?: string; onOffer: (label: string, action: ActionKey) => void; onClose: () => void }) {
  const a = useAnalysis(profile, tagline)
  const recos = useRecos(profile)
  const known = useMemo(() => savedEmail(), [])
  const [email, setEmail] = useState(known)
  const [state, setState] = useState<'idle' | 'busy' | 'done'>(known ? 'done' : 'idle')
  const [err, setErr] = useState('')
  const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
  const get = () => {
    if (!okEmail) { setErr('Ton email, pour voir toute ton analyse'); return }
    setErr(''); setState('busy')
    saveEmail(email.trim().toLowerCase())
    fetch('/api/maquette/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email.trim(), feature: 'Analyse gratuite', handle: a.handle }) }).catch(() => {})
    setState('done')
  }
  const open = state === 'done'
  // Le délai des cadeaux part de sa première analyse, une seule fois par compte.
  useEffect(() => { giftStart(profile.handle) }, [profile.handle])
  // Les 3 premières tout de suite ; le reste contre son email, flouté en dessous.
  const free = 3
  const shown = open ? recos : recos.slice(0, free)
  const rest = open ? [] : recos.slice(free)
  // « Refaire mes posts » sur le bouton, « refaire tes posts » dans la fenêtre des offres.
  const toYou = (c: string) => c.toLowerCase().replace(/\bmes\b/g, 'tes').replace(/\bma\b/g, 'ta').replace(/\bmon\b/g, 'ton')
  const sections = (list: Reco[], hidden: boolean) => SECTIONS.map((sec) => {
    const mine = list.filter((r) => ACTION_FEATURE[r.action].offer === sec.id)
    if (!mine.length) return null
    return (
      <section key={sec.id + (hidden ? '-h' : '')} className={hidden ? 'pointer-events-none select-none blur-[6px]' : ''} aria-hidden={hidden || undefined}>
        <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-neutral-400">{sec.title}</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {mine.map((r) => <RecoCard key={r.key} r={r} i={recos.indexOf(r)} onGo={() => onOffer(toYou(r.cta), r.action)} />)}
        </div>
      </section>
    )
  })
  return (
    <Modal onClose={onClose} wide="xl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_30%_0%,rgba(218,252,104,0.18),transparent_70%),radial-gradient(40%_80%_at_90%_0%,rgba(64,200,160,0.14),transparent_70%)]" />
      <div className="relative">
        <div className="flex items-center gap-4">
          {profile.photo
            ? <motion.img initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} src={profile.photo} alt="" className="h-14 w-14 rounded-full object-cover ring-2 ring-empire ring-offset-4 ring-offset-[#0d0d0e]" />
            : <span className="flex h-14 w-14 items-center justify-center rounded-full bg-empire text-xl font-bold uppercase text-black">{a.handle[0]}</span>}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-empire">Analyse de @{a.handle}</p>
            <h2 className="mt-0.5 text-balance text-2xl font-semibold leading-tight tracking-[-0.035em] sm:text-[2.1rem]">{recos.length} choses à faire sur ton compte</h2>
            <p className="mt-1 text-[13px] text-neutral-400">{a.postsRead} posts lus · {a.competitors.length} concurrents trouvés{a.what ? ` · ${a.what}` : ''}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 lg:grid-cols-[1fr_1.4fr]">
          <div className="grid grid-cols-3 content-start gap-2.5">
            <Tile i={0} label="Ton meilleur post">{a.best ? <span className="text-xl font-semibold text-empire"><CountUp to={a.best.views} /></span> : <span className="text-neutral-400">—</span>}</Tile>
            <Tile i={1} label="Ta moyenne">{a.median ? <span className="text-xl font-semibold"><CountUp to={a.median} /></span> : <span className="text-neutral-400">—</span>}</Tile>
            <Tile i={2} label="Abonnés">{profile.followers != null ? <span className="text-xl font-semibold"><CountUp to={profile.followers} /></span> : <span className="text-neutral-400">—</span>}</Tile>
          </div>
          <PostsChart views={profile.posts.map((p) => p.views)} mid={a.median} />
        </div>

        <div className="mt-6 space-y-6">
          {sections(shown, false)}
          {!open && rest.length > 0 && (
            <div className="rounded-2xl border border-empire/40 bg-empire/[0.06] p-4 sm:p-5">
              <p className="text-[15px] font-semibold">Les {rest.length} autres recommandations</p>
              <p className="mt-0.5 text-[13px] text-neutral-400">Ton email, et tu vois toute ton analyse. Gratuit.</p>
              <form onSubmit={(e) => { e.preventDefault(); get() }} className="mt-3 flex max-w-lg flex-col gap-2 sm:flex-row">
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" placeholder="ton@email.fr" aria-label="Ton email"
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base text-white placeholder:text-neutral-500 focus:border-empire/60 focus:outline-none" />
                <button type="submit" disabled={state === 'busy'} className="offer-shine inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-empire px-5 py-3 font-bold text-black transition hover:brightness-110 disabled:opacity-70">Voir tout <ArrowRight className="h-4 w-4" /></button>
              </form>
              {err && <p className="mt-1.5 text-[13px] text-red-400">{err}</p>}
            </div>
          )}
          {rest.length > 0 && sections(rest, !open)}
        </div>
      </div>
    </Modal>
  )
}
