'use client'

/**
 * Les outils plein écran de la maquette v5 : on clique le bouton d'une scène, on FAIT la chose sur de vraies données
 * (son compte, celui d'un concurrent, un lien de reel, une recherche), on voit un vrai résultat partiel,
 * et la partie qui a de la valeur est verrouillée. Voir = gratuit, le résultat = payer.
 * Rien n'est inventé : vues et abonnés viennent des comptes lus, les estimations sont dites « estimation »,
 * les compteurs de résultat partent de 0. Une photo ou une vidéo choisie reste sur l'appareil (URL locale).
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { AnimatePresence, animate, motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'framer-motion'
import { ArrowRight, Calendar, Camera, Check, Film, Link as LinkIcon, Loader2, Lock, Plus, RotateCcw, Search, Square, Trash2, Upload, X } from 'lucide-react'
import { PLANS5, euro, type Ask, type Plan5Id } from './gates'
import { NetIcon, type Net } from '../maquette-v2/ui'
import {
  type Profile, type ProfileNet, type ProfilePost, type Reel,
  RULE_LADDER, captionedPosts, fetchProfile, fetchReel, fetchViral, fmtViews, realJob, shortCaption, slugOf, thresholdFor, useProfile,
} from './profile'
import { FORMAT_LIFTS, MEASURED, TITLE_EFFECTS, analyzeCaption, captionFeatures, estimateViews, fmtLift, median, roundNice, type Estimate, type FormatKey, type Reason } from './insight'

const display = 'font-semibold tracking-[-0.045em] leading-[1.04]'
const btnGreen = 'inline-flex items-center justify-center gap-2 rounded-xl bg-empire px-4 py-3 font-semibold text-black hover:brightness-110 disabled:opacity-50'
const btnGhost = 'inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 font-semibold text-white hover:bg-white/5 disabled:opacity-50'
const field = 'w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-white placeholder:text-neutral-600 focus:border-empire/60 focus:outline-none'
const card = 'rounded-2xl border border-white/10 bg-white/[0.03]'

/* ------------------------------------------------------------------ */
/* Contrat                                                              */
/* ------------------------------------------------------------------ */

export type ToolProps = {
  onPay: (ask: Ask) => void
  onClose: () => void
  requestAccount: (net: ProfileNet, handle: string) => void
}

/** Ce que chaque outil reçoit : le profil du visiteur, et `pay` qui ouvre la formule avec le nom de la fonctionnalité. */
type ToolCtx = {
  profile: Profile | null
  pay: () => void
  requestAccount: ToolProps['requestAccount']
}

type ToolDef = { label: string; Comp: ComponentType<ToolCtx> }

/* ------------------------------------------------------------------ */
/* Aides                                                                */
/* ------------------------------------------------------------------ */

/** Un lien collé, ou un @ : ce qui passe comme identifiant de compte. */
function handleOf(raw: string) {
  const t = raw.trim().replace(/[?#].*$/, '').replace(/\/+$/, '')
  return (t.split('/').pop() || t).replace(/^@/, '').slice(0, 40)
}
function netOfLink(raw: string): ProfileNet | null {
  if (/linkedin\.|\/in\//i.test(raw)) return 'linkedin'
  if (/tiktok\./i.test(raw)) return 'tiktok'
  if (/youtu\.?be/i.test(raw)) return 'youtube'
  if (/instagram\.|instagr\.am/i.test(raw)) return 'instagram'
  return null
}
const looksLikeUrl = (s: string) => /^https?:\/\//i.test(s.trim()) || /(instagram|tiktok|youtube|youtu)\.(com|be)\//i.test(s)

/** Les emojis (et leurs liants : variantes, teintes, drapeaux), retirés d'un texte qu'on cite. */
const EMOJI_RX = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}\u{20E3}]/gu
const stripEmoji = (s: string) => s.replace(EMOJI_RX, '')

/** Coupé au dernier mot entier avant `max`, avec « … ». Jamais au milieu d'un mot sauf mot unique trop long. */
function cutWord(s: string, max: number) {
  const t = s.trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1)
  const sp = cut.lastIndexOf(' ')
  return `${(sp > max * 0.4 ? cut.slice(0, sp) : cut).replace(/[\s,.;:!?–-]+$/, '')}…`
}

/**
 * La première phrase d'une légende, sans hashtags ni emojis, coupée au mot. Vide si rien de lisible.
 * `keepMentions` garde les @ : on ne retire pas un nom au milieu d'une phrase.
 */
function firstSentence(c: string | undefined | null, max = 140, keepMentions = false): string {
  if (!c) return ''
  // Une suite d'emojis entre deux phrases sert de point : « La surprise du dimanche soir 🥺❤️ Mon interview… » donne deux phrases.
  let t = stripEmoji(c.replace(/[\p{Extended_Pictographic}\u{FE0F}\u200D]+\s+(?=\p{Lu})/gu, '\n')).replace(/#[\p{L}\p{N}_]+/gu, '')
  if (!keepMentions) t = t.replace(/@[\w.]+/g, '')
  const lines = t.split(/\n+/).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => /\p{L}/u.test(l))
  const first = (lines[0] || '').split(/(?<=[.!?])\s+/)[0] || ''
  return cutWord(first.replace(/^[\s,.;:!?–-]+/, ''), max)
}
/** Une légende nettoyée (espaces), coupée au mot à la longueur d'un réseau. Les @ restent, les retours à la ligne aussi. */
function cutTo(c: string, max: number) {
  const t = c.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1)
  const sp = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('\n'))
  return `${(sp > max * 0.5 ? cut.slice(0, sp) : cut).replace(/[\s,.;:!?-]+$/, '')}…`
}
/** La route profil rend au plus 140 caractères de légende, coupés n'importe où : on recule au dernier mot entier, avec « … ». */
const PROFILE_CAPTION_CAP = 140
function postCaption(c: string | undefined | null): string {
  const t = (c || '').trim()
  if (t.length < PROFILE_CAPTION_CAP) return t
  const sp = t.lastIndexOf(' ')
  return `${(sp > PROFILE_CAPTION_CAP * 0.5 ? t.slice(0, sp) : t).replace(/[\s,.;:!?–-]+$/, '')}…`
}
/** Le bloc de hashtags en fin de légende (et les lignes qui n'en portent que), retiré. Un # au milieu d'une phrase reste. */
function stripTrailingTags(c: string) {
  return c
    .split('\n')
    .filter((l) => !/^\s*(#[\p{L}\p{N}_]+\s*)+$/u.test(l))
    .join('\n')
    .replace(/(\s+#[\p{L}\p{N}_]+)+\s*$/u, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
/** Minuscule en tête, sauf pour un sigle (« CEO », « IA »). */
const lcFirst = (s: string) => (s && !(s.length > 1 && s[1] === s[1].toUpperCase() && /\p{Lu}/u.test(s[1])) ? s[0].toLowerCase() + s.slice(1) : s)
/** Une idée tapée ou tirée d'une légende, prête à ouvrir un titre : propre, majuscule en tête, ~50 caractères. */
function ideaLabel(raw: string, max = 50) {
  const t = stripEmoji(raw).replace(/#[\p{L}\p{N}_]+/gu, '').replace(/@[\w.]+/g, '').replace(/\s+/g, ' ').trim()
    .replace(/^[\s,.;:!?«»"“”–-]+|[\s,.;:!?«»"“”–-]+$/g, '').replace(/…$/, '')
  const c = cutWord(t, max)
  return c ? c[0].toUpperCase() + c.slice(1) : ''
}
const cleanAuthor = (a?: string) => (a || '').replace(/^@/, '')
/** La recherche de reels refuse plus de 60 caractères : on garde les premiers mots entiers, sans emoji ni hashtag. */
function searchQuery(s: string) {
  const t = stripEmoji(s).replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s+/g, ' ').trim()
  if (t.length <= 60) return t
  const cut = t.slice(0, 60)
  const sp = cut.lastIndexOf(' ')
  return (sp > 20 ? cut.slice(0, sp) : cut).replace(/[\s,.;:!?–-]+$/, '')
}

/** Le chargement, partout pareil : une roue et ce qu'on fait. */
function Loading({ children }: { children: ReactNode }) {
  return <p className="flex items-center gap-2 text-sm text-neutral-400" role="status"><Loader2 className="h-4 w-4 shrink-0 animate-spin text-empire" /> {children}</p>
}

function fmtSize(b: number) {
  if (b >= 1e9) return `${(b / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Go`
  return `${Math.max(1, Math.round(b / 1e6)).toLocaleString('fr-FR')} Mo`
}
function fmtDuration(s: number) {
  const m = Math.floor(s / 60)
  const r = Math.round(s % 60)
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min ${String(r).padStart(2, '0')}`
}
/** Les prochains lundis, à partir de la semaine prochaine. */
function nextMondays(n: number): Date[] {
  const d = new Date()
  d.setHours(9, 0, 0, 0)
  const add = ((8 - d.getDay()) % 7) || 7
  d.setDate(d.getDate() + add)
  return Array.from({ length: n }, (_, i) => new Date(d.getTime() + i * 7 * 86400000))
}
const fmtDay = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })

/** Un signal de fetch par outil : le précédent est annulé, tout est annulé à la fermeture. */
function useSignal() {
  const ref = useRef<AbortController | null>(null)
  useEffect(() => () => ref.current?.abort(), [])
  return useCallback(() => {
    ref.current?.abort()
    ref.current = new AbortController()
    return ref.current.signal
  }, [])
}

/** Un fichier choisi par le visiteur : une URL locale, jamais envoyée, libérée quand on change ou qu'on ferme. */
type LocalFile = { url: string; name: string; size: number; example?: boolean }
function useLocalFile() {
  const [file, setFile] = useState<LocalFile | null>(null)
  useEffect(() => () => { if (file && !file.example) URL.revokeObjectURL(file.url) }, [file])
  const pick = useCallback((f: File | null | undefined) => {
    setFile(f ? { url: URL.createObjectURL(f), name: f.name, size: f.size } : null)
  }, [])
  /** Un fichier d'exemple servi par le site : pas d'URL locale à libérer. */
  const setExample = useCallback((ex: Omit<LocalFile, 'example'>) => setFile({ ...ex, example: true }), [])
  return [file, pick, setExample] as const
}

/* ------------------------------------------------------------------ */
/* Briques communes                                                     */
/* ------------------------------------------------------------------ */

function Thumb({ src, className = '', alt = '' }: { src?: string | null; className?: string; alt?: string }) {
  const [bad, setBad] = useState(false)
  useEffect(() => setBad(false), [src])
  if (!src || bad) return <div className={`bg-white/[0.06] ${className}`} />
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} className={`object-cover ${className}`} />
}

function Avatar({ src, name, size = 'h-9 w-9' }: { src?: string | null; name: string; size?: string }) {
  const [bad, setBad] = useState(false)
  if (src && !bad) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" onError={() => setBad(true)} className={`${size} shrink-0 rounded-full object-cover`} />
  }
  return <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold uppercase`}>{(name || '?').slice(0, 1)}</span>
}

function SectionTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div>
      <h3 className="text-base font-semibold sm:text-lg">{children}</h3>
      {sub && <p className="mt-0.5 text-sm text-neutral-400">{sub}</p>}
    </div>
  )
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-xs text-neutral-500">{children}</p>
}

/** Les boutons verrouillés s'inscrivent ici : la barre du bas ne s'affiche que quand aucun n'est à l'écran. */
const InlineCtaCtx = createContext<((el: HTMLElement) => () => void) | null>(null)

/** Hauteur de la barre du bas (marge comprise) : le corps garde cette place pour que la barre ne cache rien. */
const BAR_SPACE = 'pb-28'

function ToolFrame({ label, title, promise, beta, children, cta }: {
  label: string
  title: string
  promise: string
  beta?: boolean
  children: ReactNode
  cta?: { text: string; onClick: () => void } | null
}) {
  const [inlineShown, setInlineShown] = useState(false)
  const seen = useRef(new Set<Element>())
  const io = useRef<IntersectionObserver | null>(null)
  useEffect(() => () => io.current?.disconnect(), [])
  const register = useCallback((el: HTMLElement) => {
    if (typeof IntersectionObserver === 'undefined') return () => {}
    if (!io.current) {
      // Un bouton caché derrière la barre du bas ne compte pas comme visible.
      io.current = new IntersectionObserver((entries) => {
        for (const e of entries) { if (e.isIntersecting) seen.current.add(e.target); else seen.current.delete(e.target) }
        setInlineShown(seen.current.size > 0)
      }, { rootMargin: '0px 0px -96px 0px' })
    }
    io.current.observe(el)
    return () => {
      io.current?.unobserve(el)
      seen.current.delete(el)
      setInlineShown(seen.current.size > 0)
    }
  }, [])
  const showBar = !!cta && !inlineShown
  return (
    <InlineCtaCtx.Provider value={register}>
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 pt-14 sm:px-6 sm:pt-16">
        <header className="pr-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-empire">{label}{beta ? ' · bêta' : ''}</p>
          <h2 className={`${display} mt-2 text-3xl sm:text-4xl`}>{title}</h2>
          <p className="mt-3 max-w-xl text-sm text-neutral-400 sm:text-base">{promise}</p>
        </header>
        <div className={`mt-7 flex-1 space-y-6 ${cta ? BAR_SPACE : 'pb-8'}`}>{children}</div>
        <AnimatePresence>
          {showBar && cta && (
            <motion.div key="bar" data-sticky-cta initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.18 }}
              className="pointer-events-none fixed inset-x-0 bottom-0 z-[5] bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c] to-transparent pb-4 pt-8">
              <div className="pointer-events-auto mx-auto w-full max-w-3xl px-4 sm:px-6">
                <button type="button" onClick={cta.onClick} className={`${btnGreen} w-full py-3.5`}>{cta.text} <ArrowRight className="h-4 w-4" /></button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </InlineCtaCtx.Provider>
  )
}

/** Le résultat qui a de la valeur : flouté, avec une ligne de ce qu'on obtient et le bouton qui ouvre la formule. */
function Locked({ children, line, cta, onPay, compact = false, className = '' }: {
  children: ReactNode
  line: string
  cta: string
  onPay: () => void
  compact?: boolean
  className?: string
}) {
  const register = useContext(InlineCtaCtx)
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const el = btn.current
    if (!el || !register) return
    return register(el)
  }, [register])
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/10 ${className}`}>
      <div aria-hidden className="pointer-events-none select-none blur-[6px]">{children}</div>
      <div className={`absolute inset-0 flex bg-black/50 ${compact ? 'items-center justify-between gap-3 px-3' : 'flex-col items-center justify-center gap-3 p-4 text-center'}`}>
        <div className={`flex items-center gap-2 ${compact ? 'min-w-0' : 'flex-col'}`}>
          <span className={`flex shrink-0 items-center justify-center rounded-full bg-white/10 ${compact ? 'h-7 w-7' : 'h-9 w-9'}`}><Lock className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} /></span>
          <p className={`text-neutral-200 ${compact ? 'truncate text-xs' : 'max-w-xs text-sm'}`}>{line}</p>
        </div>
        <button ref={btn} type="button" data-inline-cta onClick={onPay} className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-empire font-semibold text-black hover:brightness-110 ${compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'}`}>
          {cta} <ArrowRight className={compact ? 'h-3 w-3' : 'h-4 w-4'} />
        </button>
      </div>
    </div>
  )
}

