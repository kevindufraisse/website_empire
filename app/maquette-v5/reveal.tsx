'use client'

/**
 * L'effet « waouh » de l'accueil (Kevin, 13 décembre 2026) :
 * - LiveReveal : pendant qu'Empire lit son compte, ce qu'il trouve apparaît en direct, ligne par ligne
 *   (son post le plus vu, ce qu'il fait, ses concurrents un par un), puis « ton mois est prêt ».
 * - AnalysisSheet : son analyse gratuite (aperçu, puis le PDF contre son email), et l'offre -50 % qui part sur Stripe.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight, Check } from 'lucide-react'
import { Modal, startSiteCheckout } from './gates'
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

/** Les caractères que la police standard du PDF sait écrire (pas d'emoji). */
const pdfText = (s: string) => s.replace(/[^\x20-\x7E -ÿ’‘“”–—…€œŒ]/g, '').replace(/\s+/g, ' ').trim()

async function downloadAnalysisPdf(a: Analysis) {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const doc = await PDFDocument.create()
  const page = doc.addPage([595, 842])
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const reg = await doc.embedFont(StandardFonts.Helvetica)
  const lime = rgb(0.855, 0.988, 0.408)
  const ink = rgb(0.07, 0.07, 0.08)
  const grey = rgb(0.4, 0.4, 0.42)
  page.drawRectangle({ x: 0, y: 742, width: 595, height: 100, color: ink })
  page.drawText('EMPIRE', { x: 40, y: 800, size: 12, font: bold, color: lime })
  page.drawText(pdfText(`Analyse de @${a.handle}`), { x: 40, y: 768, size: 24, font: bold, color: rgb(1, 1, 1) })
  let y = 708
  const wrap = (txt: string, size: number, font = reg, max = 515) => {
    const words = pdfText(txt).split(' ')
    const lines: string[] = []
    let cur = ''
    for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (font.widthOfTextAtSize(t, size) > max && cur) { lines.push(cur); cur = w } else cur = t }
    if (cur) lines.push(cur)
    return lines
  }
  const para = (txt: string, size = 11, font = reg, color = ink, indent = 0) => { for (const l of wrap(txt, size, font, 515 - indent)) { page.drawText(l, { x: 40 + indent, y, size, font, color }); y -= size + 5 } }
  const title = (t: string) => { y -= 10; page.drawRectangle({ x: 40, y: y - 3, width: 4, height: 16, color: lime }); page.drawText(pdfText(t), { x: 52, y, size: 14, font: bold, color: ink }); y -= 24 }
  title('Ton compte')
  para(`${a.name} · ${a.followers ? `${fmtViews(a.followers)} abonnés · ` : ''}${a.postsRead} posts lus · ${a.median ? `${fmtViews(a.median)} vues en moyenne` : 'vues non publiques'}`)
  if (a.what) para(`Ce que tu fais : ${a.what}`, 11, reg, grey)
  if (a.best) { title('Ton post le plus vu'); para(`« ${a.best.caption} »`, 11, bold); para(`${fmtViews(a.best.views)} vues${a.best.times >= 2 ? `, ${a.best.times} fois ta moyenne` : ''}. C’est le sujet à reprendre en premier.`, 11, reg, grey) }
  if (a.competitors.length) { title('Ceux qui percent dans ta niche'); for (const c of a.competitors) para(`@${c.handle} · ${fmtViews(c.views)} vues${c.caption ? ` · « ${c.caption} »` : ''}`, 10.5, reg, ink, 4) }
  if (a.formats.length) { title('Les formats à tourner cette semaine'); for (const f of a.formats) para(`${f.label} : ${f.title}`, 11, reg, ink, 4) }
  title('Ton plan d’action'); a.actions.forEach((x, i) => para(`${i + 1}. ${x}`, 11, reg, ink, 4))
  y -= 14
  page.drawRectangle({ x: 40, y: y - 52, width: 515, height: 64, color: lime })
  page.drawText(pdfText('Offre exclusive : -50 % les 2 premiers mois sur chaque formule'), { x: 54, y: y - 12, size: 12, font: bold, color: ink })
  page.drawText(pdfText('Empire fait tout ça pour toi chaque semaine : empire-internet.com'), { x: 54, y: y - 32, size: 11, font: reg, color: ink })
  const bytes = await doc.save()
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `analyse-empire-${a.handle}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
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
 * Son analyse, gratuite : un aperçu tout de suite, le PDF complet contre son email.
 * Puis l'offre exclusive (-50 % les 2 premiers mois), qui part directement sur Stripe.
 */
export function AnalysisSheet({ profile, tagline, onClose }: { profile: Profile; tagline?: string; onClose: () => void }) {
  const a = useAnalysis(profile, tagline)
  const [paying, setPaying] = useState<string | null>(null)
  const [payErr, setPayErr] = useState('')
  const pay = async (plan: string) => { setPaying(plan); setPayErr(''); const e = await startSiteCheckout(plan); if (e) { setPayErr(e); setPaying(null) } }
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [err, setErr] = useState('')
  const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
  const get = async () => {
    if (!okEmail) { setErr('Ton email, pour t’envoyer l’analyse'); return }
    setErr(''); setState('busy')
    fetch('/api/maquette/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email.trim(), feature: 'Analyse gratuite', handle: a.handle }) }).catch(() => {})
    try { await downloadAnalysisPdf(a) } catch { /* l'aperçu reste lisible */ }
    setState('done')
  }
  return (
    <Modal onClose={onClose} wide>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(218,252,104,0.16),transparent_70%)]" />
      <div className="relative">
        <div className="flex items-center gap-3">
          {profile.photo && <motion.img initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} src={profile.photo} alt="" className="h-11 w-11 rounded-full border-2 border-empire object-cover" />}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-empire">Analyse de @{a.handle}</p>
            <h2 className="mt-0.5 text-2xl font-semibold leading-tight tracking-[-0.03em] sm:text-[1.9rem]">Ton analyse est prête.</h2>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Tile i={0} label="Ton post le plus vu">{a.best ? <><span className="text-xl font-semibold text-empire"><CountUp to={a.best.views} /></span><span className="text-neutral-400"> vues</span>{a.best.times >= 2 && <span className="block text-[12.5px] text-neutral-400">×{a.best.times} ta moyenne</span>}</> : <span className="text-neutral-400">Vues non publiques</span>}</Tile>
          <Tile i={1} label="Tes vues en moyenne">{a.median ? <span className="text-xl font-semibold"><CountUp to={a.median} /></span> : <span className="text-neutral-400">—</span>}<span className="block text-[12.5px] text-neutral-400">sur {a.postsRead} posts lus</span></Tile>
          <Tile i={2} label="Ta niche"><span className="line-clamp-2">{a.what || 'À préciser'}</span></Tile>
          <Tile i={3} label="Concurrents qui percent">
            <span className="text-xl font-semibold">{a.competitors.length || '—'}</span>
            {a.competitors[0] && <span className="block truncate text-[12.5px] text-neutral-400">jusqu’à {fmtViews(Math.max(...a.competitors.map((c) => c.views)))} vues</span>}
          </Tile>
          <div className="relative col-span-2 overflow-hidden rounded-2xl border border-white/10 bg-[#141416] p-3.5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.13em] text-neutral-500">Ton plan d’action</p>
            <ol className={`mt-1.5 space-y-1 text-[13px] text-neutral-200 transition ${state === 'done' ? '' : 'select-none blur-[4px]'}`}>
              {a.actions.map((x, i) => <li key={i}>{i + 1}. {x}</li>)}
            </ol>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {state !== 'done' ? (
            <motion.div key="get" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 rounded-2xl border border-empire/30 bg-empire/[0.05] p-3.5">
              <p className="text-[15px] font-semibold">Inscris-toi, ton analyse complète est offerte</p>
              <p className="mt-0.5 text-[13px] text-neutral-400">Le PDF avec tes concurrents, les formats à tourner et ton plan d’action.</p>
              <form onSubmit={(e) => { e.preventDefault(); get() }} className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" placeholder="ton@email.fr" aria-label="Ton email"
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base text-white placeholder:text-neutral-500 focus:border-empire/60 focus:outline-none" />
                <button type="submit" disabled={state === 'busy'} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-empire px-5 py-3 font-bold text-black transition hover:brightness-110 disabled:opacity-70">
                  {state === 'busy' ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" /> : <ArrowRight className="h-4 w-4" />}M’inscrire
                </button>
              </form>
              {err && <p className="mt-1.5 text-[13px] text-red-400">{err}</p>}
            </motion.div>
          ) : (
            <motion.div key="offer" ref={(el) => { if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 250) }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-2xl border border-empire/40 bg-[#121410] p-4">
              <p className="flex items-center gap-2 text-[13px] text-empire"><Check className="h-4 w-4" />Tu es inscrit, ton analyse est téléchargée.</p>
              <p className="mt-2 text-lg font-semibold leading-snug">Empire applique ce plan pour toi, chaque semaine.</p>
              <p className="mt-1 inline-flex rounded-full bg-empire px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-black">-50 % les 2 premiers mois</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {([['starter', 'Starter', 199], ['growth', 'Growth', 499], ['scale', 'Scale', 799]] as const).map(([id, n, p]) => (
                  <button key={id} type="button" onClick={() => pay(id)} disabled={!!paying} className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition hover:border-empire/70 sm:flex-col sm:items-start ${id === 'growth' ? 'border-empire/60 bg-empire/[0.08]' : 'border-white/10 bg-white/[0.02]'}`}>
                    <span className="flex items-center gap-2 text-sm font-semibold">{paying === id && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-empire border-t-transparent" />}{n}</span>
                    <span className="text-right sm:text-left"><span className="text-lg font-semibold tabular-nums">{(p / 2).toFixed(p % 2 ? 2 : 0).replace('.', ',')} €</span><span className="ml-1 text-xs text-neutral-500 line-through">{p} €</span></span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-center text-[12px] text-neutral-500">Par mois les 2 premiers mois, puis prix normal. Sans engagement, paiement sécurisé par Stripe.</p>
              {payErr && <p className="mt-1 text-center text-[13px] text-red-400">{payErr}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  )
}
