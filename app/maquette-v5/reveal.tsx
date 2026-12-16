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
import { fetchViralMany, fmtViews, shortCaption, useCompetitors, useInsight, type AutoCompetitor, type Profile, type Reel, type Remake } from './profile'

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
const NET_NAME: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', linkedin: 'LinkedIn' }

/** Un bouton d'une recommandation : ce qu'Empire fait, en clair, et l'action qu'il paie. */
type Option = { label: string; desc: string; action: ActionKey }
/**
 * Une recommandation : ce qu'on a vu sur son compte ou chez un concurrent (avec la vraie image et le vrai chiffre),
 * ce qu'on lui conseille, ce qu'Empire fait (le texte de la fonctionnalité sur le site), et l'animation du site à côté.
 */
type Block = {
  key: string
  offer: OfferId
  /** La fonctionnalité du site : son animation et son texte « comment ça marche ». */
  line: string
  seen: { thumb?: string | null; views?: number; tag: string; text: string; people?: { handle: string; photo?: string | null }[] }
  title: string
  detail?: { label: string; value: string }[]
  formats?: Remake[]
  options: Option[]
}

const followersKey = (h: string) => `empire_followers_${h.toLowerCase()}`
const quote = (s?: string, n = 60) => `« ${shortCaption(s, n) || 'ton post'} »`
/** Un reel qui demande de commenter un mot : un post « lead magnet ». */
const ASKS_COMMENT = /\bcommente|comment\s+["“«]?[A-Z]{3,}|écris\s+["“«]?[A-Z]{3,}/i

/**
 * Les reels de ses concurrents qui parlent vraiment de son sujet : Empire lit chaque vidéo et garde les bons,
 * avec une phrase sur ce que dit chacun. `undefined` pendant la lecture ; `null` si on n'a pas pu trier.
 */
function usePicks(reels: Reel[], niche: string, audience?: string) {
  const list = useMemo(() => {
    const seen = new Set<string>()
    return [...reels].filter((r) => r.url && r.views > 0).sort((x, y) => y.views - x.views).filter((r) => (seen.has(r.url) ? false : (seen.add(r.url), true))).slice(0, 6)
  }, [reels])
  const key = `${niche}|${list.map((r) => r.url).join(',')}`
  const [res, setRes] = useState<{ key: string; picks: { url: string; about: string }[] | null } | null>(null)
  useEffect(() => {
    if (!niche || !list.length) return
    let off = false
    fetch('/api/maquette/pick', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ niche, audience, reels: list.map((r) => ({ url: r.url, caption: r.caption, author: r.author, views: r.views })) }) })
      .then((r) => r.json()).catch(() => ({ picks: null }))
      .then((j: { picks?: { url: string; about: string }[] | null }) => { if (!off) setRes({ key, picks: Array.isArray(j?.picks) ? j.picks : null }) })
    return () => { off = true }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!niche || !list.length) return { list, picks: null as { url: string; about: string }[] | null, loading: false }
  if (!res || res.key !== key) return { list, picks: undefined, loading: true }
  return { list, picks: res.picks, loading: false }
}

