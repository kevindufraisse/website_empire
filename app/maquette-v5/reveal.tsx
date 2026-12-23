'use client'

/**
 * L'effet « waouh » de l'accueil (Kevin, 13 décembre 2026) :
 * - LiveReveal : pendant qu'Empire lit son compte, ce qu'il trouve apparaît en direct, ligne par ligne
 *   (son post le plus vu, ce qu'il fait, ses concurrents un par un), puis « ton mois est prêt ».
 * - AnalysisSheet : son analyse (son compte et ses concurrents lus), une recommandation claire par fonctionnalité, toute l'analyse contre son email.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import { useMotionPreference } from './motionPreference'
import { ArrowDown, ArrowRight, Check, Loader2, Smartphone, UserRound } from 'lucide-react'
import { usePreview } from './previewSlots'
import { Modal } from './gates'
import { NetIcon, type Net } from '../maquette-v2/ui'
import { SELLS, clearPrefillEmail, contextOffer, giftStart, markAccountCreated, markAccountOlder, offerById, prefillEmail, saveEmail, savedEmail, type ActionKey, type OfferId } from './offers'
import { WowList, useWowCards, useWowSnapshot, type ContentIdea } from './wow'
import { PersonaPhone, type RemakeMode, type Visual } from './persona'
import { type FilmAsk } from './film'
import { median } from './insight'
import { useDiscovery } from './discovery'
import { fmtViews, nb, shortCaption, useCompetitors, useInsight, type AutoCompetitor, type Profile, type Reel, type Remake } from './profile'

/** Sa photo, et l'icône de son réseau. Si la photo ne charge pas : une icône, jamais un rond vide. */
function Avatar({ src, net }: { src?: string | null; net: Net }) {
  const [bad, setBad] = useState(false)
  return (
    <span className="relative h-14 w-14 shrink-0">
      {src && !bad
        ? <img src={src} alt="" onError={() => setBad(true)} className="h-14 w-14 rounded-full object-cover" />
        : <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.06] text-neutral-400"><UserRound className="h-6 w-6" /></span>}
      <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#0d0d0e] bg-[#17181b] [&_svg]:h-3.5 [&_svg]:w-3.5"><NetIcon n={net} /></span>
    </span>
  )
}

const ease = [0.22, 1, 0.36, 1] as const

function CountUp({ to, ms = 1100 }: { to: number; ms?: number }) {
  const still = useMotionPreference()
  const [v, setV] = useState(still ? to : 0)
  useEffect(() => {
    if (still) { setV(to); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms))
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
        <b className="font-semibold">{nb(list.length, 'compte')}</b>{best ? <span className="text-neutral-400"> · jusqu’à <span className="text-empire"><CountUp to={best} ms={1400} /></span> vues</span> : null}
      </motion.span>
    </div>
  )
}

/**
 * Sous sa carte « Connecté » : ce qu'Empire trouve, en direct. Chaque ligne passe d'attente à en cours à cochée,
 * et la dernière ouvre son mois. Rien d'inventé : chaque ligne vient de son compte ou de ses concurrents.
 */