/** Des lignes grises qui tiennent la place d'un texte qu'on ne montre pas. */
function Placeholder({ lines }: { lines: string[] }) {
  return (
    <div className="space-y-2 p-4">
      {lines.map((l, i) => (
        <div key={i} className="rounded-lg bg-white/[0.05] px-3 py-2.5 text-sm text-neutral-300">{l}</div>
      ))}
    </div>
  )
}

const ACC_NETS: { n: ProfileNet; label: string; hint: string }[] = [
  { n: 'instagram', label: 'Instagram', hint: '@toncompte' },
  { n: 'linkedin', label: 'LinkedIn', hint: 'linkedin.com/in/toi' },
  { n: 'tiktok', label: 'TikTok', hint: '@toncompte' },
  { n: 'youtube', label: 'YouTube', hint: '@tachaine' },
]

function NetPicker({ value, onChange }: { value: ProfileNet; onChange: (n: ProfileNet) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {ACC_NETS.map((x) => (
        <button key={x.n} type="button" onClick={() => onChange(x.n)} aria-pressed={value === x.n}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${value === x.n ? 'border-empire/60 bg-empire/10 text-white' : 'border-white/10 text-neutral-400 hover:text-white'}`}>
          <NetIcon n={x.n} /> {x.label}
        </button>
      ))}
    </div>
  )
}

/** Quand l'outil a besoin du compte du visiteur : réseau + @, puis on attend que la page l'ait lu. */
function NeedAccount({ requestAccount, why }: { requestAccount: ToolProps['requestAccount']; why: string }) {
  const [net, setNet] = useState<ProfileNet>('instagram')
  const [h, setH] = useState('')
  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!busy) return
    const t = setTimeout(() => setSlow(true), 15000)
    return () => clearTimeout(t)
  }, [busy])
  const submit = () => {
    const handle = handleOf(h)
    if (!handle) return
    const fromLink = netOfLink(h)
    if (fromLink) setNet(fromLink)
    setBusy(true); setSlow(false)
    requestAccount(fromLink || net, handle)
  }
  return (
    <div className={`${card} p-5`}>
      <SectionTitle sub={why}>Ton compte</SectionTitle>
      {busy && !slow ? (
        <div className="mt-4"><Loading>On lit @{handleOf(h)}…</Loading></div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); submit() }} className="mt-4 space-y-3">
          <NetPicker value={net} onChange={setNet} />
          <div className="flex flex-col gap-2 sm:flex-row">
            <input value={h} onChange={(e) => setH(e.target.value)} placeholder={ACC_NETS.find((x) => x.n === net)?.hint} autoCapitalize="none" autoCorrect="off" className={field} />
            <button type="submit" disabled={!handleOf(h)} className={`${btnGreen} shrink-0`}>Lire mon compte <ArrowRight className="h-4 w-4" /></button>
          </div>
          {slow && <p className="text-sm text-amber-200/90">On n’arrive pas à lire ce compte. Vérifie qu’il est public, ou essaie un autre réseau.</p>}
          <Note>On lit seulement ce qui est public. Rien n’est publié.</Note>
        </form>
      )}
    </div>
  )
}

function ReelCard({ reel, actions }: { reel: Reel; actions?: ReactNode }) {
  const cap = shortCaption(reel.caption, 160)
  const author = cleanAuthor(reel.author)
  return (
    <div className={`${card} flex gap-3 p-3`}>
      <a href={reel.url} target="_blank" rel="noopener noreferrer" className="shrink-0"><Thumb src={reel.thumb} className="aspect-[9/16] w-24 rounded-xl sm:w-28" /></a>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <NetIcon n={reel.net} />
          {author && <><Avatar src={reel.authorPhoto} name={author} size="h-6 w-6" /><span className="truncate text-sm font-semibold">@{author}</span></>}
        </div>
        <p className="mt-2 text-2xl font-semibold tabular-nums">{fmtViews(reel.views)} <span className="text-sm font-normal text-neutral-400">vues</span></p>
        {(reel.likes || reel.durationS) ? (
          <p className="text-xs text-neutral-500">
            {reel.likes ? `${fmtViews(reel.likes)} j’aime` : ''}{reel.likes && reel.durationS ? ' · ' : ''}{reel.durationS ? `${Math.round(reel.durationS)} s` : ''}
          </p>
        ) : null}
        {cap && <p className="mt-2 line-clamp-3 text-sm text-neutral-300">{cap}</p>}
        {actions && <div className="mt-3">{actions}</div>}
      </div>
    </div>
  )
}

/** Un lien de reel, ou un sujet (si permis) : rend le reel choisi. */
function ReelFinder({ onReel, onList, allowTopic, placeholder, maxDurationS, tooLong }: {
  onReel: (r: Reel) => void
  onList?: (rs: Reel[], q: string) => void
  allowTopic: boolean
  placeholder: string
  /** Au-delà, le reel est refusé avec `tooLong`. */
  maxDurationS?: number
  tooLong?: string
}) {
  const [q, setQ] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'bad' | 'long' | 'empty' | 'list'>('idle')
  const [busyKind, setBusyKind] = useState<'reel' | 'topic'>('reel')
  const [list, setList] = useState<Reel[]>([])
  const signal = useSignal()
  const run = async () => {
    const v = q.trim()
    if (!v) return
    const s = signal()
    setState('busy')
    if (looksLikeUrl(v) || !allowTopic) {
      setBusyKind('reel')
      const r = await fetchReel(v, s)
      if (s.aborted) return
      if (!r) setState('bad')
      else if (maxDurationS && r.durationS && r.durationS > maxDurationS) setState('long')
      else { setState('idle'); onReel(r) }
    } else {
      setBusyKind('topic')
      const rs = await fetchViral(searchQuery(v), s)
      if (s.aborted) return
      setList(rs.slice(0, 6)); setState(rs.length ? 'list' : 'empty')
      onList?.(rs, v)
    }
  }
  return (
    <div className="space-y-3">
      <form onSubmit={(e) => { e.preventDefault(); run() }} className="flex flex-col gap-2 sm:flex-row">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoCapitalize="none" className={field} />
        <button type="submit" disabled={!q.trim() || state === 'busy'} className={`${btnGreen} shrink-0`}>
          {state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} {looksLikeUrl(q) || !allowTopic ? 'Lire le reel' : 'Chercher'}
        </button>
      </form>
      {state === 'busy' && <Loading>{busyKind === 'reel' ? 'On lit le reel… ça peut prendre jusqu’à 40 s.' : 'On cherche ce qui perce sur ce sujet…'}</Loading>}
      {state === 'bad' && <p className="text-sm text-amber-200/90">On n’arrive pas à lire ce lien pour l’instant, essaie un autre.</p>}
      {state === 'long' && <p className="text-sm text-amber-200/90">{tooLong || 'Ce reel est trop long, prends-en un plus court.'}</p>}
      {state === 'empty' && <p className="text-sm text-neutral-400">Rien trouvé sur ce sujet ce mois-ci. Essaie un mot plus large, ou colle un lien.</p>}
      {state === 'list' && (
        <div className="space-y-2">
          <p className="text-sm text-neutral-400">Ce qui perce sur « {q.trim()} » ce mois-ci. Choisis-en un :</p>
          {list.map((r) => (
            <ReelCard key={r.url} reel={r} actions={<button type="button" onClick={() => { setState('idle'); onReel(r) }} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/5">Prendre celui-ci</button>} />
          ))}
        </div>
      )}
    </div>
  )
}

/** Choisir un de ses posts dans une grille de vignettes. */
function PostGrid({ posts, selected, onPick, max = 9 }: { posts: ProfilePost[]; selected?: string; onPick: (p: ProfilePost) => void; max?: number }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {posts.slice(0, max).map((p) => {
        const on = p.id === selected
        return (
          <button key={p.id} type="button" onClick={() => onPick(p)} aria-pressed={on} className={`relative overflow-hidden rounded-xl border-2 transition ${on ? 'border-empire' : 'border-transparent hover:border-white/20'}`}>
            <Thumb src={p.thumb} className="aspect-[4/5] w-full" />
            <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">{fmtViews(p.views)} vues</span>
            {on && <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-empire"><Check className="h-3 w-3 text-black" strokeWidth={3} /></span>}
          </button>
        )
      })}
    </div>
  )
}

function NoPosts() {
  return <p className={`${card} p-4 text-sm text-neutral-400`}>On n’a pas trouvé de posts publics sur ce compte. Essaie avec un autre réseau.</p>
}

/** Le post le plus vu qui a une légende, sinon le plus vu tout court. */
function topPost(p: Profile | null): ProfilePost | null {
  if (!p || !p.posts.length) return null
  return captionedPosts(p.posts)[0] || p.posts[0]
}

/** Sous le bouton verrouillé : ce que le problème coûte sans Empire, et la formule qui le règle. */
function PayNudge({ cost, plan = 'growth' }: { cost: ReactNode; plan?: Plan5Id }) {
  const p = PLANS5.find((x) => x.id === plan) || PLANS5[1]
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <p className="text-sm text-neutral-300">{cost}</p>
      <p className="shrink-0 text-xs text-neutral-500">Inclus dans <span className="font-semibold text-white">{p.name}</span> · {euro(p.price)}/mois</p>
    </div>
  )
}

const toneDot: Record<Reason['tone'], string> = { up: 'bg-empire', down: 'bg-amber-400', flat: 'bg-neutral-500' }

function ReasonList({ reasons, max }: { reasons: Reason[]; max?: number }) {
  return (
    <ul className="space-y-1.5">
      {reasons.slice(0, max ?? reasons.length).map((r, i) => (
        <li key={i} className="flex gap-2 text-sm text-neutral-300"><span className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${toneDot[r.tone]}`} />{r.text}</li>
      ))}
    </ul>
  )
}

/** Ce que le visiteur peut attendre : sa médiane × le format × l'accroche, toujours dit « estimation ». */
function EstimateBox({ est, formatKey, lead = 'Si tu le postes', profile, requestAccount }: {
  est: Estimate | null
  formatKey: FormatKey
  lead?: string
  profile: Profile | null
  requestAccount: ToolProps['requestAccount']
}) {
  const [ask, setAsk] = useState(false)
  if (!est) {
    if (profile) return <p className="text-sm text-neutral-400">Pas assez de posts publics avec des vues sur @{profile.handle} pour estimer tes vues.</p>
    return ask ? <NeedAccount requestAccount={requestAccount} why="On estime tes vues à partir de tes vrais posts." /> : (
      <button type="button" onClick={() => setAsk(true)} className="text-sm font-semibold text-neutral-200 underline-offset-4 hover:underline">Voir combien de vues tu peux en attendre →</button>
    )
  }
  const f = FORMAT_LIFTS[formatKey]
  const parts = est.parts.map((x) => `${TITLE_EFFECTS[x.key].label.toLowerCase()} ${fmtLift(x.lift)}`).join(', ')
  return (
    <div>
      <p className="text-sm text-neutral-400">{lead} :</p>
      <p className={`${display} mt-1 text-3xl tabular-nums`}>entre {fmtViews(est.low)} et {fmtViews(est.high)} <span className="text-base font-normal tracking-normal text-neutral-400">vues</span></p>
      <p className="mt-1.5 text-xs text-neutral-500">
        Estimation : ta médiane ({fmtViews(Math.round(est.median))} vues) × {f.label.toLowerCase()} {fmtLift(f.lift)}
        {parts ? ` × l’accroche ${fmtLift(est.featureLift)} (${parts})` : ''}, {MEASURED}.
      </p>
    </div>
  )
}

/** Le reel en haut, le visiteur en bas, l'accroche à la jonction : la réaction telle qu'elle sort d'Empire. */
function ReactionPhone({ reel, face, hook }: { reel: Reel; face: ReactNode; hook: string }) {
  const reduced = useReducedMotion()
  return (
    <div className="relative mx-auto aspect-[9/16] w-60 overflow-hidden rounded-[2rem] border-[5px] border-neutral-800 bg-black shadow-[0_30px_80px_rgba(0,0,0,0.6)] sm:w-64">
      <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden">
        <motion.div className="h-full w-full" animate={reduced ? undefined : { scale: [1.04, 1.18] }} transition={{ duration: 9, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}>
          <Thumb src={reel.thumb} className="h-full w-full" />
        </motion.div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-neutral-900">{face}</div>
      {hook && (
        <motion.p key={hook} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="absolute inset-x-3 top-1/2 z-10 -translate-y-1/2 rounded-2xl bg-white px-3 py-2 text-center text-[13px] font-bold leading-snug text-black shadow-lg">
          {hook}
        </motion.p>
      )}
      <span className="absolute right-2.5 top-2.5 z-10 rounded-md bg-black/50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white/80">Empire</span>
      <div className="absolute inset-x-0 bottom-0 z-10 h-1 bg-white/20">
        <motion.i className="block h-full bg-white" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 15, repeat: Infinity, ease: 'linear' }} />
      </div>
    </div>
  )
}