/** Les recommandations, une par fonctionnalité, seulement quand ses vraies données la justifient. */
function useBlocks(profile: Profile, tagline?: string): Block[] {
  const comp = useCompetitors()
  const ins = useInsight()
  const allReels = useMemo(() => comp.list.flatMap((c) => c.reels || []), [comp.list])
  const pk = usePicks(allReels, ins.value?.niche || tagline || '', ins.value?.audience)
  // Ses abonnés à sa visite précédente, sur cet appareil : le seul « nouveaux abonnés » qu'on peut dire vrai.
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
    const out: Block[] = []
    const posts = profile.posts
    const net = NET_NAME[profile.net] || 'ton réseau'
    const top = [...posts].filter((p) => p.views > 0).sort((x, y) => y.views - x.views)[0]
    // Les reels dans son sujet, lus par Empire ; si on n'a pas pu trier, les plus vus de ses concurrents ; pendant la lecture, aucun.
    const about = new Map((pk.picks || []).map((p) => [p.url, p.about]))
    const reels = pk.picks ? pk.list.filter((r) => about.has(r.url)) : pk.picks === null ? pk.list : []
    const said = (r: Reel) => about.get(r.url)
    const who = (r: { author?: string }) => `@${r.author || 'un concurrent'}`
    const subject = ins.value?.subject

    // Idées en vues
    const r0 = reels[0]
    if (r0) {
      out.push({ key: 'remake', offer: 'idees', line: 'copy', title: 'Ce reel a percé dans ta niche. Refais-le à ta façon.',
        seen: { thumb: r0.thumb, views: r0.views, tag: `Chez ${who(r0)} · ${fmtViews(r0.views)} vues`, text: said(r0) ? `${said(r0)}.` : `${quote(r0.caption, 70)} a fait ${fmtViews(r0.views)} vues.` },
        options: [
          { label: 'Le copier', desc: 'Tu te filmes. Empire écrit ton script à partir de ce qu’il dit, avec tes mots, et monte ta vidéo.', action: 'copy' },
          { label: 'Le cloner', desc: 'Ton visage et ta voix sur ce reel, sans te filmer.', action: 'clone' },
          { label: 'Réagir dessus', desc: 'Tu réagis face caméra, Empire monte les deux ensemble.', action: 'reaction' },
        ] })
    }
    else if (pk.loading) {
      out.push({ key: 'remake-wait', offer: 'idees', line: 'none', title: 'Empire regarde les vidéos de tes concurrents…',
        seen: { tag: 'Dans ta niche', text: 'Il garde seulement celles qui parlent de ton sujet.' }, options: [] })
    }
    const remakes = (ins.value?.remakes ?? []).filter((r) => FORMAT_HOW[r.format])
    if (top && remakes.length) {
      out.push({ key: 'formats', offer: 'idees', line: 'formats', title: `Il a marché. Refais-le dans les formats qui percent.`,
        seen: { thumb: top.thumb, views: top.views, tag: 'Ton post le plus vu', text: `${quote(top.caption, 70)} a fait ${fmtViews(top.views)} vues${subject ? `. Le sujet : ${subject}` : ''}.` },
        formats: remakes,
        options: [{ label: 'Refaire mon post dans ces formats', desc: 'Empire écrit le script de chaque format et monte la vidéo.', action: 'format' }] })
    }
    if (comp.list.length >= 2) {
      const people = comp.list.slice(0, 4).map((c) => ({ handle: c.handle, photo: c.photo }))
      out.push({ key: 'watch', offer: 'idees', line: 'watch', title: 'Sache chaque matin ce qui marche chez eux.',
        seen: { tag: 'Dans ta niche', text: `${people.map((p) => `@${p.handle}`).join(', ')} percent en ce moment.`, people },
        options: [{ label: 'Suivre ces comptes', desc: 'Chaque matin, leurs posts qui ont le plus de vues, prêts à refaire.', action: 'watch' }] })
    }

    // Vues en abonnés
    if (top) {
      out.push({ key: 'nets', offer: 'vues', line: 'nets', title: `Ton post ne vit que sur ${net}. Fais-le vivre partout.`,
        seen: { thumb: top.thumb, views: top.views, tag: 'Ton post le plus vu', text: `${quote(top.caption, 70)} n’a été publié que sur ${net}.` },
        options: [
          { label: 'Publier sur 7 réseaux', desc: 'Instagram, TikTok, YouTube et plus, sans rien refaire.', action: 'nets' },
          profile.net === 'linkedin'
            ? { label: 'En faire une vidéo', desc: 'Ton post devient une vidéo, publiée sur tes autres réseaux.', action: 'cascade' }
            : { label: 'En faire un post LinkedIn', desc: 'Empire écrit le post à partir de ta vidéo, avec tes mots.', action: 'cascade' },
        ] })
    }
    const big = posts.filter((p) => p.views >= 10_000).sort((x, y) => y.views - x.views)
    if (big.length) {
      out.push({ key: 'repost', offer: 'vues', line: 'repost', title: big.length > 1 ? `Tes ${big.length} posts à plus de 10 000 vues peuvent repartir.` : 'Ton post à plus de 10 000 vues peut repartir.',
        seen: { thumb: big[0].thumb, views: big[0].views, tag: 'Tes posts qui ont marché', text: `${big.length > 1 ? `${big.length} de tes ${posts.length} derniers posts` : `1 de tes ${posts.length} derniers posts`} ${big.length > 1 ? 'ont' : 'a'} dépassé 10 000 vues.` },
        options: [{ label: big.length > 1 ? 'Les republier' : 'Le republier', desc: 'Empire les republie tout seul, pour aller chercher de nouvelles vues.', action: 'repost' }] })
    }
    if (profile.net === 'instagram' && top) {
      out.push({ key: 'trial', offer: 'vues', line: 'trial', title: 'Montre tes reels à des gens qui ne te suivent pas encore.',
        seen: { thumb: top.thumb, views: top.views, tag: 'Tes reels', text: `Tes reels partent d’abord chez tes ${profile.followers != null ? fmtViews(profile.followers) + ' ' : ''}abonnés.` },
        options: [{ label: 'Lancer en reel d’essai', desc: 'Empire les publie en « reel d’essai » Instagram : montrés uniquement à des non-abonnés.', action: 'trial' }] })
    }
    const sells = posts.filter((p) => SELLS.test(p.caption || '')).length
    if (posts.length >= 3 && sells === 0 && !/https?:\/\//i.test(profile.bio || '')) {
      out.push({ key: 'link', offer: 'vues', line: 'link', title: 'Sache quel post te rapporte des clients.',
        seen: { tag: 'Ce qui manque', text: `Aucun de tes ${posts.length} derniers posts ne renvoie vers ce que tu vends.` },
        options: [{ label: 'Créer mon lien suivi', desc: 'Un lien suivi dans tes posts : tu vois lequel t’amène des clients.', action: 'link' }] })
    }

    // Abonnés en clients
    if (profile.followers != null) {
      const gained = prev && profile.followers > prev.n ? profile.followers - prev.n : 0
      out.push({ key: 'welcome', offer: 'clients', line: 'welcome', title: 'Dis bonjour à chaque nouvel abonné. Sa réponse devient un lead.',
        seen: { tag: 'Tes abonnés', text: gained
          ? `${fmtViews(gained)} nouveaux abonnés depuis ta dernière visite, le ${new Date(prev!.at).toLocaleDateString('fr-FR')}.`
          : `Tu as ${fmtViews(profile.followers)} abonnés. Chaque nouveau arrive sans un mot de toi.` },
        options: [{ label: 'Accueillir mes abonnés', desc: 'Empire envoie un message automatique à chaque nouvel abonné.', action: 'welcome' }] })
    }
    const magnet = (pk.picks ? reels : allReels).find((r) => ASKS_COMMENT.test(r.caption || ''))
    const talk = [...posts].sort((x, y) => (y.comments || 0) - (x.comments || 0))[0]
    if (talk && (talk.comments || 0) >= 10) {
      out.push({ key: 'keyword', offer: 'clients', line: 'keyword', title: 'Ceux qui commentent sont prêts à recevoir ta ressource.',
        seen: { thumb: talk.thumb, views: talk.views, tag: `Ton post · ${fmtViews(talk.comments || 0)} commentaires`, text: `${quote(talk.caption, 70)} a eu ${fmtViews(talk.comments || 0)} commentaires.` },
        options: [{ label: 'Choisir mon mot-clé', desc: 'Un mot à commenter : chaque personne qui le commente reçoit ta ressource en DM.', action: 'keyword' }] })
    } else if (magnet) {
      out.push({ key: 'keyword', offer: 'clients', line: 'keyword', title: 'Ton concurrent fait commenter un mot. Fais pareil avec ta ressource.',
        seen: { thumb: magnet.thumb, views: magnet.views, tag: `Chez ${who(magnet)}`, text: `${quote(magnet.caption, 70)} : il demande de commenter pour recevoir sa ressource.` },
        options: [{ label: 'Choisir mon mot-clé', desc: 'Un mot à commenter : chaque personne qui le commente reçoit ta ressource en DM.', action: 'keyword' }] })
    }
    if (posts.length >= 3 && sells === 0) {
      out.push({ key: 'sales', offer: 'clients', line: 'sales', title: 'Vends chaque semaine, sans y penser.',
        seen: { tag: 'Ce qui manque', text: `Aucun de tes ${posts.length} derniers posts ne vend.` },
        options: [{ label: 'Lancer mes posts de vente', desc: 'Empire publie chaque semaine une story, un carrousel ou un reel de vente.', action: 'sales' }] })
    }
    const nl = ins.value?.newsletter
    if (nl?.subject && top) {
      out.push({ key: 'mail', offer: 'clients', line: 'mail', title: 'Ton meilleur post devient une newsletter.',
        seen: { thumb: top.thumb, views: top.views, tag: 'Ton post le plus vu', text: `${quote(top.caption, 70)}, réécrit pour ta liste.` },
        detail: [{ label: 'Objet', value: `« ${nl.subject} »` }],
        options: [{ label: 'Envoyer cette newsletter', desc: 'Empire l’écrit avec tes mots, avec ton lien suivi.', action: 'mail' }] })
    }
    if (profile.net === 'youtube' && top) {
      out.push({ key: 'long', offer: 'clients', line: 'long', title: 'Ta vidéo longue devient des reels.',
        seen: { thumb: top.thumb, views: top.views, tag: 'Ta vidéo', text: `${quote(top.caption, 70)} a fait ${fmtViews(top.views)} vues.` },
        options: [{ label: 'Découper ma vidéo', desc: 'Notre équipe la découpe dans les formats qui marchent.', action: 'long' }] })
    }
    return out
  }, [profile, comp.list, ins.value, prev, pk.picks, pk.list, allReels])
}