export function LiveReveal({ profile, loading, tagline, onMonth, onSee, onReady }: {
  profile: Profile | null; loading: boolean; tagline?: string; onMonth: () => void; onSee: () => void
  onReady: (ready: boolean) => void
}) {
  const comp = useCompetitors()
  const ins = useInsight()
  const posts = profile?.posts ?? []
  const best = [...posts].filter((p) => p.views > 0).sort((a, b) => b.views - a.views)[0] ?? null
  const mid = median(posts.map((p) => p.views))
  const times = best && mid ? Math.round(best.views / mid) : 0
  const what = (tagline || ins.value?.tagline || ins.value?.niche || comp.niche || '').trim()
  // Un profil déjà en cache se révèle rapidement. Le chargement réel garde la priorité.
  const still = useMotionPreference()
  // Déjà là au premier affichage : il revient, on ne rejoue pas la lecture. Relu en fond : on ne la rejoue pas non plus.
  const known = useRef(!!profile)
  const [tick, setTick] = useState(profile ? 3 : 0)
  const who = profile ? `${profile.net}:${profile.handle}` : ''
  useEffect(() => {
    if (!who) { known.current = false; setTick(0); return }
    if (still || known.current) { setTick(3); return }
    setTick(1)
    const second = setTimeout(() => setTick(2), 350)
    const third = setTimeout(() => setTick(3), 750)
    return () => { clearTimeout(second); clearTimeout(third) }
  }, [who, still])
  const readDone = !!profile && tick >= 1
  const whatDone = readDone && tick >= 2 && (!!what || (!ins.loading && !loading))
  const compDone = whatDone && tick >= 3 && !comp.loading
  const ready = compDone && !loading && !ins.loading
  useEffect(() => { onReady(ready) }, [ready, onReady])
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
          {what && whatDone ? <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{what}</motion.span> : whatDone ? <span className="text-neutral-400">Tes posts ne disent pas encore de quoi tu parles</span> : readDone ? <span className="text-neutral-400">Empire comprend ce que tu vends…</span> : <span>En attente</span>}
        </Row>
        <Row i={2} state={st(compDone, whatDone)} title="Ceux qui percent dans ta niche">
          {comp.list.length && compDone ? <CompetitorFaces list={comp.list} />
            : comp.needNiche ? <span className="text-neutral-400">Dis ce que tu vends juste en dessous</span>
              : readDone ? <span className="text-neutral-400">Empire cherche tes concurrents…</span> : <span>En attente</span>}
        </Row>
      </ul>
      <div className="px-1 pb-1 pt-2">
        <button type="button" disabled={!ready} onClick={onMonth}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 font-bold text-black transition-colors enabled:hover:bg-[#e6ff99] disabled:bg-white/5 disabled:text-neutral-300">
          <span role="status">{ready ? 'Voir mon analyse' : 'Analyse en cours…'}</span>
          {ready && <ArrowRight className="h-4 w-4" />}
        </button>
        <button type="button" onClick={onSee} className="mx-auto flex min-h-11 items-center gap-1.5 text-sm font-medium text-neutral-300 hover:text-white">Découvrir les fonctionnalités <ArrowDown className="h-3.5 w-3.5" /></button>
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Le mur de reels (accueil, avant son compte)                         */
/* ------------------------------------------------------------------ */

// Le mur montre de vrais reels viraux d'autres créateurs (recherche Empire, vraies vues), jamais ceux de Kevin.
type WallItem = { img: string; views?: number }
function useWall(): WallItem[] {
  return useDiscovery().reels.map(r => ({ img: r.thumb, views: r.views }))
}

function WallCard({ it, hot }: { it: WallItem; hot: boolean }) {
  return (
    <div className="relative h-[150px] w-[86px] shrink-0 overflow-hidden rounded-xl bg-white/[0.04] ring-1 ring-white/10 sm:h-[176px] sm:w-[100px]">
      {it.img ? <Img src={it.img} className="h-full w-full" /> : <span className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-white/[0.025]" />}
      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
      {it.views ? <span className="absolute bottom-1.5 left-1.5 text-[11px] font-semibold tabular-nums text-white">{fmtViews(it.views)}</span> : null}
      {hot && it.img && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-empire shadow-[0_0_8px_#dafc68]" />}
    </div>
  )
}

function WallRow({ items, reverse, seconds, active }: { items: WallItem[]; reverse?: boolean; seconds: number; active: boolean }) {
  const list = [...items, ...items]
  return (
    <div className="overflow-hidden">
      <div className="empire-wall-row flex w-max gap-2.5" style={{
        animationDuration: seconds + 's',
        animationDirection: reverse ? 'reverse' : 'normal',
        animationPlayState: active ? 'running' : 'paused',
      }}>
        {list.map((it, i) => <WallCard key={i} it={it} hot={i % 5 === 2} />)}
      </div>
    </div>
  )
}

/**
 * Sous le champ, avant qu'il donne son compte : un mur de reels qui défile doucement, un trait lumineux qui le parcourt
 * comme une lecture, et une seule ligne pour dire ce que c'est. Calme : rien ne clignote, rien à lire.
 */
export function ReelWall() {
  const still = useMotionPreference()
  const ref = useRef<HTMLDivElement>(null)
  const visible = useInView(ref, { margin: '100px 0px' })
  const base = useWall()
  // Chaque moitié couvre un grand écran avant de reprendre au début.
  const wall = base.length >= 20 ? base : Array.from({ length: Math.ceil(20 / Math.max(1, base.length)) }, () => base).flat().slice(0, 20)
  return (
    <div ref={ref} className="mt-8 flex w-screen max-w-none flex-col items-center sm:mt-10">
    <div aria-hidden className="relative w-full select-none" style={{ maskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)' }}>
      <div className="space-y-2.5">
        <WallRow items={wall} seconds={80} active={visible && !still} />
        <div className="hidden sm:block"><WallRow items={[...wall].reverse()} reverse seconds={95} active={visible && !still} /></div>
      </div>
    </div>
      <p className="mt-4 flex items-center justify-center gap-2 px-4 text-center text-[13px] text-neutral-400">
        <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-empire opacity-50" /><span className="relative inline-flex h-2 w-2 rounded-full bg-empire" /></span>
        Des reels repérés par Empire
      </p>
    </div>
  )
}

/** Pendant la lecture de son compte : ses posts arrivent un par un, un trait les parcourt, leurs vues montent. */
export function PostScan({ posts }: { posts: { thumb: string; views: number }[] }) {
  const still = useMotionPreference()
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
    if (!formats.length && bestTxt) formats.push({ label: 'Classement', title: `${bestTxt} : du pire au meilleur` }, { label: 'Questions', title: `Les questions qu’on te pose sur «\u00a0${bestTxt}\u00a0»` })
    const topComp = competitors[0]
    const actions = [
      top ? `Refais ton post le plus vu («\u00a0${bestTxt || 'ton meilleur post'}\u00a0») dans un autre format cette semaine.` : 'Publie un reel par jour pendant 2 semaines pour trouver ce qui prend.',
      topComp ? `Copie la structure du reel de @${topComp.handle} (${nb(topComp.views, 'vue')}) avec tes mots.` : 'Choisis 3 comptes de ta niche et regarde leurs reels les plus vus du mois.',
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
          ? <>Si tes {vals.length} prochains posts faisaient comme ton meilleur : <b className="text-empire">{nb(ifBest, 'vue')}</b> au lieu de {fmtViews(sum)}.</>
          : <>Tes {vals.length} derniers posts, du plus vu au moins vu. <span className="text-neutral-500">Survole pour voir avec ton meilleur post partout.</span></>}
      </p>
    </div>
  )
}

/** Comment chaque format d'Empire se joue, en une phrase (les règles des formats d'Empire). */
const FORMAT_HOW: Record<string, string> = {
  classement: 'Une tier list de S à D : tu classes, face caméra.',
  devine: 'Tu montres 4 photos floues, tu fais deviner, puis chacune devient nette avec son nom.',
  pourcontre: 'Chaque élément va dans «\u00a0pour\u00a0» ou «\u00a0contre\u00a0».',
  questions: 'Une fausse FAQ, comme le sticker «\u00a0Pose-moi une question\u00a0» d’Instagram.',
}
const NET_NAME: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', linkedin: 'LinkedIn' }

/** Un bouton d'une recommandation : ce qu'Empire fait, en clair, et l'action qu'il paie. */
type Option = { label: string; desc: string; action: ActionKey; mode?: RemakeMode }
/**
 * Une recommandation : ce qu'on a vu sur son compte ou chez un concurrent (avec la vraie image et le vrai chiffre),
 * ce qu'on lui conseille, ce qu'Empire fait, et l'écran fait avec son compte. `prio` la range dans son onglet.
 */
type Block = {
  key: string
  offer: OfferId
  prio: number
  /** La fonctionnalité du site : son texte « comment ça marche ». */
  line: string
  short: string
  seen: { thumb?: string | null; views?: number; tag: string; text: string }
  title: string
  detail?: { label: string; value: string }[]
  formats?: Remake[]
  visual?: Visual
  /** Les idées de contenu tirées des reels dans son sujet : son avis sur chacun (Kevin, 17 décembre 2026). */
  ideas?: ContentIdea[]
  options: Option[]
}

const firstFollowers = new Map<string, { n: number; at: number } | null>()
const followersKey = (h: string) => `empire_followers_${h.toLowerCase()}`
const quote = (s?: string, n = 60) => `«\u00a0${shortCaption(s, n) || 'ton post'}\u00a0»`
/** Un reel qui demande de commenter un mot : un post « lead magnet ». */
const ASKS_COMMENT = /\bcommente|comment\s+["“«]?[A-Z]{3,}|écris\s+["“«]?[A-Z]{3,}/i

/**
 * Les reels de ses concurrents qui parlent vraiment de son sujet : Empire lit chaque vidéo et garde les bons,
 * avec une phrase sur ce que dit chacun. `undefined` pendant la lecture ; `null` si on n'a pas pu trier.
 */
const pickCache = new Map<string, PickT[] | null>()
/** Un reel dans son sujet, lu par Empire, et l'idée de contenu qu'il en tire (son avis dessus). */
type PickT = { url: string; about: string; titre?: string; forme?: 'reagir' | 'post' | 'copier' }
function usePicks(reels: Reel[], niche: string, audience?: string) {
  const list = useMemo(() => {
    const seen = new Set<string>()
    return [...reels].filter((r) => r.url && r.views > 0).sort((x, y) => y.views - x.views).filter((r) => (seen.has(r.url) ? false : (seen.add(r.url), true))).slice(0, 6)
  }, [reels])
  const key = `${niche}|${list.map((r) => r.url).join(',')}`
  // Gardé pour la visite : rouvrir l'analyse ne relance pas la lecture des vidéos.
  const [res, setRes] = useState<{ key: string; picks: PickT[] | null } | null>(() => (pickCache.has(key) ? { key, picks: pickCache.get(key)! } : null))
  useEffect(() => {
    if (!niche || !list.length) return
    if (pickCache.has(key)) { setRes({ key, picks: pickCache.get(key)! }); return }
    let off = false
    fetch('/api/maquette/pick', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ niche, audience, reels: list.map((r) => ({ url: r.url, caption: r.caption, author: r.author, views: r.views })) }) })
      .then((r) => r.json()).catch(() => ({ picks: null }))
      .then((j: { picks?: PickT[] | null }) => { const picks = Array.isArray(j?.picks) ? j.picks : null; pickCache.set(key, picks); if (!off) setRes({ key, picks }) })
    return () => { off = true }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!niche || !list.length) return { list, picks: null as PickT[] | null, loading: false }
  if (!res || res.key !== key) return { list, picks: undefined, loading: true }
  return { list, picks: res.picks, loading: false }
}

/** Une recommandation par fonctionnalité, faite avec ses vrais posts, rangée par priorité pour son compte. */
function useBlocks(profile: Profile, tagline?: string): Block[] {
  const comp = useCompetitors()
  const ins = useInsight()
  const allReels = useMemo(() => comp.list.flatMap((c) => c.reels || []), [comp.list])
  const pk = usePicks(allReels, ins.value?.niche || tagline || '', ins.value?.audience)
  // Ses abonnés à sa visite précédente, sur cet appareil : le seul « nouveaux abonnés » qu'on peut dire vrai.
  // Lu une seule fois par visite : on le garde en mémoire, sinon il serait écrasé en rouvrant l'analyse.
  const [prev] = useState<{ n: number; at: number } | null>(() => {
    const k = profile.handle.toLowerCase()
    if (!firstFollowers.has(k)) {
      try { firstFollowers.set(k, JSON.parse(localStorage.getItem(followersKey(profile.handle)) || 'null')) } catch { firstFollowers.set(k, null) }
    }
    return firstFollowers.get(k) ?? null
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
    const followers = profile.followers ?? 0
    const byViews = [...posts].filter((p) => p.views > 0).sort((x, y) => y.views - x.views)
    const top = byViews[0]
    // Les reels dans son sujet, lus par Empire ; si on n'a pas pu trier, les plus vus de ses concurrents ; pendant la lecture, aucun.
    const about = new Map((pk.picks || []).map((p) => [p.url, p.about]))
    const reels = pk.picks ? pk.list.filter((r) => about.has(r.url)) : pk.picks === null ? pk.list : []
    const who = (r: { author?: string }) => `@${r.author || 'un concurrent'}`
    const subject = ins.value?.subject

    // Idées en vues
    const r0 = reels[0]
    const pickOf = new Map((pk.picks || []).map((p) => [p.url, p]))
    const ideas: ContentIdea[] = reels.flatMap((r) => { const p = pickOf.get(r.url); return p?.titre && p.forme ? [{ titre: p.titre, forme: p.forme, reel: r }] : [] })
    if (r0) {
      out.push({ key: 'remake', offer: 'idees', prio: 100, line: 'copy', short: `Refaire le reel de ${who(r0)}`, ideas,
        title: 'Ce reel perce dans ta niche. Refais-le à ta façon.',
        seen: { thumb: r0.thumb, views: r0.views, tag: `Chez ${who(r0)} · ${nb(r0.views, 'vue')}`, text: about.get(r0.url) ? `${about.get(r0.url)}.` : `${quote(r0.caption, 70)} a fait ${nb(r0.views, 'vue')}.` },
        visual: { kind: 'remake', reel: r0, about: about.get(r0.url) },
        options: [
          { label: 'Le refaire avec ta tête', desc: 'Tu te filmes en disant son texte avec tes mots. Empire monte ta vidéo comme la sienne.', action: 'copy', mode: 'copy' },
          { label: 'Le cloner', desc: 'Ton visage et ta voix sur ce reel, sans te filmer.', action: 'clone', mode: 'clone' },
          { label: 'Réagir dessus', desc: 'Toi en haut qui réagis, sa vidéo en dessous, l’accroche au milieu. Empire monte les deux.', action: 'reaction', mode: 'reaction' },
        ] })
    } else if (pk.loading) {
      out.push({ key: 'remake-wait', offer: 'idees', prio: 100, line: 'none', short: 'Les reels de tes concurrents…', title: 'Empire regarde les vidéos de tes concurrents…',
        seen: { tag: 'Dans ta niche', text: 'Il garde seulement celles qui parlent de ton sujet.' }, options: [] })
    }
    const remakes = (ins.value?.remakes ?? []).filter((r) => FORMAT_HOW[r.format])
    if (top && remakes.length) {
      out.push({ key: 'formats', offer: 'idees', prio: 90, line: 'formats', short: 'Ton meilleur post en tier list et 3 autres formats',
        title: 'Ton meilleur post, refait dans les formats qui percent.',
        seen: { thumb: top.thumb, views: top.views, tag: `Ton post le plus vu · ${nb(top.views, 'vue')}`, text: `${quote(top.caption, 70)}${subject ? `. Le sujet : ${subject}` : ''}.` },
        formats: remakes, visual: { kind: 'formats', remakes, post: top },
        options: [{ label: 'Refaire mon post dans ces formats', desc: 'Empire écrit chaque format pour toi. Tu parles 20 secondes, Empire monte.', action: 'format' }] })
    }
    if (comp.list.length >= 1) {
      const people = comp.list.slice(0, 4)
      out.push({ key: 'watch', offer: 'idees', prio: 70, line: 'watch', short: `Suivre ${people.map((c) => `@${c.handle}`).slice(0, 2).join(', ')}`,
        title: 'Vois chaque matin ce qui marche chez tes concurrents.',
        seen: { tag: 'Dans ta niche', text: `${people.map((c) => `@${c.handle}`).join(', ')} : leurs posts les plus vus, prêts à refaire.` },
        visual: { kind: 'watch', people },
        options: [{ label: 'Suivre ces comptes', desc: 'Chaque matin, leurs posts qui ont le plus de vues, à refaire en un clic.', action: 'watch' }] })
    }

    // Vues en abonnés
    if (top) {
      const toLinkedin = profile.net !== 'linkedin'
      out.push({ key: 'cascade', offer: 'vues', prio: followers >= 10_000 ? 100 : 80, line: 'nets', short: toLinkedin ? 'Ta meilleure vidéo devient un post LinkedIn' : 'Ton meilleur post devient une vidéo',
        title: toLinkedin ? 'Ta vidéo qui a marché devient un post LinkedIn.' : 'Ton post qui a marché devient une vidéo.',
        seen: { thumb: top.thumb, views: top.views, tag: `Ton post le plus vu · ${nb(top.views, 'vue')}`, text: `${quote(top.caption, 70)} n’existe que sur ${net}.` },
        visual: { kind: 'cascade', post: top, toLinkedin },
        options: [{ label: toLinkedin ? 'En faire un post LinkedIn' : 'En faire une vidéo', desc: toLinkedin ? 'Empire écrit le post à partir de ta vidéo, avec tes mots, et le publie.' : 'Ton post devient une vidéo, publiée sur tes autres réseaux.', action: 'cascade' }] })
      out.push({ key: 'nets', offer: 'vues', prio: 85, line: 'nets', short: `Publier ailleurs que sur ${net}`,
        title: `Tes posts ne vivent que sur ${net}. Publie-les partout.`,
        seen: { thumb: top.thumb, views: top.views, tag: 'Tes posts', text: `${quote(top.caption, 60)} n’a été publié que sur ${net}.` },
        visual: { kind: 'nets', post: top },
        options: [{ label: 'Publier sur 7 réseaux', desc: 'Le même post part sur LinkedIn, X, Threads, Instagram, TikTok, YouTube et Facebook, réécrit au format de chacun. Tu valides une fois.', action: 'nets' }] })
      const big = byViews.filter((p) => p.views >= 10_000)
      const rp = big[0] || top
      out.push({ key: 'repost', offer: 'vues', prio: big.length ? 95 : 60, line: 'repost', short: big.length > 1 ? `Republier tes ${big.length} posts à +10 000 vues` : 'Republier ton post qui a marché',
        title: big.length > 1 ? `Tes ${big.length} posts à plus de 10 000 vues peuvent repartir.` : big.length ? 'Ton post à plus de 10 000 vues peut repartir.' : 'Ton post qui a le mieux marché peut repartir.',
        seen: { thumb: rp.thumb, views: rp.views, tag: 'Republication automatique', text: big.length > 1 ? `${big.length} de tes ${posts.length} derniers posts ont dépassé 10\u00a0000 vues.` : big.length ? 'Un de tes derniers posts a dépassé 10\u00a0000 vues.' : `${quote(rp.caption, 60)} a fait ${nb(rp.views, 'vue')}.` },
        visual: { kind: 'repost', post: rp, count: big.length },
        options: [{ label: 'Activer la republication', desc: 'Tu fixes la règle une fois. Empire republie tout seul les posts qui ont marché.', action: 'repost' }] })
      // Instagram n'ouvre les reels d'essai qu'à partir de 1 000 abonnés : en dessous, on ne le propose pas.
      if (profile.net === 'instagram' && followers >= 1000) {
        out.push({ key: 'trial', offer: 'vues', prio: followers < 10_000 ? 90 : 65, line: 'trial', short: 'Montrer tes reels aux non-abonnés',
          title: 'Montre tes reels à des gens qui ne te suivent pas encore.',
          seen: { thumb: top.thumb, views: top.views, tag: 'Tes reels', text: `Aujourd’hui, ils partent d’abord chez tes ${nb(followers, 'abonné')}.` },
          visual: { kind: 'trial', post: top },
          options: [{ label: 'Montrer mes reels à des inconnus', desc: 'Empire publie tes reels en mode «\u00a0essai\u00a0» d’Instagram : montrés uniquement à des gens qui ne te suivent pas.', action: 'trial' }] })
      }
    }
    out.push({ key: 'shoot', offer: 'vues', prio: 50, line: 'shoot', short: 'Des images pro de toi sur chaque post',
      title: 'Une image pro de toi sur chaque post, sans photographe.',
      seen: { thumb: profile.photo, tag: 'Ta photo de profil', text: 'Une photo de toi suffit : miniature YouTube, couverture du reel, image du post.' },
      visual: { kind: 'shoot', post: top },
      options: [{ label: 'Créer mes photos', desc: 'Empire crée l’image de chaque post à partir d’une photo de toi.', action: 'shoot' }] })
    const sells = posts.filter((p) => SELLS.test(p.caption || '')).length
    const hasLink = /https?:\/\//i.test(profile.bio || '') || sells > 0
    if (top) {
      out.push({ key: 'link', offer: 'vues', prio: hasLink ? 55 : 75, line: 'link', short: 'Savoir quel post t’amène des clients',
        title: 'Sache quel post t’amène des clients.',
        seen: { thumb: top.thumb, views: top.views, tag: hasLink ? 'Tes liens' : 'Ce qui manque', text: hasLink ? 'Tu mets des liens, mais tu ne sais pas lequel rapporte.' : posts.length > 1 ? `Aucun de tes ${posts.length} derniers posts ne renvoie vers ce que tu vends.` : 'Ton dernier post ne renvoie pas vers ce que tu vends.' },
        visual: { kind: 'link', post: top },
        options: [{ label: 'Créer mon lien suivi', desc: 'Ton lien suivi sous chaque post (sur LinkedIn, en premier commentaire, pour ne pas couper la portée). Chaque clic est compté, jusqu’à la vente.', action: 'link' }] })
    }

    // Abonnés en clients
    if (profile.followers != null) {
      const gained = prev && profile.followers > prev.n ? profile.followers - prev.n : 0
      out.push({ key: 'welcome', offer: 'clients', prio: gained ? 110 : followers >= 1000 ? 100 : 70, line: 'welcome', short: gained ? gained > 1 ? `Accueillir tes ${fmtViews(gained)} nouveaux abonnés` : 'Accueillir ton nouvel abonné' : 'Dire bonjour à chaque nouvel abonné',
        title: 'Dis bonjour à chaque nouvel abonné. Sa réponse devient un lead.',
        seen: { thumb: profile.photo, tag: `${nb(profile.followers, 'abonné')}`, text: gained
          ? `${fmtViews(gained)} ${gained > 1 ? 'nouveaux abonnés' : 'nouvel abonné'} depuis ta dernière visite, le ${new Date(prev!.at).toLocaleDateString('fr-FR')}.`
          : 'Chaque nouvel abonné arrive sans un mot de toi.' },
        visual: { kind: 'welcome', followers: profile.followers, gained },
        options: [{ label: 'Accueillir mes abonnés', desc: 'Empire envoie un message à chaque nouvel abonné. Sa réponse devient un lead.', action: 'welcome' }] })
    }
    const talk = [...posts].sort((x, y) => (y.comments || 0) - (x.comments || 0))[0]
    const magnet = (pk.picks ? reels : allReels).find((r) => ASKS_COMMENT.test(r.caption || ''))
    if (talk) {
      const c = talk.comments || 0
      out.push({ key: 'keyword', offer: 'clients', prio: c >= 10 ? 95 : 60, line: 'keyword', short: 'Envoyer ta ressource à ceux qui commentent',
        title: 'Ceux qui commentent reçoivent ta ressource en DM.',
        seen: { thumb: talk.thumb, views: talk.views, tag: c ? `Ton post le plus commenté · ${nb(c, 'commentaire')}` : 'Tes commentaires', text: magnet ? `Ton concurrent ${who(magnet)} le fait déjà : il demande de commenter un mot pour recevoir sa ressource.` : `${quote(talk.caption, 60)} : un mot à commenter, et chacun reçoit ta ressource.` },
        visual: { kind: 'keyword', post: talk, comments: c },
        options: [{ label: 'Choisir mon mot-clé', desc: 'Un mot à commenter : chaque personne qui le commente reçoit ta ressource en DM.', action: 'keyword' }] })
    }
    if (posts.length) {
      out.push({ key: 'sales', offer: 'clients', prio: sells === 0 ? 85 : 65, line: 'sales', short: 'Un post de vente chaque semaine',
        title: sells === 0 ? 'Ton offre n’apparaît dans aucun de tes posts. Publie-la chaque semaine.' : 'Tes posts de vente, republiés chaque semaine.',
        seen: { tag: 'Tes derniers posts', text: sells === 0 ? (posts.length > 1 ? `Aucun de tes ${posts.length} derniers posts ne parle de ce que tu vends.` : 'Ton dernier post ne parle pas de ce que tu vends.') : sells === 1 ? 'Un de tes derniers posts vend. Il disparaît du fil en quelques jours.' : `${sells} de tes ${posts.length} derniers posts vendent. Ils disparaissent du fil en quelques jours.` },
        visual: { kind: 'sales', posts: byViews },
        options: [{ label: 'Lancer mes posts de vente', desc: 'Ton offre déclinée en post, story, reel, post LinkedIn et post texte. Empire les republie chaque semaine, sur tous tes réseaux.', action: 'sales' }] })
    }
    const nl = ins.value?.newsletter
    if (nl?.subject) {
      out.push({ key: 'mail', offer: 'clients', prio: 75, line: 'mail', short: 'Ton meilleur post en newsletter',
        title: 'Ton meilleur post devient une newsletter.',
        seen: { thumb: top?.thumb, views: top?.views, tag: 'Ton post le plus vu', text: `${quote(top?.caption, 60)}, réécrit pour ta liste.` },
        detail: [{ label: 'Objet', value: `«\u00a0${nl.subject}\u00a0»` }],
        visual: { kind: 'mail', subject: nl.subject, body: nl.body, post: top },
        options: [{ label: 'Envoyer cette newsletter', desc: 'Empire l’écrit avec tes mots, avec ton lien suivi.', action: 'mail' }] })
    }
    out.push({ key: 'long', offer: 'clients', prio: profile.net === 'youtube' ? 90 : 40, line: 'long', short: 'Ta vidéo longue montée et découpée',
      title: 'Ta vidéo longue, montée et découpée en reels.',
      seen: profile.net === 'youtube' && top ? { thumb: top.thumb, views: top.views, tag: `Ta vidéo · ${nb(top.views, 'vue')}`, text: `${quote(top.caption, 60)} peut devenir des reels.` } : { tag: 'Podcast, live, interview', text: 'Tu filmes 20 à 40 minutes, notre équipe fait le reste.' },
      visual: { kind: 'long' },
      options: [{ label: 'Envoyer ma vidéo', desc: 'Notre équipe la monte et la découpe dans les formats qui marchent.', action: 'long' }] })
    return out.sort((x, y) => y.prio - x.prio)
  }, [profile, comp.list, ins.value, prev, pk.picks, pk.list, pk.loading, allReels])
}

const TABS3: { id: OfferId; goal: string }[] = [
  { id: 'idees', goal: 'Faire des vues' },
  { id: 'vues', goal: 'Avoir des abonnés' },
  { id: 'clients', goal: 'Avoir des ventes' },
]
const priceOf = (id: OfferId) => { const o = offerById(id); return o.firstMonth ? `${o.firstMonth}\u00a0€ le premier mois` : `${o.price}\u00a0€/mois` }

/** Ce que la page d'accueil dit d'une fonctionnalité : son texte « comment ça marche ». */
export type FeatureView = (line: string) => { usage: string; phone: ReactNode } | null

/** « Le refaire avec ta tête » sur le bouton, « le refaire avec ta tête » dans la fenêtre des offres ; « mes » devient « tes ». */
const toYou = (c: string) => c.toLowerCase().replace(/\bmes\b/g, 'tes').replace(/\bma\b/g, 'ta').replace(/\bmon\b/g, 'ton')

/** Le détail d'une recommandation : ce qu'on a vu, ce qu'on conseille, ce qui se passe, ses boutons, et son écran. */
function BlockDetail({ b, profile, feature, onGo, onFilm }: { b: Block; profile: Profile; feature?: FeatureView; onGo: (o: Option) => void; onFilm?: (a: FilmAsk) => void }) {
  const [mode, setMode] = useState<RemakeMode>('copy')
  const usage = feature?.(b.line)?.usage
  // Se filmer tout de suite : pour copier ou réagir à un reel, et pour un format. Le clone, lui, ne se filme pas.
  const film = !onFilm ? null
    : b.visual?.kind === 'remake' && mode !== 'clone' ? b.visual
    : b.visual?.kind === 'formats' && b.formats?.length ? b.visual : null
  const startFilm = async () => {
    if (!onFilm || !film) return
    if (film.kind === 'formats') {
      const r = b.formats![0]
      onFilm({ kind: 'format', title: r.title, script: [r.hook, ...r.items].filter(Boolean), handle: profile.handle })
      return
    }
    const who = `@${film.reel.author || 'un concurrent'}`
    if (mode === 'reaction') {
      onFilm({ kind: 'reaction', title: `Réagis au reel de ${who}`, script: [film.about || shortCaption(film.reel.caption, 120) || `Le reel de ${who}`, 'Ce que tu en penses, en 30 secondes : d’accord, pas d’accord, et pourquoi.'], handle: profile.handle })
      return
    }
    onFilm({ kind: 'copy', title: `Copie le reel de ${who}`, intro: 'Son texte, à lire face caméra :', transcriptOf: film.reel.url, script: [film.about || shortCaption(film.reel.caption, 120) || `Le reel de ${who}`], handle: profile.handle })
  }
  return (
    <motion.div key={b.key} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease }} className="grid gap-5 md:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        <div className="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-2.5 pr-4">
          {b.seen.thumb !== undefined && (
            <div className="relative h-[76px] w-[50px] shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10">
              <Img src={b.seen.thumb} className="h-full w-full" />
              {!!b.seen.views && <><span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" /><span className="absolute bottom-1 left-1 text-[9.5px] font-bold text-white">{fmtViews(b.seen.views)}</span></>}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.13em] text-empire">{b.seen.tag}</p>
            <p className="mt-0.5 text-[13.5px] leading-snug text-neutral-200">{b.seen.text}</p>
          </div>
        </div>
        <h3 className="mt-4 text-balance text-[1.4rem] font-semibold leading-[1.15] tracking-[-0.03em] text-white sm:text-[1.6rem]">{b.title}</h3>
        {b.detail && <p className="mt-2 text-[13px] text-neutral-300">{b.detail.map((d) => <span key={d.label}><span className="text-neutral-500">{d.label} : </span>{d.value}</span>)}</p>}
        {b.formats && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {b.formats.map((r) => (
              <div key={r.format} className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <p className="text-[11.5px] font-bold text-empire">{FORMAT_NAMES[r.format]} <span className="font-normal text-neutral-500">· {FORMAT_HOW[r.format]}</span></p>
                <p className="mt-1 text-[13px] font-semibold leading-snug text-white">«&nbsp;{r.title}&nbsp;»</p>
              </div>
            ))}
          </div>
        )}
        {usage && <p className="mt-3 text-[13px] leading-relaxed text-neutral-400"><span className="font-bold text-neutral-300">Ce qui se passe : </span>{usage}</p>}
        <div className={`mt-4 grid gap-2 ${b.options.length >= 3 ? 'sm:grid-cols-3' : ''}`}>
          {b.options.map((o, k) => (
            <button key={o.label} type="button" onClick={() => onGo(o)} onMouseEnter={() => o.mode && setMode(o.mode)} onFocus={() => o.mode && setMode(o.mode)}
              className={`group flex flex-col rounded-2xl p-3.5 text-left transition ${(o.mode ? o.mode === mode : k === 0) ? 'bg-empire text-black hover:brightness-110' : 'border border-white/15 bg-white/[0.05] text-white hover:border-empire/60'}`}>
              <span className="flex items-center gap-1.5 text-[15px] font-extrabold">{o.label} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
              <span className="mt-1 text-[12.5px] leading-snug opacity-75">{o.desc}</span>
            </button>
          ))}
        </div>
        {b.options.length > 1 && <p className="mt-2 text-[12px] text-neutral-500">Passe la souris sur un bouton pour voir ce que ça donne.</p>}
        {film && (
          <button type="button" onClick={startFilm} className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-dashed border-empire/50 bg-empire/[0.06] p-3 text-left transition hover:bg-empire/[0.12] disabled:opacity-60">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-empire text-black"><Smartphone className="h-4 w-4" /></span>
            <span className="min-w-0"><span className="block text-[14px] font-bold text-white">Filme-toi maintenant sur ton téléphone</span><span className="block text-[12.5px] text-neutral-400">Un QR code, ton script sous les yeux, et ta vidéo arrive ici.</span></span>
          </button>
        )}
      </div>
      {b.visual && <div className="flex justify-center"><PersonaPhone v={b.visual} p={profile} mode={mode} scale={0.62} /></div>}
    </motion.div>
  )
}

/** Où il en était dans son analyse : en revenant de la fenêtre des offres, il retrouve la recommandation qu'il lisait. */
const analysisState = new Map<string, { scroll: number; tab?: OfferId; pick?: string; open?: boolean }>()
function useKeepScroll(key: string) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = ref.current?.closest('.overflow-y-auto') as HTMLElement | null
    if (!box) return
    const saved = analysisState.get(key)?.scroll
    // Les cartes finissent parfois de se poser après l'ouverture : on retrouve sa place dès que la page est assez haute.
    let tries = 0, frame = 0
    const back = () => { box.scrollTop = saved || 0; if (++tries < 90 && Math.abs(box.scrollTop - (saved || 0)) > 2) frame = requestAnimationFrame(back) }
    const stop = () => cancelAnimationFrame(frame)
    if (saved) { frame = requestAnimationFrame(back); box.addEventListener('wheel', stop, { passive: true }); box.addEventListener('touchstart', stop, { passive: true }) }
    const on = () => analysisState.set(key, { ...analysisState.get(key), scroll: box.scrollTop })
    box.addEventListener('scroll', on, { passive: true })
    return () => { stop(); box.removeEventListener('scroll', on); box.removeEventListener('wheel', stop); box.removeEventListener('touchstart', stop) }
  }, [key])
  return ref
}