const REC_MAX = 15

/** Réagir à un reel : la caméra du visiteur (locale, jamais envoyée) ou sa photo, montées sous le reel avec l'accroche. */
function ReactStudio({ reel, profile, pay }: { reel: Reel; profile: Profile | null; pay: () => void }) {
  const reduced = useReducedMotion()
  const [mode, setMode] = useState<'choose' | 'cam' | 'photo'>('choose')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [camErr, setCamErr] = useState('')
  const [rec, setRec] = useState<string | null>(null)
  const [recording, setRecording] = useState(false)
  const [left, setLeft] = useState(REC_MAX)
  const [hook, setHook] = useState(() => cutTo(firstSentence(reel.caption, 120) || 'Je réagis à ce reel', 60).replace(/…$/, ''))
  const [file, pick] = useLocalFile()
  const photo = file?.url || profile?.photo || null
  const liveRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recRef = useRef<MediaRecorder | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setStream(null)
  }, [])
  useEffect(() => () => {
    if (recRef.current && recRef.current.state === 'recording') recRef.current.stop()
    streamRef.current?.getTracks().forEach((t) => t.stop())
  }, [])
  useEffect(() => () => { if (rec) URL.revokeObjectURL(rec) }, [rec])
  useEffect(() => {
    const v = liveRef.current
    if (v && stream) { v.srcObject = stream; v.play().catch(() => {}) }
  }, [stream, mode])
  useEffect(() => {
    if (!recording) return
    const t = setInterval(() => setLeft((x) => x - 1), 1000)
    return () => clearInterval(t)
  }, [recording])
  useEffect(() => {
    if (recording && left <= 0 && recRef.current?.state === 'recording') recRef.current.stop()
  }, [recording, left])

  const openCam = async () => {
    setCamErr('')
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCamErr('Ce navigateur ne donne pas accès à la caméra. On prend ta photo à la place.'); setMode('photo'); return
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      streamRef.current = s; setStream(s); setMode('cam')
    } catch {
      setCamErr('La caméra n’est pas accessible. On prend ta photo à la place.'); setMode('photo')
    }
  }
  const start = () => {
    if (!stream || typeof MediaRecorder === 'undefined') return
    const chunks: Blob[] = []
    const mr = new MediaRecorder(stream)
    recRef.current = mr
    mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    mr.onstop = () => {
      setRecording(false)
      if (chunks.length) setRec(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'video/webm' })))
      stopStream()
    }
    mr.start(); setLeft(REC_MAX); setRecording(true)
  }
  const stop = () => { if (recRef.current?.state === 'recording') recRef.current.stop() }
  const redo = () => { setRec(null); openCam() }
  const usePhoto = () => { stopStream(); setRec(null); setMode('photo') }

  const face = rec ? (
    <video src={rec} autoPlay muted loop playsInline className="h-full w-full -scale-x-100 object-cover" />
  ) : mode === 'cam' && stream ? (
    <video ref={liveRef} muted playsInline autoPlay className="h-full w-full -scale-x-100 object-cover" />
  ) : photo ? (
    <motion.div className="h-full w-full" animate={reduced ? undefined : { scale: [1.05, 1.2], x: [0, -8] }} transition={{ duration: 8, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo} alt="" className="h-full w-full object-cover" />
    </motion.div>
  ) : (
    <div className="flex h-full w-full items-center justify-center"><span className="flex h-20 w-20 items-center justify-center rounded-full bg-white/10 text-2xl font-semibold">{(profile?.firstName || 'Toi').slice(0, 1)}</span></div>
  )

  return (
    <div className="space-y-5">
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <div className="grid items-start gap-6 sm:grid-cols-[auto_1fr]">
        <div className="relative">
          <ReactionPhone reel={reel} face={face} hook={hook} />
          {recording && <span className="absolute left-1/2 top-[54%] z-20 -translate-x-1/2 rounded-full bg-red-500 px-2.5 py-1 text-xs font-semibold tabular-nums text-white">● {left} s</span>}
        </div>
        <div className="space-y-4">
          {mode === 'choose' && (
            <div className="space-y-2">
              <SectionTitle sub="Ta caméra reste sur ton appareil. Rien n’est envoyé.">Toi, en bas du reel</SectionTitle>
              <div className="flex flex-col gap-2">
                <button type="button" onClick={openCam} className={btnGreen}><Camera className="h-4 w-4" /> Me filmer 15 s</button>
                <button type="button" onClick={usePhoto} className={btnGhost}>Sans caméra, avec ma photo</button>
              </div>
            </div>
          )}
          {mode === 'cam' && !rec && (
            <div className="space-y-2">
              <SectionTitle sub={recording ? 'Dis ce que tu en penses. Ça s’arrête tout seul à 15 s.' : 'Regarde l’objectif, réagis en une phrase.'}>Ta réaction</SectionTitle>
              {recording
                ? <button type="button" onClick={stop} className={btnGhost}><Square className="h-4 w-4" /> Arrêter</button>
                : <button type="button" onClick={start} disabled={!stream} className={btnGreen}><Camera className="h-4 w-4" /> Enregistrer</button>}
              <button type="button" onClick={usePhoto} className="block text-xs font-semibold text-neutral-400 hover:text-white">Plutôt avec ma photo</button>
            </div>
          )}
          {rec && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={redo} className={btnGhost}><RotateCcw className="h-4 w-4" /> Refaire</button>
              <button type="button" onClick={usePhoto} className="text-xs font-semibold text-neutral-400 hover:text-white">Plutôt avec ma photo</button>
            </div>
          )}
          {mode === 'photo' && !rec && (
            <div className="space-y-2">
              {camErr && <p className="text-sm text-amber-200/90">{camErr}</p>}
              <SectionTitle sub={photo ? (file ? 'Ta photo, sur ton appareil.' : 'Ta photo de profil.') : 'Choisis une photo de toi.'}>Toi, en photo</SectionTitle>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => inputRef.current?.click()} className={btnGhost}><Upload className="h-4 w-4" /> {photo ? 'Changer de photo' : 'Choisir une photo'}</button>
                <button type="button" onClick={openCam} className="text-xs font-semibold text-neutral-400 hover:text-white">Me filmer plutôt</button>
              </div>
            </div>
          )}
          <label className="block space-y-1.5">
            <span className="text-xs text-neutral-400">Ton accroche, à la jonction</span>
            <input value={hook} onChange={(e) => setHook(e.target.value.slice(0, 60))} maxLength={60} className={field} />
          </label>
          <Note>Le reel en haut, toi en bas, ton accroche au milieu : c’est le montage qu’Empire sort, sous-titré.</Note>
        </div>
      </div>
      <Locked line="Ta réaction montée en vidéo, sous-titrée, prête à publier." cta="Télécharger et publier" onPay={pay} compact>
        <div className="p-3 text-sm text-neutral-300">reaction-empire.mp4 · 1080 × 1920</div>
      </Locked>
      <PayNudge cost="Monter une réaction à la main : découper, caler, sous-titrer, ~1 h par vidéo (estimation)." />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 1. Viral Reel Remake                                                 */
/* ------------------------------------------------------------------ */

type CopyMode = 'remake' | 'react' | 'post'