const SECTIONS: { id: OfferId; name: string; title: string }[] = [
  { id: 'idees', name: 'Idées en vues', title: 'Pour faire des vues' },
  { id: 'vues', name: 'Vues en abonnés', title: 'Pour gagner des abonnés' },
  { id: 'clients', name: 'Abonnés en clients', title: 'Pour trouver des clients' },
]

/** Ce que la page d'accueil sait montrer d'une fonctionnalité : son texte et son animation. */
export type FeatureView = (line: string) => { usage: string; phone: ReactNode } | null

/** « Le copier » sur le bouton, « le copier » dans la fenêtre des offres ; « mes » devient « tes ». */
const toYou = (c: string) => c.toLowerCase().replace(/\bmes\b/g, 'tes').replace(/\bma\b/g, 'ta').replace(/\bmon\b/g, 'ton')

function BlockCard({ b, n, feature, live, onGo }: { b: Block; n: number; feature?: FeatureView; live: boolean; onGo: (o: Option) => void }) {
  const f = live ? feature?.(b.line) : null
  return (
    <motion.article initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.5, ease }}
      className="grid gap-5 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#17181b] to-[#0e0f11] p-4 sm:p-6 md:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-500">Recommandation {n}</p>
        {/* Ce qu'on a vu */}
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-white/[0.04] p-2.5 pr-4">
          {b.seen.thumb !== undefined && (
            <div className="relative h-[84px] w-[56px] shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10">
              <Img src={b.seen.thumb} className="h-full w-full" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
              {!!b.seen.views && <span className="absolute bottom-1 left-1 text-[10px] font-bold text-white">{fmtViews(b.seen.views)}</span>}
            </div>
          )}
          {b.seen.people && (
            <div className="flex shrink-0 -space-x-2 pl-1">
              {b.seen.people.map((p) => p.photo ? <Img key={p.handle} src={p.photo} className="h-10 w-10 rounded-full ring-2 ring-[#16171a]" /> : <span key={p.handle} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xs font-bold uppercase ring-2 ring-[#16171a]">{p.handle[0]}</span>)}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.13em] text-empire">{b.seen.tag}</p>
            <p className="mt-0.5 text-[13.5px] leading-snug text-neutral-200">{b.seen.text}</p>
          </div>
        </div>
        {/* Ce qu'on lui conseille */}
        <h3 className="mt-4 text-balance text-[1.45rem] font-semibold leading-[1.15] tracking-[-0.03em] text-white sm:text-[1.7rem]">{b.title}</h3>
        {b.detail && (
          <dl className="mt-3 space-y-1 rounded-xl bg-white/[0.04] px-3 py-2 text-[13px] leading-snug">
            {b.detail.map((d) => <div key={d.label}><dt className="inline text-neutral-500">{d.label} : </dt><dd className="inline text-neutral-100">{d.value}</dd></div>)}
          </dl>
        )}
        {b.formats && (
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {b.formats.map((r) => (
              <div key={r.format} className="rounded-2xl border border-white/10 bg-black/30 p-3">
                <p className="text-[12px] font-bold text-empire">{FORMAT_NAMES[r.format]}</p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-neutral-500">{FORMAT_HOW[r.format]}</p>
                <p className="mt-2 text-[13.5px] font-semibold leading-snug text-white">« {r.title} »</p>
                {!!r.items?.length && <p className="mt-1 text-[12px] leading-snug text-neutral-400">{r.items.join(' · ')}</p>}
              </div>
            ))}
          </div>
        )}
        {f?.usage && (
          <div className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-neutral-500">Ce qui se passe</p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-neutral-300">{f.usage}</p>
          </div>
        )}
        {/* Ce qu'Empire fait : un bouton par façon de le faire */}
        <div className={`mt-5 grid gap-2 ${b.options.length === 2 ? 'sm:grid-cols-2' : b.options.length >= 3 ? 'sm:grid-cols-3' : ''}`}>
          {b.options.map((o, k) => (
            <button key={o.label} type="button" onClick={() => onGo(o)}
              className={`group flex flex-col rounded-2xl p-3.5 text-left transition ${k === 0 ? 'bg-empire text-black hover:brightness-110' : 'border border-white/15 bg-white/[0.05] text-white hover:border-empire/60 hover:bg-white/[0.09]'}`}>
              <span className="flex items-center gap-1.5 text-[15px] font-extrabold">{o.label} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
              <span className={`mt-1 text-[12.5px] leading-snug ${k === 0 ? 'text-black/70' : 'text-neutral-400'}`}>{o.desc}</span>
            </button>
          ))}
        </div>
      </div>
      {f?.phone && <div className="hidden items-center justify-center md:flex">{f.phone}</div>}
    </motion.article>
  )
}

/**
 * Son analyse : son compte et ses concurrents lus, puis une recommandation par fonctionnalité d'Empire, tirée de ses vrais chiffres,
 * rangée dans l'offre qui la fait. Tout est bloqué tant qu'il n'a pas donné son email. Chaque bouton ouvre les 3 offres.
 */
export function AnalysisSheet({ profile, tagline, feature, onOffer, onClose }: { profile: Profile; tagline?: string; feature?: FeatureView; onOffer: (label: string, action: ActionKey) => void; onClose: () => void }) {
  const a = useAnalysis(profile, tagline)
  const blocks = useBlocks(profile, tagline)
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
  let n = 0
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
            <h2 className="mt-0.5 text-balance text-2xl font-semibold leading-tight tracking-[-0.035em] sm:text-[2.1rem]">{blocks.filter((b) => b.options.length).length} choses à faire sur ton compte</h2>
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

        {!open && (
          <div className="relative z-10 mt-6 rounded-3xl border border-empire/50 bg-[#121410] p-5 shadow-[0_0_60px_rgba(218,252,104,0.12)] sm:p-6">
            <p className="text-xl font-semibold tracking-[-0.02em]">Tes {blocks.filter((b) => b.options.length).length} recommandations sont prêtes</p>
            <p className="mt-1 text-[14px] text-neutral-400">Ce que tu peux refaire chez tes concurrents, tes posts à relancer, et comment trouver des clients avec tes abonnés. Ton email, et tu vois tout. Gratuit.</p>
            <form onSubmit={(e) => { e.preventDefault(); get() }} className="mt-4 flex max-w-lg flex-col gap-2 sm:flex-row">
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" placeholder="ton@email.fr" aria-label="Ton email"
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base text-white placeholder:text-neutral-500 focus:border-empire/60 focus:outline-none" />
              <button type="submit" disabled={state === 'busy'} className="offer-shine inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-empire px-5 py-3 font-bold text-black transition hover:brightness-110 disabled:opacity-70">Voir mon analyse <ArrowRight className="h-4 w-4" /></button>
            </form>
            {err && <p className="mt-1.5 text-[13px] text-red-400">{err}</p>}
          </div>
        )}

        <div className={`mt-8 space-y-10 ${open ? '' : 'pointer-events-none max-h-[520px] select-none overflow-hidden blur-[7px] [mask-image:linear-gradient(to_bottom,black_40%,transparent)]'}`} aria-hidden={!open || undefined}>
          {SECTIONS.map((sec) => {
            const mine = blocks.filter((b) => b.offer === sec.id)
            if (!mine.length) return null
            return (
              <section key={sec.id}>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-white/10 pb-3">
                  <span className="rounded-full bg-empire/15 px-3 py-1 text-[12px] font-bold text-empire">{sec.name}</span>
                  <h3 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">{sec.title}</h3>
                </div>
                <div className="mt-4 space-y-4">
                  {mine.map((b) => <BlockCard key={b.key} b={b} n={++n} feature={feature} live={open} onGo={(o) => onOffer(toYou(o.label), o.action)} />)}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </Modal>
  )
}