/**
 * Son analyse : son compte et ses concurrents lus, puis ses recommandations en 3 onglets, un par offre
 * (faire des vues, avoir des abonnés, avoir des ventes), rangées par priorité pour son compte. Chaque recommandation
 * montre un écran fait avec son compte. Tout est bloqué tant qu'il n'a pas donné son email. Chaque bouton ouvre les offres.
 */
/** L'email crée son compte et l'ouvre dans l'app (16 décembre 2026). false : l'analyse s'ouvre sur le site, comme avant. */
const OPEN_IN_APP = true
/** La fenêtre email au milieu de l'analyse floutée (17 décembre 2026). Retirée le jour même (Kevin : « pourquoi tu as rajouté une carte ? juste tu blurs tout et tu demandes l'email ») : la barre email en haut, comme avant. */
const EMAIL_POPUP = false

export function AnalysisSheet({ profile, tagline, feature, onOffer, onFilm, onClose }: { profile: Profile; tagline?: string; feature?: FeatureView; onOffer: (label: string, action?: ActionKey, offer?: OfferId) => void; onFilm?: (a: FilmAsk) => void; onClose: () => void }) {
  const preview = usePreview()
  const a = useAnalysis(profile, tagline)
  const blocks = useBlocks(profile, tagline)
  const cards = useWowCards(profile, blocks)
  const snapshot = useWowSnapshot(profile, blocks)
  // Lu au moment de l'envoi : le reel à refaire et les concurrents arrivent parfois quelques secondes après l'analyse.
  const snapRef = useRef(snapshot)
  snapRef.current = snapshot
  const keep = useKeepScroll(profile.handle)
  const known = useMemo(() => savedEmail(), [])
  // Venu du quiz : son email est déjà là, il n'a qu'à cliquer.
  const [email, setEmail] = useState(() => known || prefillEmail())
  const [adviceConsent, setAdviceConsent] = useState(false)
  const journey = process.env.NEXT_PUBLIC_SITE_JOURNEY === 'on'
  const memo = analysisState.get(profile.handle)
  // Fermer la fenêtre 49 € revient à l'analyse déjà ouverte, au même endroit, pas à la page floutée.
  const [state, setState] = useState<'idle' | 'busy' | 'going' | 'done'>((known && !OPEN_IN_APP) || memo?.open ? 'done' : 'idle')
  useEffect(() => { if (state === 'done') analysisState.set(profile.handle, { scroll: 0, ...analysisState.get(profile.handle), open: true }) }, [state, profile.handle])
  const [err, setErr] = useState('')
  const [tab, setTabRaw] = useState<OfferId>(() => memo?.tab || contextOffer(profile).offer)
  const [pick, setPickRaw] = useState<string | undefined>(memo?.pick)
  const remember = (t: OfferId, p?: string) => analysisState.set(profile.handle, { ...analysisState.get(profile.handle), scroll: analysisState.get(profile.handle)?.scroll || 0, tab: t, pick: p })
  const setTab = (t: OfferId) => { setTabRaw(t); setPickRaw(undefined); remember(t) }
  const setPick = (k: string) => { setPickRaw(k); remember(tab, k) }
  const detailRef = useRef<HTMLDivElement>(null)
  const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
  const get = () => {
    if (!okEmail) { setErr('Ton email, pour voir toute ton analyse'); return }
    setErr(''); setState('busy')
    saveEmail(email.trim().toLowerCase())
    clearPrefillEmail()
    if (!journey) fetch('/api/maquette/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email.trim(), feature: 'Analyse gratuite', handle: a.handle }) }).catch(() => {})
    if (!OPEN_IN_APP) { setState('done'); return }
    // L'email crée son compte et l'ouvre dans l'app, connecté. Si l'app ne répond pas, l'analyse s'ouvre ici comme avant.
    setState('going')
    const ready = async () => {
      // Le relevé du compte suffit au diagnostic. Ne pas attendre la veille si les formats sont prêts.
      for (let i = 0; i < 8; i++) {
        const s = snapRef.current()
        if (s.formats.length || (s.copy && s.watch.length)) return s
        await new Promise((r) => setTimeout(r, 250))
      }
      return snapRef.current()
    }
    ready()
      .then((analysis) => fetch('/api/maquette/account', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email.trim(), handle: a.handle, analysis, adviceConsent }) }))
      .then((r) => r.json())
      .then((j: { url?: string; exists?: boolean; login?: string }) => {
        // Ce lien n'arrive que pour un compte créé à l'instant : ses 48 heures partent d'ici.
        if (j.url) { markAccountCreated(email.trim().toLowerCase()); window.location.href = j.url; return }
        // La route protégée réutilise la session active ou demande une vraie connexion.
        // Compte que le site n'a pas vu naître : on ne sait pas de quand il date, le site ne promet plus les 7 jours.
        if (j.exists) markAccountOlder(email.trim().toLowerCase())
        if (j.exists) { window.location.assign('https://app.empire-internet.com/'); return }
        setState('done')
      })
      .catch(() => setState('done'))
  }
  const open = state === 'done'
  useEffect(() => { giftStart(profile.handle) }, [profile.handle])
  const real = blocks.filter((b) => b.options.length)
  const list = blocks.filter((b) => b.offer === tab)
  const cur = list.find((b) => b.key === pick) || list[0]
  const off = offerById(tab)
  const rec = contextOffer(profile).offer
  return (
    <Modal onClose={onClose} wide="xl" steady>
      <div ref={keep} className="pointer-events-none absolute inset-x-0 top-0 h-0" />
      <div className="relative">
        {/* Sur téléphone, la fenêtre email dit déjà tout : l'en-tête attend l'email, pour que le bouton tienne dans l'écran. */}
        <div className={`items-center gap-4 ${EMAIL_POPUP && !open ? 'hidden sm:flex' : 'flex'}`}>
          <Avatar src={profile.photo} net={profile.net} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-empire">Analyse de @{a.handle}</p>
            <h2 className="mt-0.5 text-balance text-2xl font-semibold leading-tight tracking-[-0.03em] sm:text-[2rem]">Ton analyse est prête{profile.firstName ? ', '+profile.firstName : ''}.</h2>
            <p className="mt-1 text-[13px] text-neutral-400">{nb(a.postsRead, 'post')} lu{a.postsRead > 1 ? 's' : ''}{a.competitors.length ? ` · ${nb(a.competitors.length, 'concurrent')} trouvé${a.competitors.length > 1 ? 's' : ''}` : ''}{a.what ? ` · ${a.what}` : ''}</p>
          </div>
        </div>

        {preview && !open && <preview.FirstIdea />}
        {/* La liste classée : chaque carte montre ce qu'Empire fait de son vrai contenu. Avant l'email, tout est flouté. */}
        {!EMAIL_POPUP && state === 'going' && (
          <div className="sticky top-0 z-20 -mx-1 mt-5 flex items-center gap-3 rounded-2xl border border-empire/40 bg-[#141611]/95 p-4 backdrop-blur">
            <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-empire border-t-transparent" />
            <p className="text-[14px] font-semibold text-white">Je prépare ton Empire{profile.firstName ? `, ${profile.firstName}` : ''}. <span className="text-neutral-400">Tu arrives dedans avec tout ça.</span></p>
          </div>
        )}
        {open && OPEN_IN_APP && (
          <div className="my-3 rounded-xl bg-white/[.06] p-3 text-sm text-neutral-300" role="status">
            Ton analyse est disponible ici. La connexion à Empire n’a pas abouti.
            <a className="flex min-h-11 items-center gap-2 font-semibold text-empire" href="https://app.empire-internet.com/">Ouvrir Empire <ArrowRight size={16}/></a>
          </div>
        )}
        {!EMAIL_POPUP && !open && state !== 'going' && (
          <form onSubmit={(e) => { e.preventDefault(); get() }} className="sticky top-0 z-20 -mx-1 mt-5 rounded-2xl border border-empire/40 bg-[#141611]/95 p-2 backdrop-blur sm:p-2.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <p className="px-2 text-[14px] font-semibold text-white sm:flex-1">{cards.length > 1 ? `${cards.length} actions trouvées pour ton compte. ` : ''}Entre ton email pour les voir et savoir par quoi commencer.</p>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" placeholder="ton@email.fr" aria-label="Ton email"
                className="min-w-0 rounded-xl border border-white/10 bg-black/50 px-3.5 py-3 text-base text-white placeholder:text-neutral-500 focus:border-empire/60 focus:outline-none sm:w-64" />
              <button type="submit" disabled={state === 'busy'} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-empire px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-empire/90 disabled:opacity-70">Ouvrir mon analyse <ArrowRight className="h-4 w-4" /></button>
            </div>
            {journey && <label className="flex min-h-11 cursor-pointer items-center gap-2.5 px-2 pt-1.5 text-[13px] leading-snug text-neutral-300">
              <input type="checkbox" checked={adviceConsent} onChange={event => setAdviceConsent(event.target.checked)} className="h-5 w-5 shrink-0 accent-[#dafc68]" />
              Je souhaite aussi recevoir les conseils et offres personnalisés d’Empire par email. Facultatif, désinscription à tout moment.
            </label>}
            {known && <a href="https://app.empire-internet.com/forgot-password" className="flex min-h-11 items-center px-2 text-sm text-neutral-200 underline underline-offset-4">Créer ou réinitialiser mon mot de passe</a>}
            {err && <p className="mt-1.5 px-2 text-[13px] text-red-400">{err}</p>}
          </form>
        )}
        <div className="relative">
          <WowList cards={cards} locked={!open} onFilm={onFilm} onGo={(label, action) => onOffer(toYou(label), action)} />
          {/* Kevin (17 décembre 2026) : tout est flouté, et au milieu la fenêtre qui donne envie de laisser son email. */}
          {EMAIL_POPUP && !open && (
            <div className="absolute inset-0 z-20">
              <div className="sticky top-2 mx-auto max-w-md px-1 pt-1 sm:top-[10vh] sm:pt-4">
                <motion.form initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5, ease }}
                  onSubmit={(e) => { e.preventDefault(); if (state !== 'going') get() }}
                  className="relative overflow-hidden rounded-3xl border border-empire/40 bg-[#101210]/95 p-6 text-center shadow-[0_0_0_6px_rgba(218,252,104,0.07),0_30px_90px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-7">
                  <span aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-empire/20 blur-3xl" />
                  <div className="relative mx-auto w-fit"><Avatar src={profile.photo} net={profile.net} /></div>
                  <h3 className="relative mt-4 text-balance text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.03em] text-white sm:text-[2rem]">Voilà comment tu vas <span className="text-empire">partir viral</span>{profile.firstName ? `, ${profile.firstName}` : ''}.</h3>
                  <p className="relative mx-auto mt-3 max-w-xs text-balance text-[15px] leading-relaxed text-neutral-300">Tes idées en vues, tes vues en abonnés, tes abonnés en clients.</p>
                  <div className="relative mt-5 flex flex-wrap justify-center gap-1.5 text-[12.5px] font-semibold">
                    <span className="rounded-full bg-white/[0.07] px-3 py-1 text-neutral-200">{nb(a.postsRead, 'post')} lu{a.postsRead > 1 ? 's' : ''}</span>
                    {a.competitors.length > 0 && <span className="rounded-full bg-white/[0.07] px-3 py-1 text-neutral-200">{nb(a.competitors.length, 'concurrent')} trouvé{a.competitors.length > 1 ? 's' : ''}</span>}
                    <span className="rounded-full bg-empire/15 px-3 py-1 text-empire">{nb(cards.length, 'chose')} à faire</span>
                  </div>
                  {state === 'going' ? (
                    <div className="relative mt-6 flex items-center justify-center gap-3 rounded-2xl border border-empire/30 bg-black/40 px-4 py-3.5">
                      <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-empire border-t-transparent" />
                      <p className="text-left text-[14px] font-semibold text-white">Je prépare ton Empire. <span className="text-neutral-400">Tu arrives dedans avec tout ça.</span></p>
                    </div>
                  ) : (
                    <div className="relative mt-6 flex flex-col gap-2">
                      <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" autoFocus placeholder="ton@email.fr" aria-label="Ton email"
                        className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3.5 text-center text-base text-white placeholder:text-neutral-500 focus:border-empire/60 focus:outline-none" />
                      <button type="submit" disabled={state === 'busy'} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-5 py-3.5 text-[15px] font-bold text-black shadow-[0_0_40px_rgba(218,252,104,0.25)] transition hover:brightness-110 disabled:opacity-70">Voir mon analyse <ArrowRight className="h-4 w-4" /></button>
                      {err && <p className="text-[13px] text-red-400">{err}</p>}
                      <p className="mt-1 text-[12.5px] text-neutral-500">Tu ne paies rien pour voir ton analyse.</p>
                    </div>
                  )}
                </motion.form>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