function CopyTool({ profile, pay, requestAccount }: ToolCtx) {
  const [reel, setReel] = useState<Reel | null>(null)
  const [mode, setMode] = useState<CopyMode>('remake')
  const [list, setList] = useState<Reel[]>([])
  const [more, setMore] = useState<Reel[] | null>(null)
  const signal = useSignal()
  const hook = reel ? firstSentence(reel.caption) : ''
  const reasons = useMemo(() => (reel ? analyzeCaption(reel.caption, reel.views) : []), [reel])
  const est = useMemo(() => (reel ? estimateViews(profile?.posts, 'filme', captionFeatures(reel.caption)) : null), [reel, profile])
  // Une autre vidéo à commenter : la suite de la même recherche, sinon une recherche sur son sujet.
  const others = (list.length ? list : more || []).filter((r) => r.url !== reel?.url).slice(0, 3)
  useEffect(() => {
    if (!reel || list.length > 1 || more) return
    const topic = (realJob(profile) || firstSentence(reel.caption, 40).replace(/…$/, '')).trim()
    if (!topic) { setMore([]); return }
    const s = signal()
    setMore(null)
    fetchViral(searchQuery(topic), s).then((rs) => { if (!s.aborted) setMore(rs) })
  }, [reel?.url]) // eslint-disable-line react-hooks/exhaustive-deps
  const pickOther = (r: Reel, m: CopyMode) => { setReel(r); setMode(m); if (typeof window !== 'undefined') document.querySelector('[role="dialog"]')?.scrollTo({ top: 0, behavior: 'smooth' }) }
  const cta = !reel ? null : mode === 'react' ? { text: 'Télécharger et publier', onClick: pay } : mode === 'post' ? { text: 'Écrire mon post', onClick: pay } : { text: 'Voir mon script et filmer', onClick: pay }
  return (
    <ToolFrame label="Viral Reel Remake" title="Refais un reel qui a déjà percé." promise="Colle le lien d’un reel, ou tape un sujet. Refais-le avec tes mots, ou réagis dessus face caméra." cta={cta}>
      {!reel ? (
        <ReelFinder allowTopic onReel={(r) => { setReel(r); setMode('remake') }} onList={(rs) => setList(rs)} placeholder="Lien Instagram, TikTok, YouTube… ou un sujet" />
      ) : (
        <>
          <ReelCard reel={reel} actions={<button type="button" onClick={() => { setReel(null); setList([]); setMore(null) }} className="text-xs font-semibold text-neutral-400 hover:text-white">Changer de reel</button>} />
          <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1" role="tablist">
            {([['remake', 'Le refaire'], ['react', 'Réagir à ce reel'], ['post', 'En faire un post']] as const).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
                className={`rounded-xl px-2 py-2.5 text-xs font-semibold transition sm:text-sm ${mode === k ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'}`}>{l}</button>
            ))}
          </div>
          <div className={`${card} grid gap-5 p-5 sm:grid-cols-2`}>
            <div className="space-y-2">
              <SectionTitle>Pourquoi il a percé</SectionTitle>
              <ReasonList reasons={reasons} />
            </div>
            <EstimateBox est={est} formatKey="filme" lead="Si tu le refais" profile={profile} requestAccount={requestAccount} />
          </div>
          {mode === 'remake' && (
            <>
              <div className={`${card} p-5`}>
                <SectionTitle>L’accroche relevée</SectionTitle>
                {hook ? <p className="mt-3 text-lg font-semibold">« {hook} »</p> : <p className="mt-3 text-sm text-neutral-400">Ce reel n’a pas de légende lisible : l’accroche se relève à l’écoute, dans Empire.</p>}
              </div>
              <div className="space-y-2">
                <SectionTitle sub={profile ? `Écrit pour @${profile.handle}, avec le même rythme.` : 'Avec le même rythme, plan par plan.'}>Ton script, plan par plan</SectionTitle>
                <Locked line="Tes 5 plans, avec tes mots, calés sur le montage de ce reel." cta="Voir mon script et filmer" onPay={pay}>
                  <Placeholder lines={['Plan 1 · 0 à 3 s : l’accroche, avec tes mots', 'Plan 2 · le problème que tout le monde connaît', 'Plan 3 · ce que personne ne dit', 'Plan 4 · la preuve, avec ton exemple', 'Plan 5 · la phrase de fin et ton mot-clé']} />
                </Locked>
              </div>
              <PayNudge cost="Dérusher ce reel et caler ton script sur son montage : 2 à 3 h à la main (estimation)." />
            </>
          )}
          {mode === 'react' && <ReactStudio key={reel.url} reel={reel} profile={profile} pay={pay} />}
          {mode === 'post' && (
            <>
              <div className="overflow-hidden rounded-2xl bg-white p-5 text-neutral-900">
                <div className="flex items-center gap-2 text-sm text-neutral-500">{profile ? <><Avatar src={profile.photo} name={profile.name} size="h-8 w-8" /> <span className="font-semibold text-neutral-900">{profile.name}</span></> : 'Ton post LinkedIn'}</div>
                <p className="mt-3 text-lg font-bold leading-snug">{hook || `Ce reel a fait ${fmtViews(reel.views)} vues. Voilà ce que j’en retiens.`}</p>
              </div>
              <Locked line="Ton post écrit à partir de ce reel, avec ton avis et tes mots." cta="Écrire mon post" onPay={pay}>
                <Placeholder lines={['Ce que dit le reel, en deux lignes', 'Ce que toi tu en penses', 'Ton exemple à toi', 'La question qui fait commenter']} />
              </Locked>
              <PayNudge cost="Écrire un post à partir d’un reel : ~45 min à la main (estimation)." />
            </>
          )}
          <div className="space-y-2 pt-2">
            <SectionTitle sub="Sur ton sujet, ce mois-ci. Tu commentes ou tu transformes.">Une autre vidéo à commenter</SectionTitle>
            {others.length ? others.map((r) => (
              <ReelCard key={r.url} reel={r} actions={
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => pickOther(r, 'react')} className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black hover:bg-neutral-200">Réagir</button>
                  <button type="button" onClick={() => pickOther(r, 'post')} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/5">Transformer en post</button>
                </div>
              } />
            )) : more === null && list.length <= 1
              ? <Loading>On cherche d’autres vidéos sur ton sujet…</Loading>
              : <p className="text-sm text-neutral-400">Rien d’autre sur ce sujet ce mois-ci.</p>}
          </div>
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 2. AI Video Clone                                                    */
/* ------------------------------------------------------------------ */

function Bubble({ from, children }: { from: 'empire' | 'me'; children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex ${from === 'me' ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${from === 'me' ? 'rounded-br-md bg-white/10' : 'rounded-bl-md border border-white/10 bg-[#141416]'}`}>{children}</div>
    </motion.div>
  )
}

function CloneTool({ profile, pay }: ToolCtx) {
  const [reel, setReel] = useState<Reel | null>(null)
  const [file, pick] = useLocalFile()
  const [useProfilePhoto, setUseProfilePhoto] = useState(false)
  const photo = file?.url || (useProfilePhoto ? profile?.photo ?? null : null)
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <ToolFrame label="AI Video Clone" title="Ton visage dans le reel. Sans caméra." promise="Tu partages un reel, tu donnes une photo de toi. Empire le refait avec ton visage et ta voix." cta={reel && photo ? { text: 'Lancer mon clone', onClick: pay } : null}>
      <div className="space-y-3">
        <Bubble from="empire">Partage-moi le reel que tu veux refaire avec ton visage.</Bubble>
        {!reel ? (
          <ReelFinder allowTopic={false} onReel={setReel} placeholder="Colle le lien du reel" maxDurationS={180} tooLong="Le clone marche jusqu’à 3 minutes, prends un reel plus court." />
        ) : (
          <>
            <Bubble from="me"><span className="block w-64 max-w-full"><ReelCard reel={reel} /></span></Bubble>
            <Bubble from="empire">Maintenant une photo de toi, de face.</Bubble>
            {!photo ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
                <button type="button" onClick={() => inputRef.current?.click()} className={btnGhost}><Upload className="h-4 w-4" /> Choisir une photo</button>
                {profile?.photo && <button type="button" onClick={() => setUseProfilePhoto(true)} className={btnGhost}><Avatar src={profile.photo} name={profile.name} size="h-6 w-6" /> Utiliser ma photo de profil</button>}
              </div>
            ) : (
              <>
                <Bubble from="me">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo} alt="" className="h-28 w-28 rounded-xl object-cover" />
                </Bubble>
                <Bubble from="empire">Voilà ce que ça donnera : ton visage et ta voix sur ce reel, sans allumer la caméra.</Bubble>
                <Locked line="Ton reel cloné, avec ton visage et ta voix." cta="Lancer mon clone" onPay={pay} className="mx-auto max-w-xs">
                  <div className="relative">
                    <Thumb src={reel.thumb} className="aspect-[9/16] w-full" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo} alt="" className="absolute left-1/2 top-1/3 h-28 w-28 -translate-x-1/2 rounded-full border-4 border-white object-cover" />
                  </div>
                </Locked>
                <div className="flex justify-center"><button type="button" onClick={() => { pick(null); setUseProfilePhoto(false) }} className="text-xs font-semibold text-neutral-400 hover:text-white">Changer de photo</button></div>
                <PayNudge cost="Tourner ce reel toi-même : caméra, lumière, prises, 1 à 2 h (estimation). Ici, zéro tournage." />
              </>
            )}
            <Note>Ta photo reste sur ton appareil.</Note>
          </>
        )}
      </div>
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 3. Format Engine                                                     */
/* ------------------------------------------------------------------ */

type GlobeItem = { id: string; thumb: string; views: number; caption?: string; author?: string; mine?: boolean }

const ease = [0.22, 1, 0.36, 1] as const
const rad = (d: number) => (d * Math.PI) / 180
const LATS = [-34, -12, 10, 30]

/** Une vignette sur le globe : sa position suit l'angle de rotation, plus petite et plus pâle quand elle passe derrière. */
function GlobeNode({ item, i, n, angle, R, picked, onClick }: {
  item: GlobeItem; i: number; n: number; angle: MotionValue<number>; R: number; picked: boolean
  onClick: (el: HTMLElement) => void
}) {
  const lat = rad(LATS[i % LATS.length])
  const base = (i * 360) / n + (i % LATS.length) * 23
  const depth = useTransform(angle, (a) => Math.cos(lat) * Math.cos(rad(base + a)))
  const x = useTransform(angle, (a) => R * Math.cos(lat) * Math.sin(rad(base + a)))
  const rotateY = useTransform(angle, (a) => Math.sin(rad(base + a)) * 38)
  const scale = useTransform(depth, (z) => 0.5 + 0.5 * ((z + 1) / 2))
  const opacity = useTransform(depth, (z) => 0.18 + 0.82 * ((z + 1) / 2))
  const zIndex = useTransform(depth, (z) => Math.round((z + 1) * 50))
  const y = R * 0.62 * Math.sin(lat)
  return (
    <motion.button
      type="button" data-globe data-id={item.id} data-picked={picked ? '1' : undefined} data-mine={item.mine ? '1' : undefined}
      onClick={(e) => onClick(e.currentTarget)}
      aria-label={`Choisir ce reel, ${fmtViews(item.views)} vues`}
      style={{ x, y, scale, opacity, zIndex, rotateY }}
      className={`absolute left-1/2 top-1/2 -ml-9 -mt-16 w-[72px] overflow-hidden rounded-xl border-2 shadow-[0_10px_30px_rgba(0,0,0,0.5)] sm:-ml-10 sm:-mt-[72px] sm:w-20 ${picked ? 'border-empire' : 'border-white/10 hover:border-white/50'}`}
    >
      <Thumb src={item.thumb} className="aspect-[9/16] w-full" />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1 pb-1 pt-3 text-[9px] font-semibold tabular-nums text-white">{fmtViews(item.views)}</span>
      {picked && <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-empire"><Check className="h-2.5 w-2.5 text-black" strokeWidth={3} /></span>}
    </motion.button>
  )
}

/** Le curseur de démonstration : une flèche qui va chercher un reel et clique. */
function FakeCursor({ x, y, press }: { x: MotionValue<number>; y: MotionValue<number>; press: boolean }) {
  return (
    <motion.div className="pointer-events-none absolute left-0 top-0 z-[200]" style={{ x, y }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.svg width="26" height="26" viewBox="0 0 24 24" animate={{ scale: press ? 0.82 : 1 }} transition={{ duration: 0.12 }} className="-ml-1 -mt-1 drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]">
        <path d="M4 2 L4 19 L8.6 14.6 L11.6 21.4 L14.6 20.1 L11.6 13.4 L18 13.4 Z" fill="white" stroke="black" strokeWidth="1.4" strokeLinejoin="round" />
      </motion.svg>
      {press && <motion.span className="absolute -left-4 -top-4 h-8 w-8 rounded-full border-2 border-empire" initial={{ scale: 0.4, opacity: 1 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.5 }} />}
    </motion.div>
  )
}

/** Le globe de reels : il tourne doucement, on clique pour choisir. Au premier affichage, un curseur montre le geste. */
function ReelGlobe({ items, picked, onPick, demo }: { items: GlobeItem[]; picked: string[]; onPick: (it: GlobeItem, el: HTMLElement) => void; demo: boolean }) {
  const reduced = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(640)
  const angle = useMotionValue(0)
  const paused = useRef(false)
  const hover = useRef(false)
  const cx = useMotionValue(0)
  const cy = useMotionValue(0)
  const [cursor, setCursor] = useState<'off' | 'move' | 'press'>('off')
  const demoDone = useRef(false)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])
  useEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useAnimationFrame((_, delta) => {
    if (reduced || paused.current || hover.current) return
    angle.set(angle.get() + Math.min(delta, 50) * 0.0065)
  })
  const R = Math.max(110, Math.min(w * 0.4, 250))

  const onPickRef = useRef(onPick)
  onPickRef.current = onPick
  useEffect(() => {
    if (!demo || reduced || demoDone.current || items.length < 4) return
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const t = setTimeout(async () => {
      const el = box.current
      if (!el || !alive.current || demoDone.current) return
      demoDone.current = true
      paused.current = true
      await wait(250)
      // Le reel le plus en avant, de préférence un reel qui perce plutôt qu'un des siens.
      let best: HTMLElement | null = null
      let bz = -1
      for (const n of Array.from(el.querySelectorAll<HTMLElement>('[data-globe]'))) {
        const z = Number(n.style.zIndex || 0) + (n.dataset.mine ? 0 : 40)
        if (z > bz && !n.dataset.picked) { bz = z; best = n }
      }
      if (!best || !alive.current) { paused.current = false; return }
      const br = el.getBoundingClientRect()
      const r = best.getBoundingClientRect()
      cx.set(br.width * 0.86); cy.set(br.height * 0.92); setCursor('move')
      // Le délai de secours : un onglet en arrière-plan ne fait plus tourner les animations, le geste doit quand même aboutir.
      await Promise.race([
        Promise.all([
          animate(cx, r.left - br.left + r.width / 2, { duration: 1.1, ease }),
          animate(cy, r.top - br.top + r.height / 2, { duration: 1.1, ease }),
        ]),
        wait(1400),
      ])
      if (!alive.current) return
      setCursor('press')
      await wait(220)
      const it = items.find((x) => x.id === best!.dataset.id)
      if (it && alive.current) onPickRef.current(it, best)
      await wait(700)
      if (!alive.current) return
      setCursor('off'); paused.current = false
    }, 1500)
    return () => clearTimeout(t)
  }, [demo, reduced, items, cx, cy])

  return (
    <div ref={box} onPointerEnter={() => { hover.current = true }} onPointerLeave={() => { hover.current = false }}
      className="relative h-[330px] overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.06),transparent_65%)] sm:h-[380px]"
      style={{ perspective: 900 }}>
      {items.length ? items.map((it, i) => (
        <GlobeNode key={it.id} item={it} i={i} n={items.length} angle={angle} R={R} picked={picked.includes(it.id)} onClick={(el) => onPick(it, el)} />
      )) : (
        <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-neutral-400"><Loader2 className="h-4 w-4 animate-spin" /> On va chercher les reels qui percent…</div>
      )}
      <AnimatePresence>{cursor !== 'off' && <FakeCursor key="cur" x={cx} y={cy} press={cursor === 'press'} />}</AnimatePresence>
    </div>
  )
}

/** La vidéo d'exemple d'un format : chargée seulement quand elle est à l'écran. */
function FormatVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const inView = useInView(ref, { margin: '120px' })
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (inView) v.play().catch(() => {})
    else v.pause()
  }, [inView])
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="none" className="aspect-[9/16] w-full rounded-xl bg-black object-cover" />
}

/** Le titre de chaque format part de l'idée telle quelle (un mot comme « immobilier », ou une légende entière), puis une virgule. */
const FORMAT_CARDS: { key: FormatKey; name: string; video: string; poster: string; how: string; title: (idea: string) => string; script: (idea: string) => string[] }[] = [
  {
    key: 'filme', name: 'Réaction', video: '/maquette-v5/reac-lego.mp4', poster: '/maquette-v5/reac-lego.jpg', how: 'Le reel qui perce en haut, toi en bas.',
    title: (i) => `${i}, je réagis à ce qui perce`,
    script: (i) => [`L’accroche, à la jonction : « ${i} »`, 'Le reel qui perce en haut, ton avis en bas, en une phrase', 'Ton exemple à toi, celui que personne d’autre n’a', 'La phrase de fin et ton mot à commenter'],
  },
  {
    key: 'classement', name: 'Classement', video: '/maquette-v5/tier-face.mp4', poster: '/maquette-v5/tier-face.jpg', how: 'Tu classes, tu expliques, ça se commente.',
    title: (i) => `${i}, mon top 5`,
    script: (i) => [`Le titre à l’écran : « ${i}, mon top 5 »`, 'Les 5 éléments à classer, avec leur image', 'Ce que tu dis sur chacun, en une phrase', 'Le numéro 1, gardé pour la fin'],
  },
  {
    key: 'questions', name: 'Questions', video: '/maquette-v5/faq-face.mp4', poster: '/maquette-v5/faq-face.jpg', how: 'Une question à l’écran, ta réponse face caméra.',
    title: (i) => `${i}, les 3 questions qu’on me pose`,
    script: (i) => [`Question 1 sur « ${i} », et ta réponse`, 'Question 2, celle qu’on n’ose pas poser', 'Question 3, celle qui fait commenter', 'Ta réponse courte à chacune, face caméra'],
  },
]

type Flight = { id: string; thumb: string; from: DOMRect; to: DOMRect }

function FormatsTool({ profile, pay, requestAccount }: ToolCtx) {
  const [q, setQ] = useState('')
  const [idea, setIdea] = useState('')
  const [viral, setViral] = useState<Reel[] | null>(null)
  const [picks, setPicks] = useState<GlobeItem[]>([])
  const [flights, setFlights] = useState<Flight[]>([])
  const [fmt, setFmt] = useState(0)
  const [full, setFull] = useState(false)
  const slots = useRef<(HTMLDivElement | null)[]>([])
  const signal = useSignal()
  const top = profile ? captionedPosts(profile.posts)[0] : undefined
  const seed = (realJob(profile) || 'entrepreneur').trim()
  const ideaL = ideaLabel(idea)

  const load = useCallback(async (topic: string) => {
    const s = signal()
    setViral(null)
    const rs = await fetchViral(searchQuery(topic), s)
    if (!s.aborted) setViral(rs)
  }, [signal])
  useEffect(() => { load(seed) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (v: string) => {
    const t = v.trim()
    if (!t) return
    setIdea(t); setFmt(0); load(t)
  }

  // Le globe : les reels qui percent sur le sujet, puis les siens.
  const items = useMemo<GlobeItem[]>(() => {
    const out: GlobeItem[] = []
    for (const r of viral || []) out.push({ id: r.url, thumb: r.thumb, views: r.views, caption: r.caption, author: cleanAuthor(r.author) })
    for (const p of profile?.posts || []) if (p.thumb) out.push({ id: `me:${p.id}`, thumb: p.thumb, views: p.views, caption: p.caption, author: profile?.handle, mine: true })
    const seen = new Set<string>()
    return out.filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true))).slice(0, 18)
  }, [viral, profile])

  const pickedIds = [...picks.map((p) => p.id), ...flights.map((f) => f.id)]
  const pick = (it: GlobeItem, el: HTMLElement) => {
    if (pickedIds.includes(it.id)) { setPicks((p) => p.filter((x) => x.id !== it.id)); return }
    const k = picks.length + flights.length
    if (k >= 3) { setFull(true); return }
    const slot = slots.current[k]
    if (!slot) { setPicks((p) => [...p, it]); return }
    setFull(false)
    setFlights((f) => [...f, { id: it.id, thumb: it.thumb, from: el.getBoundingClientRect(), to: slot.getBoundingClientRect() }])
    setTimeout(() => {
      setFlights((f) => f.filter((x) => x.id !== it.id))
      setPicks((p) => (p.some((x) => x.id === it.id) ? p : [...p, it]))
    }, 720)
  }

  const card0 = FORMAT_CARDS[fmt]
  const feats = useMemo(() => captionFeatures(idea), [idea])
  const ests = useMemo(() => FORMAT_CARDS.map((f) => estimateViews(profile?.posts, f.key, feats)), [profile, feats])
  // Pourquoi les reels choisis ont percé (sinon les deux plus vus du sujet).
  const basis: GlobeItem[] = picks.length ? picks : items.filter((x) => !x.mine).slice(0, 2)
  const ownMed = profile ? median(profile.posts.map((p) => p.views)) : 0

  return (
    <ToolFrame label="Format Engine" title="Une idée, trois reels." promise="Attrape les reels qui t’inspirent, tape ton idée. Empire en tire trois formats qui se regardent, et te dit combien de vues tu peux en attendre." cta={idea ? { text: 'Filmer mes 3 formats', onClick: pay } : null}>
      <ReelGlobe items={items} picked={pickedIds} onPick={pick} demo />
      <div className="flex items-center gap-3">
        <p className="shrink-0 text-xs font-semibold text-neutral-400">Ta sélection</p>
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => {
            const p = picks[i]
            return (
              <div key={i} ref={(el) => { slots.current[i] = el }} className={`relative aspect-[9/16] w-12 overflow-hidden rounded-lg sm:w-14 ${p ? 'border-2 border-empire' : 'border border-dashed border-white/20'}`}>
                {p && (
                  <button type="button" aria-label="Retirer ce reel" onClick={() => setPicks((x) => x.filter((y) => y.id !== p.id))} className="absolute inset-0">
                    <Thumb src={p.thumb} className="h-full w-full" />
                  </button>
                )}
              </div>
            )
          })}
        </div>
        <p className="text-xs text-neutral-500">{full ? 'Trois au plus : retire-en un pour en prendre un autre.' : picks.length ? `${picks.length} sur 3` : 'Clique les reels qui t’inspirent.'}</p>
      </div>
      {flights.map((f) => (
        <motion.img key={f.id} src={f.thumb} alt="" aria-hidden
          className="pointer-events-none fixed z-[120] rounded-lg object-cover shadow-2xl"
          initial={{ left: f.from.left, top: f.from.top, width: f.from.width, height: f.from.height, opacity: 1 }}
          animate={{ left: f.to.left, top: f.to.top, width: f.to.width, height: f.to.height }}
          transition={{ duration: 0.7, ease }} />
      ))}

      <form onSubmit={(e) => { e.preventDefault(); go(q) }} className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ton idée, en une phrase" className={field} />
          <button type="submit" disabled={!q.trim()} className={`${btnGreen} shrink-0`}>Trouver mes formats <ArrowRight className="h-4 w-4" /></button>
        </div>
        {top && firstSentence(top.caption) && <button type="button" onClick={() => { const t = firstSentence(top.caption, 120).replace(/[.…]+$/, ''); setQ(t); go(t) }} className="text-sm font-semibold text-neutral-300 underline-offset-4 hover:underline">Partir de mon post le plus vu ({fmtViews(top.views)} vues)</button>}
      </form>

      {idea && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {FORMAT_CARDS.map((f, i) => {
              const on = i === fmt
              const e = ests[i]
              return (
                <motion.button key={f.key} type="button" onClick={() => setFmt(i)} aria-pressed={on}
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease, delay: i * 0.08 }}
                  className={`${card} flex flex-col p-3 text-left transition ${on ? 'border-empire/70 bg-empire/[0.06]' : 'hover:border-white/25'}`}>
                  <FormatVideo src={f.video} poster={f.poster} />
                  <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">{f.name === FORMAT_LIFTS[f.key].label ? f.name : `${f.name} · ${FORMAT_LIFTS[f.key].label.toLowerCase()}`} {fmtLift(FORMAT_LIFTS[f.key].lift)}</p>
                  <p className="mt-1 font-semibold leading-snug">{f.title(ideaL)}</p>
                  <p className="mt-1 text-xs text-neutral-400">{f.how}</p>
                  <p className="mt-2 text-xs tabular-nums text-neutral-300">{e ? <>Estimation : <span className="font-semibold text-white">{fmtViews(e.low)} à {fmtViews(e.high)} vues</span></> : 'Ton estimation : ajoute ton compte'}</p>
                </motion.button>
              )
            })}
          </div>

          <div className={`${card} grid gap-5 p-5 sm:grid-cols-2`}>
            <div className="space-y-3">
              <SectionTitle sub={picks.length ? 'Les reels que tu as choisis.' : `Les plus vus sur « ${ideaL} ».`}>Pourquoi ils ont percé</SectionTitle>
              {basis.length ? basis.map((b) => (
                <div key={b.id} className="flex gap-3">
                  <Thumb src={b.thumb} className="aspect-[9/16] w-10 shrink-0 rounded-md" />
                  <div className="min-w-0">
                    <p className="text-xs text-neutral-500">{b.author ? `@${b.author} · ` : ''}{fmtViews(b.views)} vues</p>
                    <ReasonList reasons={analyzeCaption(b.caption, b.views, b.mine ? ownMed : null)} max={2} />
                  </div>
                </div>
              )) : <p className="text-sm text-neutral-400">Choisis un reel sur le globe pour le décortiquer.</p>}
            </div>
            <EstimateBox est={ests[fmt]} formatKey={card0.key} lead={`Si tu postes « ${card0.name} »`} profile={profile} requestAccount={requestAccount} />
          </div>

          <Locked line={`Le script du format ${card0.name}, plan par plan, calé sur les reels qui ont percé.`} cta="Filmer mes 3 formats" onPay={pay}>
            <Placeholder lines={[...card0.script(ideaL), 'Les 2 autres formats, prêts à filmer']} />
          </Locked>
          <PayNudge cost="Écrire et caler un script par format : ~1 h chacun à la main, 3 h pour les trois (estimation)." />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 4. Long-Form Studio                                                  */
/* ------------------------------------------------------------------ */

function LongTool({ pay }: ToolCtx) {
  const [file, pick, setExample] = useLocalFile()
  const [dur, setDur] = useState<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => setDur(null), [file])
  /** La vidéo d'exemple du site, pour voir le résultat sans fichier sur l'appareil. Sa taille est lue sur le serveur. */
  const tryExample = async () => {
    const url = '/maquette-v5/long-face.mp4'
    let size = 0
    try {
      const r = await fetch(url, { method: 'HEAD' })
      size = Number(r.headers.get('content-length')) || 0
    } catch { /* taille inconnue : on l'affiche quand même */ }
    setExample({ url, name: 'exemple-face-camera.mp4', size })
  }
  const reels = dur && dur > 0 ? Math.max(3, Math.floor(dur / 120)) : 3
  return (
    <ToolFrame label="Long-Form Studio" title="Tu filmes une fois. Ta monteuse fait le reste." promise="Choisis ta vidéo longue : interview, face caméra, cours. On te dit ce qu’une vraie monteuse en tire." cta={file ? { text: 'Envoyer à ma monteuse', onClick: pay } : null}>
      <input ref={inputRef} type="file" accept="video/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {!file ? (
        <div className="space-y-3">
          <button type="button" onClick={() => inputRef.current?.click()} className={`${card} flex w-full flex-col items-center gap-3 border-dashed p-10 text-center hover:bg-white/[0.05]`}>
            <Film className="h-8 w-8 text-neutral-400" />
            <span className="font-semibold">Choisir ma vidéo</span>
            <span className="text-sm text-neutral-500">Ta vidéo reste sur ton appareil.</span>
          </button>
          <div className="flex justify-center">
            <button type="button" data-long-example onClick={tryExample} className="text-sm font-semibold text-neutral-300 underline-offset-4 hover:underline">Pas de vidéo sous la main ? Essayer avec un exemple</button>
          </div>
        </div>
      ) : (
        <>
          <video key={file.url} src={file.url} preload="metadata" className="hidden" onLoadedMetadata={(e) => setDur(e.currentTarget.duration || -1)} onError={() => setDur(-1)} />
          <div className={`${card} flex items-center gap-3 p-4`}>
            <Film className="h-6 w-6 shrink-0 text-neutral-400" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{file.name}</p>
              <p className="text-sm text-neutral-400">{file.example ? 'Exemple · ' : ''}{file.size ? fmtSize(file.size) : 'vidéo'}{dur === null ? ' · lecture…' : dur > 0 ? ` · ${fmtDuration(dur)}` : ' · durée illisible'}</p>
            </div>
            <button type="button" onClick={() => pick(null)} className="text-xs font-semibold text-neutral-400 hover:text-white">Changer</button>
          </div>
          <div className={`${card} p-5`}>
            <SectionTitle sub="Estimation, d’après la durée.">Ta monteuse en tire, à peu près :</SectionTitle>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[{ n: reels, l: 'reels' }, { n: 3, l: 'posts LinkedIn' }, { n: 1, l: 'newsletter' }].map((x) => (
                <div key={x.l} className="rounded-xl bg-white/[0.04] p-3"><p className={`${display} text-3xl tabular-nums`}>{x.n}</p><p className="mt-1 text-xs text-neutral-400">{x.l}</p></div>
              ))}
            </div>
          </div>
          <Locked line="Les contenus montés, écrits et relus, dans ton calendrier." cta="Envoyer à ma monteuse" onPay={pay}>
            <Placeholder lines={['Reel 1 · le moment le plus fort, sous-titré', 'Reel 2 · la phrase qui fait réagir', 'Post LinkedIn · ton idée principale, en texte', 'Newsletter · le fond de la vidéo']} />
          </Locked>
          <PayNudge cost={<>Une monteuse freelance facture souvent 30 à 80 € par reel : pour tes {reels} reels, {euro(reels * 30)} à {euro(reels * 80)} (estimation).</>} />
          <Note>{file.example ? 'Une vidéo d’exemple. Avec la tienne, ta monteuse part de tes vrais moments.' : 'Ta vidéo reste sur ton appareil.'}</Note>
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 5. Competitor Intelligence                                           */
/* ------------------------------------------------------------------ */

type Competitor = { key: string; net: ProfileNet; handle: string; status: 'busy' | 'ok' | 'bad'; profile?: Profile }

/**
 * Ses 4 posts les plus vus, chacun avec la première raison lue dans sa légende (une raison déjà dite plus haut n'est pas répétée),
 * puis un seul bloc verrouillé par compte : le reste des raisons, le format, ta version.
 */
function CompetitorPosts({ profile, pay }: { profile: Profile; pay: () => void }) {
  const med = median(profile.posts.map((x) => x.views))
  const shown = new Set<string>()
  let more = 0
  const rows = profile.posts.slice(0, 4).map((p) => {
    const why = analyzeCaption(p.caption, p.views, med)
    const first = why.find((r) => !shown.has(r.text))
    if (first) shown.add(first.text)
    more += Math.max(0, why.length - (first ? 1 : 0))
    return { p, first }
  })
  return (
    <div className="mt-4 space-y-3">
      {rows.map(({ p, first }) => (
        <div key={p.id} className="space-y-1.5">
          <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex gap-3">
            <Thumb src={p.thumb} className="aspect-[4/5] w-16 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="font-semibold tabular-nums">{fmtViews(p.views)} <span className="text-xs font-normal text-neutral-400">vues</span></p>
              <p className="line-clamp-2 text-xs text-neutral-400">{shortCaption(p.caption, 90) || 'Sans légende'}</p>
            </div>
          </a>
          {first && <ReasonList reasons={[first]} />}
        </div>
      ))}
      <Locked line={more ? `+${more} raison${more > 1 ? 's' : ''}, le format de chaque post et ta version à filmer.` : 'Le format de chaque post et ta version à filmer.'} cta="Voir" onPay={pay} compact>
        <div className="p-2.5 text-xs text-neutral-300">Les raisons · le format · ta version</div>
      </Locked>
    </div>
  )
}

function WatchTool({ pay }: ToolCtx) {
  const [list, setList] = useState<Competitor[]>([])
  const [net, setNet] = useState<ProfileNet>('instagram')
  const [h, setH] = useState('')
  const ctrls = useRef(new Map<string, AbortController>())
  useEffect(() => {
    const m = ctrls.current
    return () => { m.forEach((c) => c.abort()) }
  }, [])
  const add = async () => {
    const handle = handleOf(h)
    if (!handle || list.length >= 3) return
    const n = netOfLink(h) || net
    const key = `${n}:${handle.toLowerCase()}`
    if (list.some((c) => c.key === key)) { setH(''); return }
    const c = new AbortController()
    ctrls.current.set(key, c)
    setList((l) => [...l, { key, net: n, handle, status: 'busy' }])
    setH('')
    const p = await fetchProfile(n, handle, c.signal)
    if (c.signal.aborted) return
    setList((l) => l.map((x) => (x.key === key ? { ...x, status: p ? 'ok' : 'bad', profile: p ?? undefined } : x)))
  }
  const remove = (key: string) => { ctrls.current.get(key)?.abort(); setList((l) => l.filter((x) => x.key !== key)) }
  const cols = list.length >= 3 ? 'md:grid-cols-3' : list.length === 2 ? 'md:grid-cols-2' : ''
  const okN = list.filter((c) => c.status === 'ok').length
  const anyOk = okN > 0
  return (
    <ToolFrame label="Competitor Intelligence" title="Ce qui prend chez tes concurrents." promise="Ajoute jusqu’à 3 comptes. Tu vois leurs posts les plus vus, avec leurs vraies vues." cta={anyOk ? { text: 'Voir l’analyse et suivre chaque matin', onClick: pay } : null}>
      {list.length < 3 && (
        <form onSubmit={(e) => { e.preventDefault(); add() }} className={`${card} space-y-3 p-4`}>
          <SectionTitle sub={list.length === 0 ? 'Le compte que tu regardes le plus.' : list.length === 1 ? 'Ajoute un 2e concurrent : tu vois qui prend le plus, et sur quel format.' : 'Un 3e, et tu as tout ton marché sous les yeux.'}>
            {list.length === 0 ? 'Ton premier concurrent' : `Concurrent ${list.length + 1}`}
          </SectionTitle>
          <NetPicker value={net} onChange={setNet} />
          <div className="flex flex-col gap-2 sm:flex-row">
            <input value={h} onChange={(e) => setH(e.target.value)} placeholder="@soncompte ou son lien" autoCapitalize="none" className={field} />
            <button type="submit" disabled={!handleOf(h)} className={`${btnGreen} shrink-0`}><Plus className="h-4 w-4" /> Ajouter</button>
          </div>
        </form>
      )}
      {list.length > 0 && (
        <div className={`grid gap-4 ${cols}`}>
          {list.map((c) => (
            <div key={c.key} className={`${card} min-w-0 p-4`}>
              <div className="flex items-center gap-3">
                {c.profile ? <Avatar src={c.profile.photo} name={c.profile.name} /> : <NetIcon n={c.net} />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{c.profile?.name || `@${c.handle}`}</p>
                  <p className="truncate text-xs text-neutral-400">@{c.profile?.handle || c.handle}{c.profile?.followers != null ? ` · ${fmtViews(c.profile.followers)} abonnés` : ''}</p>
                </div>
                <button type="button" aria-label="Retirer" onClick={() => remove(c.key)} className="rounded-lg p-1 text-neutral-500 hover:bg-white/5 hover:text-white"><Trash2 className="h-4 w-4" /></button>
              </div>
              {c.status === 'busy' && <div className="mt-4"><Loading>On lit ses posts… ça peut prendre 30 s.</Loading></div>}
              {c.status === 'bad' && <p className="mt-4 text-sm text-amber-200/90">On n’arrive pas à lire ce compte. Vérifie qu’il est public.</p>}
              {c.status === 'ok' && c.profile && (c.profile.posts.length
                ? <CompetitorPosts profile={c.profile} pay={pay} />
                : <p className="mt-4 text-sm text-neutral-400">{c.net === 'instagram' ? 'On a trouvé le compte, mais pas ses posts récents.' : 'On a trouvé le compte, mais pas ses posts récents sur ce réseau. Essaie son Instagram.'}</p>)}
            </div>
          ))}
        </div>
      )}
      {anyOk && <PayNudge cost={`Suivre ${okN} compte${okN > 1 ? 's' : ''} à la main, ~15 min par compte et par jour : ${Math.round((okN * 15 * 30) / 60)} h par mois (estimation).`} />}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 6. Content Cascade                                                   */
/* ------------------------------------------------------------------ */

/** LinkedIn se lit aéré : une phrase par ligne, un blanc entre les paragraphes. */
function airy(c: string) {
  return c
    .split(/\n{2,}/)
    .map((para) => para.split('\n').flatMap((l) => l.split(/(?<=[.!?…])\s+(?=\S)/)).map((s) => s.trim()).filter(Boolean).join('\n'))
    .join('\n\n')
}

/**
 * Ce que devient la légende sur chaque réseau, à sa vraie limite de caractères.
 * Instagram et TikTok gardent les hashtags ; LinkedIn, Facebook, X et Threads perdent le bloc de hashtags de la fin ;
 * YouTube prend la première phrase comme titre. Les @ restent partout : on coupe au mot, on ne retire rien au milieu.
 */
const CASCADE: { n: Net; name: string; max: number; shape: (c: string) => string; note: string }[] = [
  { n: 'instagram', name: 'Instagram Reel', max: 2200, shape: (c) => c, note: 'légende complète, hashtags compris' },
  { n: 'tiktok', name: 'TikTok', max: 2200, shape: (c) => c, note: 'légende complète, hashtags compris' },
  { n: 'youtube', name: 'YouTube Short', max: 100, shape: (c) => firstSentence(c, 200, true) || stripTrailingTags(c), note: 'la première phrase, en titre' },
  { n: 'linkedin', name: 'LinkedIn', max: 3000, shape: (c) => airy(stripTrailingTags(c)), note: 'une phrase par ligne, sans hashtags' },
  { n: 'twitter', name: 'X', max: 280, shape: stripTrailingTags, note: 'tient dans un post' },
  { n: 'threads', name: 'Threads', max: 500, shape: stripTrailingTags, note: 'sans le bloc de hashtags' },
  { n: 'facebook', name: 'Facebook', max: 2200, shape: stripTrailingTags, note: 'sans le bloc de hashtags' },
]

function NetsTool({ profile, pay, requestAccount }: ToolCtx) {
  const [sel, setSel] = useState<string | undefined>(undefined)
  if (!profile) return (
    <ToolFrame label="Content Cascade" title="Un post, sept publications." promise="Choisis un de tes posts. Tu vois ce qu’il devient sur chaque réseau.">
      <NeedAccount requestAccount={requestAccount} why="Pour partir d’un de tes vrais posts." />
    </ToolFrame>
  )
  const post = profile.posts.find((p) => p.id === sel) || topPost(profile)
  return (
    <ToolFrame label="Content Cascade" title="Un post, sept publications." promise="Choisis un de tes posts. Tu vois ce qu’il devient sur chaque réseau, coupé à la bonne longueur." cta={post ? { text: 'Publier sur les 7 réseaux', onClick: pay } : null}>
      {!post ? <NoPosts /> : (
        <>
          <PostGrid posts={profile.posts} selected={post.id} onPick={(p) => setSel(p.id)} />
          <div className="grid gap-3 sm:grid-cols-2">
            {CASCADE.map((x) => {
              const raw = postCaption(post.caption)
              const text = raw ? cutTo(x.shape(raw), x.max) : ''
              const cut = text.endsWith('…') && text.length < raw.length
              return (
                <div key={x.n} data-cascade={x.n} className={`${card} flex gap-3 p-3`}>
                  <Thumb src={post.thumb} className="aspect-[4/5] w-14 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-semibold"><NetIcon n={x.n} /> {x.name}</p>
                    <p className="mt-1.5 line-clamp-4 whitespace-pre-line break-words text-xs text-neutral-300">{text || 'Sans légende : Empire l’écrit pour ce réseau.'}</p>
                    <p className="mt-1 text-[10px] text-neutral-500 tabular-nums">{text.length} / {x.max} caractères · {cut ? 'coupé au mot' : x.note}</p>
                  </div>
                </div>
              )
            })}
          </div>
          <Locked line="La publication programmée sur tes 7 réseaux, en une validation." cta="Publier sur les 7 réseaux" onPay={pay}>
            <Placeholder lines={CASCADE.map((x) => `${x.name} · programmé`)} />
          </Locked>
          <PayNudge cost={`7 réseaux à la main, c’est ~1 h par post. Pour tes ${profile.posts.length} derniers posts : ~${profile.posts.length} h (estimation).`} />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 7. Best Content Recycling                                            */
/* ------------------------------------------------------------------ */

function RepostTool({ profile, pay, requestAccount }: ToolCtx) {
  const [t, setT] = useState<number | null>(null)
  const weeks = useMemo(() => nextMondays(6), [])
  if (!profile) return (
    <ToolFrame label="Best Content Recycling" title="Tes meilleurs posts reviennent tout seuls." promise="Fixe une règle, par exemple plus de 10 000 vues. Empire republie un post par semaine.">
      <NeedAccount requestAccount={requestAccount} why="Pour trouver tes posts qui ont le mieux marché." />
    </ToolFrame>
  )
  const threshold = t ?? thresholdFor(profile.posts)
  const eligible = profile.posts.filter((p) => p.views >= threshold)
  return (
    <ToolFrame label="Best Content Recycling" title="Tes meilleurs posts reviennent tout seuls." promise="Fixe la règle une fois. Chaque semaine, un post qui l’a dépassée repart." cta={profile.posts.length ? { text: 'Activer la republication', onClick: pay } : null}>
      {!profile.posts.length ? <NoPosts /> : (
        <>
          <div className={`${card} p-5`}>
            <SectionTitle>Republier mes posts à plus de…</SectionTitle>
            <div className="mt-3 flex flex-wrap gap-2">
              {RULE_LADDER.map((v) => (
                <button key={v} type="button" onClick={() => setT(v)} aria-pressed={threshold === v} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold tabular-nums ${threshold === v ? 'border-empire/60 bg-empire/10' : 'border-white/10 text-neutral-400 hover:text-white'}`}>{fmtViews(v)} vues</button>
              ))}
            </div>
            <p className="mt-4 text-sm text-neutral-300"><span className="font-semibold text-white tabular-nums">{eligible.length}</span> de tes {profile.posts.length} derniers posts dépassent {fmtViews(threshold)} vues.</p>
          </div>
          {eligible.length ? (
            <div className="space-y-2">
              <SectionTitle sub={eligible.length < weeks.length
                ? `Un post par semaine, le plus vu d’abord. Tu en as ${eligible.length} au-dessus du seuil : les posts repartent à tour de rôle.`
                : 'Un post par semaine, le plus vu d’abord.'}>Tes 6 prochaines semaines</SectionTitle>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {weeks.map((d, i) => {
                  const p = eligible[i % eligible.length]
                  return (
                    <div key={d.toISOString()} className={`${card} overflow-hidden`}>
                      <Thumb src={p.thumb} className="aspect-[4/5] w-full" />
                      <div className="p-2.5">
                        <p className="flex items-center gap-1.5 text-xs font-semibold"><Calendar className="h-3.5 w-3.5 text-neutral-400" /> {fmtDay(d)}</p>
                        <p className="mt-1 text-xs text-neutral-400 tabular-nums">{fmtViews(p.views)} vues la première fois</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : <p className={`${card} p-4 text-sm text-neutral-400`}>Aucun de tes derniers posts ne dépasse ce seuil. Baisse le seuil pour en avoir.</p>}
          <Locked line="La règle tourne seule : un post par semaine, sur tous tes réseaux." cta="Activer la republication" onPay={pay}>
            <Placeholder lines={eligible.length
              ? [`Règle active · plus de ${fmtViews(threshold)} vues`, `Prochaine republication · ${fmtDay(weeks[0])}`, 'Vues gagnées à la republication · 0']
              : [`Règle · plus de ${fmtViews(threshold)} vues`, 'Aucun post ne passe encore : baisse le seuil pour en avoir', 'Vues gagnées à la republication · 0']} />
          </Locked>
          <PayNudge cost={eligible.length
            ? `${eligible.length} de tes posts à plus de ${fmtViews(threshold)} vues dorment. Les republier, c’est ~${fmtViews(roundNice(4 * median(eligible.map((p) => p.views)) * 0.3))} vues de plus par mois (estimation, si une republication fait 30 % de la première fois).`
            : 'Tes meilleurs posts ne servent qu’une fois. Les republier à la main : les retrouver, les reprogrammer, chaque semaine.'} />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 8. Trial Reels Recycling                                             */
/* ------------------------------------------------------------------ */

const CONTENT_WARNING_RX = /^[\s"'«“(\[]*(?:⚠|tw(?![\p{L}])|cw(?![\p{L}])|trigger warning|content warning|avertissement)/iu

function TrialTool({ profile, pay, requestAccount }: ToolCtx) {
  const weeks = useMemo(() => nextMondays(4), [])
  if (!profile) return (
    <ToolFrame label="Trial Reels Recycling" title="Des inconnus découvrent tes meilleurs reels." promise="Montrés à des gens qui ne te suivent pas, invisibles sur ton profil.">
      <NeedAccount requestAccount={requestAccount} why="Pour choisir tes reels qui ont le mieux marché." />
    </ToolFrame>
  )
  // Un post qui s'ouvre sur un avertissement (TW, ⚠️, trigger warning) ne part pas en essai chez des inconnus.
  const top = profile.posts.filter((p) => !CONTENT_WARNING_RX.test(p.caption || '')).slice(0, 4)
  return (
    <ToolFrame label="Trial Reels Recycling" title="Des inconnus découvrent tes meilleurs reels." promise="Montrés à des gens qui ne te suivent pas, invisibles sur ton profil. Un essai par semaine." cta={top.length ? { text: 'Lancer mes reels d’essai', onClick: pay } : null}>
      {!top.length ? <NoPosts /> : (
        <>
          <div className="space-y-2">
            <SectionTitle sub="Tes plus vus d’abord. Tes abonnés ne les revoient pas.">Ta file d’essais</SectionTitle>
            {top.map((p, i) => (
              <div key={p.id} className={`${card} flex items-center gap-3 p-3`}>
                <Thumb src={p.thumb} className="aspect-[4/5] w-14 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">Essai semaine {i + 1} · {fmtDay(weeks[i])}</p>
                  <p className="truncate text-xs text-neutral-400">{shortCaption(p.caption, 70) || 'Sans légende'}</p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums">{fmtViews(p.views)}<span className="block text-right text-[10px] font-normal text-neutral-500">vues</span></p>
              </div>
            ))}
          </div>
          <Locked line="Tes reels relancés comme essais Instagram, chaque semaine." cta="Lancer mes reels d’essai" onPay={pay}>
            <Placeholder lines={['Inconnus touchés · 0', 'Nouveaux abonnés venus des essais · 0', `Prochain essai · ${fmtDay(weeks[0])}`]} />
          </Locked>
          <PayNudge cost={`Tes ${top.length} meilleurs reels ont fait ${fmtViews(top.reduce((a, p) => a + p.views, 0))} vues, et dorment sur ton profil. Les relancer à la main : ~20 min par semaine (estimation).`} />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 9. Team Amplification                                                */
/* ------------------------------------------------------------------ */

type Mate = { name: string; net: ProfileNet }

/** Les bêtas (repartage d'équipe, pod) : la formule nommée comme dans la grille des prix. */
const BETA_PLAN = `Bêta réservée à ${(PLANS5.find((p) => p.id === 'scale') || PLANS5[2]).name}.`

function ClipTool({ profile, pay, requestAccount }: ToolCtx) {
  const [mates, setMates] = useState<Mate[]>([])
  const [name, setName] = useState('')
  const [net, setNet] = useState<ProfileNet>('linkedin')
  const post = topPost(profile)
  const add = () => {
    const n = name.trim().split(/\s+/)[0]?.slice(0, 20)
    if (!n || mates.length >= 3) return
    setMates((m) => [...m, { name: n[0].toUpperCase() + n.slice(1), net }]); setName('')
  }
  return (
    <ToolFrame label="Team Amplification" beta title="Ton équipe repartage tes posts." promise={`${BETA_PLAN} Dès que tu publies, ton post repart sur leurs comptes, avec ton lien.`} cta={mates.length && post ? { text: 'Ouvrir le repartage', onClick: pay } : null}>
      {!profile && <NeedAccount requestAccount={requestAccount} why="Pour voir ton vrai post repartagé." />}
      <form onSubmit={(e) => { e.preventDefault(); add() }} className={`${card} space-y-3 p-4`}>
        <SectionTitle sub="Jusqu’à 3 personnes. Rien n’est envoyé.">Qui repartage ?</SectionTitle>
        <NetPicker value={net} onChange={setNet} />
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Son prénom" disabled={mates.length >= 3} className={field} />
          <button type="submit" disabled={!name.trim() || mates.length >= 3} className={`${btnGreen} shrink-0`}><Plus className="h-4 w-4" /> Ajouter</button>
        </div>
        {mates.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {mates.map((m, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.06] py-1 pl-1 pr-2 text-xs font-semibold">
                <NetIcon n={m.net} /> {m.name}
                <button type="button" aria-label="Retirer" onClick={() => setMates((x) => x.filter((_, j) => j !== i))}><X className="h-3 w-3 text-neutral-400" /></button>
              </span>
            ))}
          </div>
        )}
      </form>
      {post && mates.length > 0 && profile && (
        <div className="grid gap-3 sm:grid-cols-3">
          {mates.map((m, i) => (
            <div key={i} className={`${card} overflow-hidden`}>
              <p className="flex items-center gap-2 p-3 text-sm"><NetIcon n={m.net} /> <span><span className="font-semibold">{m.name}</span> repartage ton post</span></p>
              <Thumb src={post.thumb} className="aspect-[4/5] w-full" />
              <p className="line-clamp-2 p-3 text-xs text-neutral-400">{shortCaption(post.caption, 90) || `Un post de @${profile.handle}`}</p>
            </div>
          ))}
        </div>
      )}
      {post && mates.length > 0 && (
        <Locked line="Repartage automatique à chaque publication, avec ton lien." cta="Ouvrir le repartage" onPay={pay}>
          <Placeholder lines={mates.map((m) => `${m.name} · repartage automatique activé`)} />
        </Locked>
      )}
      {post && mates.length > 0 && <PayNudge plan="scale" cost={`Sans outil, c’est ${mates.length} message${mates.length > 1 ? 's' : ''} à envoyer à chaque post pour qu’ils repartagent, et autant de relances.`} />}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 10. AI Photo Shooting                                                */
/* ------------------------------------------------------------------ */

function ShootFrames({ photo, name, job, title, studio = false }: { photo: string; name: string; job?: string; title: string; studio?: boolean }) {
  const f = studio ? 'contrast-125 saturate-150' : ''
  return (
    <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-4">
      <div className="overflow-hidden rounded-xl bg-white text-black">
        <div className="flex items-center gap-2 p-2"><Avatar src={photo} name={name} size="h-6 w-6" /><div className="min-w-0"><p className="truncate text-[10px] font-semibold">{name}</p>{job && <p className="truncate text-[9px] text-neutral-500">{job}</p>}</div></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" className={`aspect-square w-full object-cover ${f}`} />
        <p className="p-1.5 text-center text-[9px] text-neutral-500">Post LinkedIn</p>
      </div>
      <div className="flex flex-col gap-1">
        <div className="relative overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" className={`aspect-video w-full object-cover object-top ${f}`} />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent" />
          <p className="absolute bottom-1.5 left-2 max-w-[70%] text-[11px] font-black leading-tight text-white">{title}</p>
        </div>
        <p className="text-center text-[9px] text-neutral-500">Miniature YouTube</p>
      </div>
      <div className="flex flex-col gap-1">
        <div className="relative overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" className={`aspect-[9/16] w-full object-cover ${f}`} />
          <p className="absolute inset-x-2 top-1/3 rounded bg-white px-1.5 py-1 text-center text-[10px] font-bold text-black">{title}</p>
        </div>
        <p className="text-center text-[9px] text-neutral-500">Couverture du reel</p>
      </div>
      <div className="flex flex-col gap-1">
        <div className="relative overflow-hidden rounded-xl bg-[#111]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" className={`aspect-[4/5] w-full object-cover opacity-70 ${f}`} />
          <p className="absolute inset-x-2 bottom-3 text-[12px] font-bold leading-tight text-white">{title}</p>
          <span className="absolute right-2 top-2 rounded bg-black/70 px-1.5 text-[9px] text-white">1/8</span>
        </div>
        <p className="text-center text-[9px] text-neutral-500">Couverture du carrousel</p>
      </div>
    </div>
  )
}

function ShootTool({ profile, pay, requestAccount }: ToolCtx) {
  const [file, pick] = useLocalFile()
  const inputRef = useRef<HTMLInputElement>(null)
  const photo = file?.url || profile?.photo || null
  const top = topPost(profile)
  // La première phrase telle qu'il l'a écrite ; une légende tout en capitales est remise en casse normale.
  const raw = firstSentence(top?.caption, 42)
  const title = (raw && !/\p{Ll}/u.test(raw) && raw.length > 6 ? raw[0] + raw.slice(1).toLowerCase() : raw) || 'Ce que personne ne te dit'
  const name = profile?.name || 'Toi'
  return (
    <ToolFrame label="AI Photo Shooting" title="Une photo de toi. Les images de tous tes posts." promise="Tu donnes une photo prise au téléphone. Empire crée l’image qui va avec chaque post." cta={photo ? { text: 'Générer mes images', onClick: pay } : null}>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {!photo ? (
        <>
          <button type="button" onClick={() => inputRef.current?.click()} className={`${card} flex w-full flex-col items-center gap-3 border-dashed p-8 text-center hover:bg-white/[0.05]`}>
            <Upload className="h-7 w-7 text-neutral-400" />
            <span className="font-semibold">Choisir une photo de moi</span>
            <span className="text-sm text-neutral-500">Ta photo reste sur ton appareil.</span>
          </button>
          {!profile && <NeedAccount requestAccount={requestAccount} why="Ou prends ta photo de profil, et ton nom sur les images." />}
        </>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <Avatar src={photo} name={name} size="h-12 w-12" />
            <p className="flex-1 text-sm text-neutral-300">{file ? 'Ta photo, sur ton appareil.' : 'Ta photo de profil.'}</p>
            <button type="button" onClick={() => inputRef.current?.click()} className="text-xs font-semibold text-neutral-400 hover:text-white">Changer de photo</button>
          </div>
          <div className="space-y-2">
            <SectionTitle sub="Avec ta photo telle quelle.">Où elle va</SectionTitle>
            <div className={card}><ShootFrames photo={photo} name={name} job={realJob(profile)} title={title} /></div>
          </div>
          <div className="space-y-2">
            <SectionTitle sub="Lumière, décor, cadrage refaits pour chaque post.">Version shooting</SectionTitle>
            <Locked line="Tes 4 images en shooting, sans photographe." cta="Générer mes images" onPay={pay}>
              <ShootFrames photo={photo} name={name} job={realJob(profile)} title={title} studio />
            </Locked>
          </div>
          <PayNudge cost="Un shooting photo avec un photographe coûte souvent 300 à 800 € la séance (estimation), à refaire quand tu changes de look." />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 11. Tracked Links                                                    */
/* ------------------------------------------------------------------ */

function LinkTool({ profile, pay }: ToolCtx) {
  const [url, setUrl] = useState('')
  const [done, setDone] = useState(false)
  const [tried, setTried] = useState(false)
  const valid = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(url.trim())
  const slug = profile ? slugOf(profile.handle) : 'toi'
  const showErr = tried && !!url.trim() && !valid
  return (
    <ToolFrame label="Tracked Links" title="Chaque post finit par ton lien." promise="Donne l’adresse où tu veux envoyer les gens. Chaque clic est compté, jusqu’au rendez-vous et à la vente." cta={done ? { text: 'Activer mon lien', onClick: pay } : null}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (valid) setDone(true) }} className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={url} onChange={(e) => { setUrl(e.target.value); setDone(false) }} onBlur={() => { if (url.trim()) setTried(true) }}
            placeholder="Ta page de rendez-vous, ton offre, ton site" autoCapitalize="none" aria-invalid={showErr} className={`${field} ${showErr ? 'border-amber-300/60' : ''}`} />
          <button type="submit" disabled={!url.trim()} className={`${btnGreen} shrink-0`}>Créer mon lien <ArrowRight className="h-4 w-4" /></button>
        </div>
        {showErr && <p data-link-error className="text-sm text-amber-200/90">Colle une adresse complète, par exemple calendly.com/toi</p>}
      </form>
      {done && (
        <>
          <div className={`${card} flex items-center gap-3 p-4`}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06]"><LinkIcon className="h-5 w-5" /></span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">graab.me/{slug}</p>
              <p className="truncate text-xs text-neutral-400">vers {url.trim().replace(/^https?:\/\//i, '')}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {['clics', 'rendez-vous', 'ventes'].map((l) => (
              <div key={l} className={`${card} p-4`}><p className={`${display} text-3xl tabular-nums`}>0</p><p className="mt-1 text-xs text-neutral-400">{l}</p></div>
            ))}
          </div>
          <Locked line="Ton lien ajouté à la fin de chaque post, et chaque clic suivi." cta="Activer mon lien" onPay={pay} compact>
            <div className="p-3 text-sm text-neutral-300">Une fois activé : ton lien finit chaque post</div>
          </Locked>
          <PayNudge cost="Sans lien suivi, impossible de savoir quel post t’a amené un client : tu continues au hasard." />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 12. Keyword Auto-DM                                                  */
/* ------------------------------------------------------------------ */

function KeywordTool({ profile, pay, requestAccount }: ToolCtx) {
  const [kw, setKw] = useState('GUIDE')
  const [res, setRes] = useState('')
  if (!profile) return (
    <ToolFrame label="Keyword Auto-DM" title="Il commente un mot. Il reçoit ta ressource." promise="Choisis un mot-clé. Empire répond sous le commentaire et envoie ta ressource en privé.">
      <NeedAccount requestAccount={requestAccount} why="Pour l’essayer sous un de tes vrais posts." />
    </ToolFrame>
  )
  const post = topPost(profile)
  const word = kw.trim().toUpperCase().replace(/\s+/g, '').slice(0, 20) || 'GUIDE'
  const link = res.trim().replace(/^https?:\/\//i, '')
  return (
    <ToolFrame label="Keyword Auto-DM" title="Il commente un mot. Il reçoit ta ressource." promise="Choisis un mot-clé et ta ressource. Voilà ce qui se passe sous ton post." cta={post ? { text: 'Activer sur ce post', onClick: pay } : null}>
      {!post ? <NoPosts /> : (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="space-y-1.5"><span className="text-xs text-neutral-400">Mot-clé</span><input value={kw} onChange={(e) => setKw(e.target.value)} className={`${field} uppercase`} /></label>
            <label className="space-y-1.5"><span className="text-xs text-neutral-400">Lien de ta ressource</span><input value={res} onChange={(e) => setRes(e.target.value)} placeholder="ton-guide.pdf, ta page…" autoCapitalize="none" className={field} /></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className={`${card} overflow-hidden`}>
              <Thumb src={post.thumb} className="aspect-[4/5] max-h-72 w-full" />
              <div className="space-y-3 p-3 text-sm">
                <div className="flex gap-2"><span className="h-7 w-7 shrink-0 rounded-full bg-white/10" /><p><span className="font-semibold">un_abonné</span> {word}</p></div>
                <div className="ml-6 flex gap-2"><Avatar src={profile.photo} name={profile.name} size="h-6 w-6" /><p><span className="font-semibold">{profile.handle}</span> Je t’envoie ça en privé !</p></div>
              </div>
            </div>
            <div className={`${card} p-3`}>
              <p className="flex items-center gap-2 border-b border-white/10 pb-2 text-sm font-semibold"><Avatar src={profile.photo} name={profile.name} size="h-7 w-7" /> {profile.handle}</p>
              <div className="mt-3 space-y-2 text-sm">
                <p className="max-w-[90%] break-words rounded-2xl rounded-bl-md bg-white/10 px-3 py-2">Hello ! Comme promis, voici ta ressource : {link ? link : <span data-placeholder className="italic text-neutral-500">[ton lien]</span>}</p>
                <p className="max-w-[90%] rounded-2xl rounded-bl-md bg-white/10 px-3 py-2">Tu me laisses ton email, je t’envoie la suite ?</p>
              </div>
            </div>
          </div>
          <Locked line={`Réponse et message envoyés à chaque « ${word} », sans toi.`} cta="Activer sur ce post" onPay={pay}>
            <Placeholder lines={['Messages envoyés · 0', 'Emails récupérés · 0']} />
          </Locked>
          <PayNudge cost={`Répondre à la main à chaque « ${word} » : ~1 min par commentaire, et la nuit personne ne répond.`} />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 13. Followers Welcome                                                */
/* ------------------------------------------------------------------ */

function WelcomeTool({ profile, pay, requestAccount }: ToolCtx) {
  const [msg, setMsg] = useState<string | null>(null)
  if (!profile) return (
    <ToolFrame label="Followers Welcome" title="Il s’abonne. Il reçoit ton bonjour." promise="Tu écris ton message une fois. Chaque nouvel abonné le reçoit.">
      <NeedAccount requestAccount={requestAccount} why="Pour écrire ton bonjour depuis ton compte." />
    </ToolFrame>
  )
  // Signé de son prénom, et de son métier s'il en a un vrai (jamais une catégorie Instagram comme « Community »).
  const job = realJob(profile)
  const def = `Salut {prénom}, merci pour l’abonnement ! Je partage ici ce qui marche pour moi. Tu es là pour quoi ?\n${profile.firstName}${job ? `, ${lcFirst(job)}` : ''}`
  const text = msg ?? def
  return (
    <ToolFrame label="Followers Welcome" title="Il s’abonne. Il reçoit ton bonjour." promise="Écris ton message. Voilà ce qu’un nouvel abonné reçoit de toi." cta={{ text: 'Envoyer à chaque nouvel abonné', onClick: pay }}>
      <label className="block space-y-1.5">
        <span className="text-xs text-neutral-400">Ton message · {'{prénom}'} devient le prénom de l’abonné</span>
        <textarea value={text} onChange={(e) => setMsg(e.target.value)} rows={4} className={`${field} resize-none`} />
      </label>
      <div className={`${card} mx-auto max-w-sm p-3`}>
        <p className="flex items-center gap-2 border-b border-white/10 pb-2 text-sm font-semibold"><Avatar src={profile.photo} name={profile.name} size="h-7 w-7" /> {profile.handle}</p>
        <p className="mt-3 max-w-[90%] whitespace-pre-line rounded-2xl rounded-bl-md bg-white/10 px-3 py-2 text-sm">{text.replace(/\{pr[ée]nom\}/gi, 'Camille')}</p>
        <p className="mt-2 text-[10px] text-neutral-500">Exemple, pour un abonné qui s’appelle Camille.</p>
      </div>
      <Locked line="Ton bonjour envoyé à chaque nouvel abonné, sa réponse rangée en lead." cta="Envoyer à chaque nouvel abonné" onPay={pay}>
        <Placeholder lines={['Abonnés accueillis · 0', 'Réponses · 0']} />
      </Locked>
      <PayNudge cost={`À la main, ~1 min par nouvel abonné : 100 nouveaux par mois, c’est près de 2 h (estimation)${profile.followers != null ? `. Tu en as déjà ${fmtViews(profile.followers)} qui n’ont jamais eu de bonjour` : ''}.`} />
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 14. Sales Newsletter                                                 */
/* ------------------------------------------------------------------ */

function MailTool({ profile, pay, requestAccount }: ToolCtx) {
  const [sel, setSel] = useState<string | undefined>(undefined)
  if (!profile) return (
    <ToolFrame label="Sales Newsletter" title="Ton post devient une newsletter." promise="Choisis un de tes posts. Tu vois la newsletter qu’il devient.">
      <NeedAccount requestAccount={requestAccount} why="Pour partir d’un de tes vrais posts." />
    </ToolFrame>
  )
  const posts = captionedPosts(profile.posts)
  const post = posts.find((p) => p.id === sel) || posts[0]
  // Le titre : la première phrase coupée au mot. Le corps : la légende entière, retours à la ligne gardés, sans le bloc de hashtags final.
  const title = post ? firstSentence(post.caption, 110) : ''
  const body = post ? stripTrailingTags(postCaption(post.caption).replace(/[ \t]+/g, ' ')) : ''
  return (
    <ToolFrame label="Sales Newsletter" title="Ton post devient une newsletter." promise="Choisis un de tes posts. Un clic, elle part sur Substack avec ton lien suivi." cta={post ? { text: 'Publier sur Substack', onClick: pay } : null}>
      {!post ? <p className={`${card} p-4 text-sm text-neutral-400`}>Aucun de tes derniers posts n’a de légende assez longue pour une newsletter.</p> : (
        <>
          <PostGrid posts={posts} selected={post.id} onPick={(p) => setSel(p.id)} max={5} />
          <article className="overflow-hidden rounded-2xl bg-white text-neutral-900">
            <Thumb src={post.thumb} className="aspect-[16/9] w-full" />
            <div className="p-5 sm:p-7">
              <h3 className="text-2xl font-bold leading-tight">{title}</h3>
              <div className="mt-3 flex items-center gap-2 text-sm text-neutral-500"><Avatar src={profile.photo} name={profile.name} size="h-7 w-7" /> {profile.name}</div>
              <p data-mail-body className="mt-4 whitespace-pre-line break-words text-[15px] leading-relaxed">{body}</p>
            </div>
          </article>
          <Locked line="Publiée sur Substack, gratuit, avec ton lien suivi jusqu’au rendez-vous." cta="Publier sur Substack" onPay={pay}>
            <Placeholder lines={['Publication Substack · prête', 'Clics · 0', 'Rendez-vous · 0']} />
          </Locked>
          <PayNudge cost="Réécrire un post en newsletter : ~1 h à la main, ou une rédactrice freelance à 100 à 300 € la newsletter (estimation)." />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 15. Sales Content Recycling                                          */
/* ------------------------------------------------------------------ */

function SalesTool({ profile, pay, requestAccount }: ToolCtx) {
  const [offer, setOffer] = useState('')
  const [kw, setKw] = useState('DEMO')
  const weeks = useMemo(() => nextMondays(4), [])
  if (!profile) return (
    <ToolFrame label="Sales Content Recycling" title="Empire vend pour toi chaque semaine." promise="Carrousel, reel, post, story de vente : republiés chaque semaine avec ton mot à commenter.">
      <NeedAccount requestAccount={requestAccount} why="Pour bâtir ton mois de vente avec tes images." />
    </ToolFrame>
  )
  const word = kw.trim().toUpperCase().replace(/\s+/g, '').slice(0, 20) || 'DEMO'
  const types = ['Carrousel de vente', 'Reel de vente', 'Post de vente', 'Story de vente']
  const posts = profile.posts
  return (
    <ToolFrame label="Sales Content Recycling" title="Empire vend pour toi chaque semaine." promise="Ton offre, ton mot à commenter. Voilà ton mois de vente." cta={posts.length ? { text: 'Lancer mes posts de vente', onClick: pay } : null}>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="space-y-1.5"><span className="text-xs text-neutral-400">Lien de ton offre</span><input value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="ta page de vente" autoCapitalize="none" className={field} /></label>
        <label className="space-y-1.5"><span className="text-xs text-neutral-400">Mot à commenter</span><input value={kw} onChange={(e) => setKw(e.target.value)} className={`${field} uppercase`} /></label>
      </div>
      {!posts.length ? <NoPosts /> : (
        <>
        <div className="space-y-2">
          <SectionTitle sub="Tes posts les plus vus, repris en version vente.">Ton mois de vente</SectionTitle>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {weeks.map((d, i) => (
              <div key={d.toISOString()} className={`${card} min-w-0 overflow-hidden`}>
                <Thumb src={posts[i % posts.length].thumb} className="aspect-[4/5] w-full" />
                <div className="min-w-0 p-2.5">
                  <p className="text-xs font-semibold">{types[i]}</p>
                  <p className="text-[11px] text-neutral-400">{fmtDay(d)}</p>
                  <p className="mt-1 truncate text-[11px] text-neutral-300">Commente {word}</p>
                  {offer.trim() && <p className="truncate text-[11px] text-neutral-500">{offer.trim().replace(/^https?:\/\//i, '')}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
          <Locked line="Tes 4 contenus de vente écrits, puis republiés chaque semaine sur tous tes réseaux." cta="Lancer mes posts de vente" onPay={pay}>
            <Placeholder lines={['Carrousel · 8 slides écrites pour ton offre', 'Reel · le script de vente', 'Démos réservées · 0']} />
          </Locked>
          <PayNudge plan="scale" cost="Écrire 4 contenus de vente par mois : 4 à 6 h à la main, ou une rédactrice à 300 € et plus (estimation)." />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 16. Empire Pod                                                       */
/* ------------------------------------------------------------------ */

function PodTool({ profile, pay, requestAccount }: ToolCtx) {
  const post = topPost(profile)
  return (
    <ToolFrame label="Empire Pod" beta title="Tu publies. Les membres te poussent." promise={`${BETA_PLAN} Les membres d’Empire le poussent dans la première heure, celle qui décide de sa portée.`} cta={{ text: 'Rejoindre la bêta', onClick: pay }}>
      {!profile ? <NeedAccount requestAccount={requestAccount} why="Pour voir ton post poussé par les membres." /> : !post ? <NoPosts /> : (
        <>
          <div className={`${card} flex gap-3 p-3`}>
            <Thumb src={post.thumb} className="aspect-[4/5] w-24 shrink-0 rounded-xl" />
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold"><Avatar src={profile.photo} name={profile.name} size="h-6 w-6" /> @{profile.handle}</p>
              <p className="mt-2 line-clamp-3 text-sm text-neutral-300">{shortCaption(postCaption(post.caption), 140) || 'Ton prochain post'}</p>
              <p className="mt-2 text-xs text-neutral-500">Ton post à pousser à sa prochaine publication.</p>
            </div>
          </div>
          <Locked line="Les membres prévenus dès que tu publies : like et commentaire dans la première heure." cta="Rejoindre la bêta" onPay={pay}>
            <Placeholder lines={['Minute 1 · les membres sont prévenus', 'Minute 10 · premiers commentaires', 'Minute 60 · la portée est lancée']} />
          </Locked>
          <PayNudge cost="Sans pod, ta première heure se joue avec tes seuls abonnés. Relancer des contacts à la main à chaque post : ~15 min, à chaque fois." />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 17. Empire Top Posts                                                 */
/* ------------------------------------------------------------------ */

function TopTool({ profile, pay }: ToolCtx) {
  // Le sujet de départ : son vrai métier, jamais sa bio. Sans métier, le champ reste vide.
  const initial = realJob(profile).trim()
  const [q, setQ] = useState(initial)
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [reels, setReels] = useState<Reel[]>([])
  const [ran, setRan] = useState('')
  const signal = useSignal()
  // Chaque recherche a son numéro : une réponse plus ancienne que la dernière demande est ignorée.
  const reqId = useRef(0)
  const run = useCallback(async (v: string, auto = false) => {
    const t = v.trim()
    if (!t) return
    const id = ++reqId.current
    const s = signal() // annule la recherche précédente, automatique comprise
    setState('busy'); setRan(t)
    if (!auto) setQ(t)
    const rs = await fetchViral(searchQuery(t), s)
    if (s.aborted || id !== reqId.current) return
    setReels(rs.slice(0, 9)); setState('done')
  }, [signal])
  useEffect(() => { if (initial) run(initial, true) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ToolFrame label="Empire Top Posts" beta title="Ce qui perce dans ta niche cette semaine." promise="Tape ton sujet. Tu vois les reels qui prennent, avec leurs vraies vues." cta={state === 'done' && reels.length ? { text: 'Rejoindre la bêta', onClick: pay } : null}>
      <form onSubmit={(e) => { e.preventDefault(); run(q) }} className="flex flex-col gap-2 sm:flex-row">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ton sujet : coaching, immobilier, IA…" className={field} />
        <button type="submit" disabled={!q.trim()} className={`${btnGreen} shrink-0`}>{state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Chercher</button>
      </form>
      {state === 'busy' && <Loading>On cherche ce qui perce sur « {ran} »… ça peut prendre 30 s.</Loading>}
      {state === 'done' && (reels.length ? (
        <div className="space-y-2">
          <SectionTitle sub={`Sur « ${ran} », les plus vus d’abord.`}>Ce qui perce dans ta niche cette semaine</SectionTitle>
          {reels.map((r) => {
            const why = analyzeCaption(r.caption, r.views)
            const est = estimateViews(profile?.posts, 'filme', captionFeatures(r.caption))
            return (
              <div key={r.url} className="space-y-1.5">
                <ReelCard reel={r} actions={
                  <div className="space-y-1.5">
                    <ReasonList reasons={why} max={1} />
                    {est && <p className="text-xs text-neutral-400">Si tu le refais : <span className="font-semibold tabular-nums text-white">{fmtViews(est.low)} à {fmtViews(est.high)} vues</span> (estimation, d’après ta médiane)</p>}
                  </div>
                } />
                <Locked line="Le format de ce reel, prêt à filmer pour toi." cta="Reprendre ce format" onPay={pay} compact>
                  <div className="p-2.5 text-xs text-neutral-300">Format · accroche · ta version</div>
                </Locked>
              </div>
            )
          })}
          <PayNudge cost="Trouver ces reels à la main : ~1 h de scroll par semaine, et tu rates ceux qui percent hors de ton fil (estimation)." />
        </div>
      ) : <p className="text-sm text-neutral-400">Rien trouvé sur ce sujet pour l’instant. Essaie un mot plus large.</p>)}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* Le plein écran                                                       */
/* ------------------------------------------------------------------ */

const TOOLS: Record<string, ToolDef> = {
  copy: { label: 'Viral Reel Remake', Comp: CopyTool },
  clone: { label: 'AI Video Clone', Comp: CloneTool },
  formats: { label: 'Format Engine', Comp: FormatsTool },
  long: { label: 'Long-Form Studio', Comp: LongTool },
  watch: { label: 'Competitor Intelligence', Comp: WatchTool },
  nets: { label: 'Content Cascade', Comp: NetsTool },
  repost: { label: 'Best Content Recycling', Comp: RepostTool },
  trial: { label: 'Trial Reels Recycling', Comp: TrialTool },
  clip: { label: 'Team Amplification', Comp: ClipTool },
  shoot: { label: 'AI Photo Shooting', Comp: ShootTool },
  link: { label: 'Tracked Links', Comp: LinkTool },
  keyword: { label: 'Keyword Auto-DM', Comp: KeywordTool },
  welcome: { label: 'Followers Welcome', Comp: WelcomeTool },
  mail: { label: 'Sales Newsletter', Comp: MailTool },
  sales: { label: 'Sales Content Recycling', Comp: SalesTool },
  pod: { label: 'Empire Pod', Comp: PodTool },
  top: { label: 'Empire Top Posts', Comp: TopTool },
}

export function ToolSheet({ id, onPay, onClose, requestAccount }: ToolProps & { id: string }) {
  const profile = useProfile()
  const def = TOOLS[id]
  useEffect(() => {
    if (!def) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [def, onClose])
  if (!def) return null
  const pay = () => onPay({ label: def.label, handle: profile?.handle ?? null })
  const C = def.Comp
  return (
    <motion.div role="dialog" aria-modal="true" aria-label={def.label} className="fixed inset-0 z-[80] overflow-y-auto overscroll-contain bg-[#0b0b0c] text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button type="button" aria-label="Fermer" onClick={onClose} className="fixed right-3 top-3 z-10 rounded-xl bg-white/[0.06] p-2 text-neutral-300 backdrop-blur hover:bg-white/10 hover:text-white sm:right-5 sm:top-5"><X className="h-5 w-5" /></button>
      <C key={id} profile={profile} pay={pay} requestAccount={requestAccount} />
    </motion.div>
  )
}
