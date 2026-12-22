'use client'

/**
 * Les outils plein écran de la maquette v5 : on clique le bouton d'une scène, on FAIT la chose sur de vraies données
 * (son compte, celui d'un concurrent, un lien de reel, une recherche), on voit un vrai résultat partiel,
 * et la partie qui a de la valeur est verrouillée. Voir = gratuit, le résultat = payer.
 * Rien n'est inventé : vues et abonnés viennent des comptes lus, les estimations sont dites « estimation »,
 * les compteurs de résultat partent de 0. Une photo ou une vidéo choisie reste sur l'appareil (URL locale).
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { AnimatePresence, Reorder, animate, motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'framer-motion'
import { ArrowRight, Calendar, Heart, Camera, Check, MessageCircle, MousePointer2, Repeat2, Share, Volume2, VolumeX, Link as LinkIcon, Loader2, Lock, Mail, Plus, RotateCcw, Search, Sparkles, Square, Trash2, Upload, X } from 'lucide-react'
import { PLANS5, euro, type Ask, type Plan5Id } from './gates'
import { ALL_NETS, NetIcon, type Net } from '../maquette-v2/ui'
import {
  type AutoCompetitor, type Profile, type ProfileNet, type ProfilePost, type Reel,
  EXAMPLE_COMPETITORS, EXAMPLE_PROFILE, NicheAsk, cacheGet, cacheSet, ladderFor, fmtStat, scoreFor, unitOf, usesReactions, captionedPosts, fetchProfile, fetchReel, fetchViral, fmtViews, realJob, shortCaption, slugOf, thresholdFor, useCompetitors, useInsight, useProfile, useViral,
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

/** Le reel qui joue (muet, en boucle) ; si le lien a expiré ou ne charge pas, sa vignette. */
function ReelVideo({ reel, className = '', sound = false }: { reel: Reel; className?: string; sound?: boolean }) {
  const [bad, setBad] = useState(false)
  const [muted, setMuted] = useState(true)
  useEffect(() => setBad(false), [reel.video])
  if (!reel.video || bad) return <Thumb src={reel.thumb} className={className} />
  const video = <video src={reel.video} poster={reel.thumb || undefined} autoPlay muted={muted} loop playsInline preload="metadata" onError={() => setBad(true)} className={`object-cover ${sound ? 'h-full w-full' : className}`} />
  if (!sound) return video
  return (
    <span className={`relative block ${className}`}>
      {video}
      <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Activer le son' : 'Couper le son'}
        className="absolute bottom-2 right-2 z-10 flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur hover:bg-black/85">
        {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-empire" />}{muted ? 'Son' : ''}
      </button>
    </span>
  )
}

/** La vignette, et la vraie vidéo qui joue tant que la souris est dessus. */
function HoverThumb({ reel, className = '', sound = false }: { reel: Reel; className?: string; sound?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [on, setOn] = useState(false)
  const [bad, setBad] = useState(false)
  const play = () => { if (!reel.video || bad) return; setOn(true); requestAnimationFrame(() => ref.current?.play().catch(() => {})) }
  const stop = () => { setOn(false); const v = ref.current; if (v) { v.pause(); v.currentTime = 0 } }
  return (
    <span className={`relative block ${className}`} onMouseEnter={play} onMouseLeave={stop}>
      <Thumb src={reel.thumb} className="h-full w-full" />
      {reel.video && !bad && <video ref={ref} src={on ? reel.video : undefined} muted={!sound} loop playsInline preload="none" onError={() => setBad(true)} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${on ? 'opacity-100' : 'opacity-0'}`} />}
    </span>
  )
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
  const showBar = !!cta
  void inlineShown
  return (
    <InlineCtaCtx.Provider value={register}>
      <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 pt-10 sm:px-6 sm:pt-12">
        <header className="pr-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-empire">{label}{beta ? ' · bêta' : ''}</p>
          <motion.h2 key={title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }} className={`${display} mt-1.5 text-2xl sm:text-[34px] sm:leading-[1.1]`}>{title}</motion.h2>
          <p className="mt-2 max-w-2xl text-sm text-neutral-400">{promise}</p>
        </header>
        <div className={`mt-5 flex-1 space-y-5 ${cta ? BAR_SPACE : 'pb-8'}`}>{children}</div>
        <AnimatePresence>
          {showBar && cta && (
            <motion.div key="bar" data-sticky-cta initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.18 }}
              className="pointer-events-none fixed inset-x-0 bottom-0 z-[5] border-t border-white/10 bg-[#0b0b0c]/55 pb-4 pt-4 backdrop-blur-xl">
              <div className="pointer-events-auto mx-auto w-full max-w-3xl px-4 sm:px-6">
                <button type="button" onClick={cta.onClick} className={`${btnGreen} w-full py-3.5 shadow-[0_10px_40px_rgba(218,252,104,0.25)]`}>{cta.text} <ArrowRight className="h-4 w-4" /></button>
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
      <div aria-hidden className="pointer-events-none select-none opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent)]">{children}</div>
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
      <a href={reel.url} target="_blank" rel="noopener noreferrer" className="shrink-0"><ReelVideo reel={reel} className="aspect-[9/16] w-24 rounded-xl sm:w-28" /></a>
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
  const prof = useProfile()
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {posts.slice(0, max).map((p) => {
        const on = p.id === selected
        return (
          <button key={p.id} type="button" onClick={() => onPick(p)} aria-pressed={on} className={`relative overflow-hidden rounded-xl border-2 transition ${on ? 'border-empire' : 'border-transparent hover:border-white/20'}`}>
            <Thumb src={p.thumb} className="aspect-[4/5] w-full" />
            <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">{fmtStat(p, prof)}</span>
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

/** Un petit téléphone blanc pour montrer ce qui se passe chez la personne, comme dans l'app. */
function MiniPhone({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative mx-auto w-[260px] shrink-0 overflow-hidden rounded-[34px] border-[6px] border-[#1d1d20] bg-white text-neutral-900 shadow-[0_30px_80px_rgba(0,0,0,0.55)] ${className}`}>
      <div className="absolute left-1/2 top-1.5 z-20 h-[18px] w-[70px] -translate-x-1/2 rounded-full bg-[#1d1d20]" />
      {children}
    </div>
  )
}
/** Une petite animation qui se rejoue : l'étape passe de 0 à n, une toutes les `ms`, puis recommence. */
function useLoopStep(n: number, ms: number, key?: unknown) {
  const still = useReducedMotion()
  const [t, setT] = useState(still ? n : 0)
  useEffect(() => {
    if (still) { setT(n); return }
    setT(0)
    const id = setInterval(() => setT((x) => (x >= n ? 0 : x + 1)), ms)
    return () => clearInterval(id)
  }, [n, ms, key, still])
  return t
}
/** De fausses personnes pour les exemples (abonnés, membres, repartageurs) : jamais présentées comme réelles. */
const PEOPLE = ['marie', 'hugo', 'ines', 'lea', 'marc', 'paul', 'sarah', 'theo'].map((n) => ({ name: n[0].toUpperCase() + n.slice(1), photo: `/maquette-v5/people/${n}.jpg` }))
/** Le lien d'essai créé dans « Liens suivis », gardé pour le reste de la visite. */
const GUEST_LINK_KEY = 'empire_v5_guest_link'
function guestLinkShort(): string {
  try { const u = (sessionStorage.getItem(GUEST_LINK_KEY) || '').replace(/^https?:\/\//, ''); return u ? `https://${u}` : '' } catch { return '' }
}

/** Le post le plus vu qui a une légende, sinon le plus vu tout court. */
function topPost(p: Profile | null): ProfilePost | null {
  if (!p || !p.posts.length) return null
  return captionedPosts(p.posts)[0] || p.posts[0]
}

/** Sous le bouton verrouillé : ce que le problème coûte sans Empire, et la formule qui le règle. */
function PayNudge(_: { cost: ReactNode; plan?: Plan5Id }) {
  // Kevin (10 décembre) : « tu essaies de vendre sur les pages alors qu'il faut pas vendre ». La page montre, elle ne chiffre plus.
  return null
}
function PayNudgeOld({ cost, plan = 'growth' }: { cost: ReactNode; plan?: Plan5Id }) {
  const p = PLANS5.find((x) => x.id === plan) || PLANS5[1]
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <p className="text-sm text-neutral-300">{cost}</p>
      <p className="shrink-0 text-xs text-neutral-500">Inclus dans <span className="font-semibold text-white">{p.name}</span></p>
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

/** Ta tête sur le tiers du haut, le reel dessous, l'accroche en pastille blanche à la jonction : la réaction telle qu'elle sort d'Empire. */
function ReactionPhone({ reel, face, hook }: { reel: Reel; face: ReactNode; hook: string }) {
  const reduced = useReducedMotion()
  return (
    <div className="relative mx-auto aspect-[9/16] w-60 overflow-hidden rounded-[2rem] border-[5px] border-neutral-800 bg-black shadow-[0_30px_80px_rgba(0,0,0,0.6)] sm:w-64">
      <div className="absolute inset-x-0 top-0 h-1/3 overflow-hidden bg-neutral-900">{face}</div>
      <div className="absolute inset-x-0 bottom-0 h-2/3 overflow-hidden">
        {reel.video ? <ReelVideo reel={reel} className="h-full w-full" /> : (
          <motion.div className="h-full w-full" animate={reduced ? undefined : { scale: [1.04, 1.18] }} transition={{ duration: 9, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}>
            <Thumb src={reel.thumb} className="h-full w-full" />
          </motion.div>
        )}
      </div>
      {hook && (
        <motion.p key={hook} initial={{ opacity: 0, scale: .85 }} animate={{ opacity: 1, scale: 1 }} className="absolute left-1/2 top-1/3 z-10 w-max max-w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white px-2.5 py-1 text-center text-[13px] font-black leading-snug tracking-tight text-black shadow-lg">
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

/** Réagir à un reel : sa photo en haut, le reel dessous, l'accroche à la jonction. Un seul bouton, celui du bas. */
function ReactStudio({ reel, profile }: { reel: Reel; profile: Profile | null }) {
  const reduced = useReducedMotion()
  const [hook, setHook] = useState(() => cutTo(firstSentence(reel.caption, 120) || 'Je réagis à ce reel', 60).replace(/…$/, ''))
  const [file, pick] = useLocalFile()
  const photo = file?.url || profile?.photo || null
  const inputRef = useRef<HTMLInputElement>(null)
  const face = photo ? (
    <motion.div className="h-full w-full" animate={reduced ? undefined : { scale: [1.05, 1.2], x: [0, -8] }} transition={{ duration: 8, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo} alt="" className="h-full w-full object-cover" />
    </motion.div>
  ) : (
    <div className="flex h-full w-full items-center justify-center"><span className="flex h-20 w-20 items-center justify-center rounded-full bg-white/10 text-2xl font-semibold">{(profile?.firstName || 'Toi').slice(0, 1)}</span></div>
  )
  return (
    <div className="flex flex-col items-center gap-4">
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {/* Des flèches sur l'aperçu plutôt qu'une liste d'étapes : on comprend en un coup d'œil (Kevin, 11 décembre). */}
      <div className="flex items-stretch gap-4">
        <ReactionPhone reel={reel} face={face} hook={hook} />
        <div className="grid grid-rows-[1fr_auto_2fr] py-2 text-sm font-semibold [&>p:nth-child(3)]:self-center [&>p:nth-child(1)]:self-center">
          {[['Toi', 'filmé dans l’app Empire'], ['Ton hook', 'à la jonction, en blanc'], ['Son reel', 'joue pendant que tu parles']].map(([t, d], i) => (
            <motion.p key={t} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.15, ease }} className="flex items-center gap-2">
              <span className="text-empire">←</span><span>{t}<span className="block text-xs font-normal text-neutral-500">{d}</span></span>
            </motion.p>
          ))}
        </div>
      </div>
      <div className="flex w-full max-w-md items-center gap-3 text-sm">
        <span className="shrink-0 text-xs text-neutral-500">Ton hook</span>
        <input value={hook} onChange={(e) => setHook(e.target.value.slice(0, 60))} maxLength={60} className="min-w-0 flex-1 border-b border-white/15 bg-transparent py-1 text-sm text-neutral-200 focus:border-empire/60 focus:outline-none" />
        <button type="button" onClick={() => inputRef.current?.click()} className="shrink-0 text-xs font-semibold text-neutral-500 hover:text-white">{photo ? 'Ma photo' : 'Mettre ma photo'}</button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Les reels de ses concurrents, à choisir, et ce qu'ils disent        */
/* ------------------------------------------------------------------ */

type TLine = { start: number; text: string }
const transcriptCache = new Map<string, Promise<{ lines: TLine[]; reason?: string }>>()
function fetchTranscript(url: string) {
  let pr = transcriptCache.get(url)
  if (!pr) {
    pr = fetch(`/api/maquette/transcript?url=${encodeURIComponent(url)}`)
      .then((r) => r.json())
      .then((j) => ({ lines: Array.isArray(j?.lines) ? (j.lines as TLine[]) : [], reason: j?.reason as string | undefined }))
      .catch(() => ({ lines: [] as TLine[], reason: 'unavailable' }))
    transcriptCache.set(url, pr)
  }
  return pr
}
function useTranscript(url: string | null) {
  const [st, setSt] = useState<{ url: string | null; lines: TLine[]; reason?: string; loading: boolean }>({ url: null, lines: [], loading: false })
  useEffect(() => {
    if (!url) return
    let alive = true
    setSt({ url, lines: [], loading: true })
    fetchTranscript(url).then((v) => { if (alive) setSt({ url, ...v, loading: false }) })
    return () => { alive = false }
  }, [url])
  return st.url === url ? st : { url, lines: [] as TLine[], loading: !!url, reason: undefined }
}
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

/** Les reels qui percent chez ses concurrents (trouvés à partir de son compte), à choisir d'un clic. */
function CompetitorReelPicker({ onPick, maxDurationS }: { onPick: (r: Reel) => void; maxDurationS?: number }) {
  const comp = useCompetitors()
  const [paste, setPaste] = useState(false)
  const seen = new Set<string>()
  const items = comp.list
    .flatMap((c) => (c.reels.length ? c.reels : [c.best]).map((r) => ({ c, r })))
    .filter(({ r }) => r.thumb && /^https?:/.test(r.url) && (!maxDurationS || !r.durationS || r.durationS <= maxDurationS) && !seen.has(r.url) && !!seen.add(r.url))
    .sort((a, b) => b.r.views - a.r.views)
    .slice(0, 8)
  // Aucun concurrent trouvé : les reels qui percent en ce moment dans sa niche (ou en business), jamais un écran vide.
  const ins = useInsight()
  const fallbackQ = !comp.loading && !items.length ? (comp.niche || ins.value?.niche || 'entrepreneur business').split(/\s+/).slice(0, 4).join(' ') : null
  const viral = useViral(fallbackQ)
  if (!items.length && viral?.length) {
    for (const r of viral) {
      if (!r.thumb || !/^https?:/.test(r.url) || (maxDurationS && r.durationS && r.durationS > maxDurationS) || seen.has(r.url)) continue
      seen.add(r.url)
      items.push({ c: { handle: (r.author || 'createur').replace(/^@/, ''), net: r.net, photo: r.authorPhoto ?? null, best: r, reels: [r] }, r })
      if (items.length >= 8) break
    }
  }
  const waiting = comp.loading || (!!fallbackQ && viral === null)
  const top = items.slice(0, 4).map((x) => x.r.url).join('|')
  useEffect(() => { if (top) top.split('|').forEach((u) => { fetchTranscript(u) }) }, [top])
  if (paste || (!waiting && !items.length)) return (
    <div className="space-y-2">
      <ReelFinder allowTopic={false} onReel={onPick} placeholder="Colle le lien du reel" maxDurationS={maxDurationS} tooLong="Prends un reel de moins de 3 minutes." />
      {items.length > 0 && <button type="button" onClick={() => setPaste(false)} className="text-xs font-semibold text-neutral-400 hover:text-white">Revenir aux reels de mes concurrents</button>}
    </div>
  )
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-8">
        {(waiting && !items.length ? Array.from({ length: 8 }, () => null) : items).map((x, i) => x ? (
          <motion.button key={x.r.url} type="button" onClick={() => onPick(x.r)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: i * 0.04 }} whileHover={{ scale: 1.07, zIndex: 10 }}
            className="group relative overflow-hidden rounded-2xl bg-[#141416] text-left ring-1 ring-white/10 transition-shadow hover:shadow-[0_20px_60px_rgba(0,0,0,0.7)] hover:ring-2 hover:ring-empire">
            <div className="relative">
              <HoverThumb reel={x.r} sound className="aspect-[9/16] w-full" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
              <span className="absolute right-2 top-2 origin-top-right scale-75"><NetIcon n={x.r.net} /></span>
              <p className={`${display} absolute bottom-1.5 left-2 text-[15px] tabular-nums text-white sm:text-xl lg:text-[15px]`}>{fmtViews(x.r.views)}<span className="ml-1 hidden text-[11px] font-normal tracking-normal text-neutral-300 sm:inline lg:text-[9px]">vues</span></p>
            </div>
            <p className="flex min-w-0 items-center gap-1.5 px-2 py-1.5 text-[10.5px] text-neutral-300 sm:px-2.5 sm:py-2 sm:text-[12px] lg:px-2 lg:text-[10.5px]"><Avatar src={x.c.photo} name={x.c.handle} size="h-5 w-5" /><span className="truncate">@{x.c.handle}</span></p>
          </motion.button>
        ) : <div key={i} className="aspect-[9/16] animate-pulse rounded-2xl bg-white/[0.05]" style={{ animationDelay: `${i * 90}ms` }} />)}
      </div>
      <button type="button" onClick={() => setPaste(true)} className="text-xs font-semibold text-neutral-500 hover:text-white">Ou colle le lien d’un autre reel</button>
    </div>
  )
}

/** Ce que dit le reel, ligne par ligne, avec le temps : ce qu'Empire reprend avec tes mots. */
function TranscriptPanel({ reel, title, note, maxH = 'max-h-72' }: { reel: Reel; title: string; note: string; maxH?: string }) {
  const t = useTranscript(reel.url)
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111113]">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <Thumb src={reel.thumb} className="aspect-[9/16] w-8 shrink-0 rounded-md" />
        <p className="min-w-0 flex-1 text-sm font-semibold">{title}</p>
        {t.lines.length > 0 && <span className="shrink-0 text-xs text-neutral-500">{t.lines.length} phrases</span>}
      </div>
      <div className={`${maxH} space-y-1 overflow-y-auto p-4`}>
        {t.loading ? (
          <div className="space-y-2">{[90, 70, 82, 60].map((w, i) => <div key={i} className="h-4 animate-pulse rounded bg-white/[0.06]" style={{ width: `${w}%` }} />)}<p className="pt-1 text-xs text-neutral-500">Empire écoute le reel…</p></div>
        ) : t.lines.length ? t.lines.map((l, i) => (
          <motion.p key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }} className="flex gap-3 text-[15px] leading-snug">
            <span className="w-9 shrink-0 pt-0.5 text-right font-mono text-[11px] tabular-nums text-neutral-500">{mmss(l.start)}</span><span className="text-neutral-100">{l.text}</span>
          </motion.p>
        )) : <p className="text-sm text-neutral-400">Ce reel n’a pas de paroles : Empire recopie son montage et le texte à l’écran.</p>}
      </div>
      <p className="flex items-center gap-2 border-t border-empire/30 bg-empire/[0.08] px-4 py-3 text-sm text-neutral-200"><Check className="h-4 w-4 shrink-0 text-empire" strokeWidth={3} />{note}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 1. Refaire un reel viral                                                 */
/* ------------------------------------------------------------------ */

type CopyMode = 'remake' | 'clone' | 'react' | 'illustrate'

/** Un reel choisi ailleurs sur la page (le reel d'un concurrent, à côté d'une scène) : l'outil s'ouvre directement dessus. */
let seededReel: Reel | null = null
export function seedReel(r: Reel | null) { seededReel = r }
/** Ouvre un autre outil avec ce reel (depuis un outil déjà ouvert). La page écoute cet événement. */
export const OPEN_TOOL_EVENT = 'empire-v5-open-tool'
function takeSeed(): Reel | null { const r = seededReel; seededReel = null; return r }

/** Ce que fait « Copier ce reel », en trois temps qui s'allument l'un après l'autre. */
function RemakeFlow({ reel }: { reel: Reel }) {
  const t = useLoopStep(3, 1600, reel.url)
  const steps = [
    { t: 'On extrait ce qu’il dit', d: 'Son texte, mot pour mot. Empire le réécrit avec tes mots et ton offre.' },
    { t: 'On recopie son montage', d: 'Ses coupes, ses textes à l’écran, son rythme, plan par plan.' },
    { t: 'Tu filmes, Empire monte', d: 'Tu lis ton texte face caméra. Empire pose ta vidéo sur son montage.' },
  ]
  return (
    <ol className="relative space-y-1">
      <span className="absolute bottom-4 left-[15px] top-4 w-px bg-white/10" />
      <motion.span className="absolute left-[15px] top-4 w-px bg-empire" animate={{ height: `${(Math.min(t, 2) / 2) * 100}%` }} transition={{ duration: 0.6, ease }} style={{ maxHeight: 'calc(100% - 2rem)' }} />
      {steps.map((x, i) => {
        const on = i <= t
        return (
          <li key={x.t} className="relative flex gap-3 rounded-xl p-2 transition" style={{ background: i === t ? 'rgba(218,252,104,0.06)' : 'transparent' }}>
            <span className={`relative z-10 flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${on ? 'bg-empire text-black' : 'bg-[#1a1a1c] text-neutral-500 ring-1 ring-white/10'}`}>{i < t ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}</span>
            <span className="pt-1"><span className={`block text-sm font-semibold transition ${on ? 'text-white' : 'text-neutral-500'}`}>{x.t}</span><span className="text-sm text-neutral-400">{x.d}</span></span>
          </li>
        )
      })}
    </ol>
  )
}

/** Illustrer ce reel : on garde sa vidéo, on pose ton hook en haut. Tu écris le hook, Empire crée le reel illustré. */
function IllustrateStudio({ reel }: { reel: Reel }) {
  const [hook, setHook] = useState(() => firstSentence(reel.caption, 70) || 'Ce que personne ne te dit sur ce sujet')
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[240px_1fr]">
      <div className="relative mx-auto aspect-[9/16] w-52 overflow-hidden rounded-2xl ring-1 ring-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.55)] sm:w-full">
        <ReelVideo reel={reel} sound className="h-full w-full" />
        <motion.p key={hook} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="pointer-events-none absolute inset-x-3 top-[14%] rounded-md bg-white px-2 py-1.5 text-center text-[13px] font-black leading-tight text-black shadow-lg">{hook || 'Ton hook ici'}</motion.p>
      </div>
      <div className="space-y-4">
        <div>
          <p className="text-sm text-neutral-400">Ton hook, posé en haut de sa vidéo</p>
          <textarea value={hook} onChange={(e) => setHook(e.target.value.slice(0, 90))} rows={2}
            className="mt-1.5 w-full resize-none rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-lg font-semibold text-white focus:border-empire/60 focus:outline-none" />
        </div>
        <ul className="space-y-2.5 text-sm">
          {['Sa vidéo est gardée telle quelle, sans ta tête', 'Ton hook est gravé en haut, à la bonne taille', 'Ton post et ton lien partent en description'].map((t, i) => (
            <motion.li key={t} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.1 }} className="flex items-center gap-2.5 text-neutral-200">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-empire"><Check className="h-3 w-3 text-black" strokeWidth={3} /></span>{t}
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function CopyTool({ profile, pay, requestAccount }: ToolCtx) {
  const [reel, setReel] = useState<Reel | null>(takeSeed)
  const [mode, setMode] = useState<CopyMode>('remake')
  const clone = useClone(mode === 'clone' ? reel : null, profile, pay)
  // Compte illisible : on montre quand même les reels qui percent (ceux de l'exemple), jamais un formulaire à la place.
  const compAny = useCompetitors()
  const noReels = !profile && !compAny.loading && !compAny.list.length
  const cta = !reel ? null : mode === 'react' ? { text: 'Filmer ma réaction', onClick: pay } : mode === 'clone' ? clone.cta : mode === 'illustrate' ? { text: 'Créer mon reel illustré', onClick: pay } : { text: 'Voir mon script et filmer', onClick: pay }
  const tabs = [['remake', 'Copier'], ['clone', 'Cloner'], ['react', 'Réagir'], ['illustrate', 'Illustrer']] as const
  // Le titre dit toujours dans quel outil on est.
  const head = !reel ? { label: 'Refaire un reel viral', title: 'Choisis un reel qui perce.', promise: 'Les reels les plus vus chez tes concurrents. Passe la souris dessus pour le voir et l’écouter.' }
    : mode === 'clone' ? { label: 'Clone vidéo IA', title: 'Ton visage sur son reel.', promise: 'Empire met ton visage et ta voix sur son reel. Rien à filmer.' }
      : mode === 'react' ? { label: 'Réaction', title: 'Réagis à son reel.', promise: 'Son reel en haut, toi en bas, ton accroche au milieu.' }
        : mode === 'illustrate' ? { label: 'Reel illustré', title: 'Son reel, ton hook.', promise: 'On garde sa vidéo, tu poses ton hook en haut. Rien à filmer.' }
          : { label: 'Refaire un reel viral', title: 'Copie son reel avec tes mots.', promise: 'Son texte, son montage, plan par plan. Tu lis ton texte, Empire monte.' }
  return (
    <ToolFrame label={head.label} title={head.title} promise={head.promise} cta={cta}>
      {clone.input}
      {noReels ? <NeedAccount requestAccount={requestAccount} why="Empire trouve les reels qui percent chez tes concurrents, à partir de ton compte." /> : !reel ? (
        <CompetitorReelPicker onPick={(r) => { setReel(r); setMode('remake') }} />
      ) : (
        <>
          <div className="relative grid grid-cols-4 gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1" role="tablist">
            {tabs.map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
                className={`relative rounded-xl px-2 py-2.5 text-xs font-semibold transition sm:text-sm ${mode === k ? 'text-black' : 'text-neutral-400 hover:text-white'}`}>
                {mode === k && <motion.span layoutId="copy-tab" className="absolute inset-0 rounded-xl bg-empire" transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }} />}
                <span className="relative">{l}</span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={mode} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease }} className="space-y-5">
              {mode === 'remake' && (
                <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:justify-center sm:gap-10">
                  <div className="flex flex-col items-center gap-3">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-neutral-400">Son reel</p>
                    <div className="relative aspect-[9/16] w-[220px] overflow-hidden rounded-2xl ring-1 ring-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
                      <ReelVideo reel={reel} sound className="h-full w-full" />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                      <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-black/60 py-0.5 pl-0.5 pr-2 text-[11px] font-semibold backdrop-blur">{reel.authorPhoto ? <Avatar src={reel.authorPhoto} name={reel.author || '?'} size="h-5 w-5" /> : null}@{cleanAuthor(reel.author) || 'son compte'}</span>
                      <p className={`${display} absolute bottom-2 left-3 text-2xl tabular-nums`}>{fmtViews(reel.views)}<span className="ml-1 text-xs font-normal tracking-normal text-neutral-300">vues</span></p>
                    </div>
                    <button type="button" onClick={() => setReel(null)} className="text-xs font-semibold text-neutral-500 hover:text-white">Changer de reel</button>
                  </div>
                  <div className="hidden self-center sm:block"><motion.span animate={{ x: [0, 6, 0] }} transition={{ duration: 1.4, repeat: Infinity }} className="flex h-10 w-10 items-center justify-center rounded-full bg-empire text-black"><ArrowRight className="h-5 w-5" /></motion.span></div>
                  <RemakeFilm reel={reel} profile={profile} />
                </div>
              )}
              {mode === 'clone' && clone.body}
              {mode === 'react' && <ReactStudio key={reel.url} reel={reel} profile={profile} />}
              {mode === 'illustrate' && <IllustrateStudio key={reel.url} reel={reel} />}
            </motion.div>
          </AnimatePresence>
        </>
      )}
    </ToolFrame>
  )
}

/**
 * « Copier » en une image (Kevin, 11 décembre 2026) : son reel à gauche, toi à droite en train de filmer,
 * le prompteur en haut comme dans l'app Empire. Le prompteur fait défiler ce qu'il dit (ou sa légende s'il ne parle pas).
 */
function RemakeFilm({ reel, profile }: { reel: Reel; profile: Profile | null }) {
  const t = useTranscript(reel.url)
  const fromCaption = (reel.caption || '').split(/(?<=[.!?…])\s+|\n+/).map((x) => x.trim()).filter((x) => x.length > 8)
  const lines = (t.lines.length ? t.lines.map((l) => l.text) : fromCaption).slice(0, 12)
  const shown = lines.length ? lines : ['Ton texte, écrit par Empire à partir de son reel.', 'Tu le lis face caméra.', 'Empire pose ta vidéo sur son montage.']
  const [i, setI] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % shown.length), 2200)
    return () => clearInterval(id)
  }, [shown.length])
  const [sec, setSec] = useState(0)
  useEffect(() => { const id = setInterval(() => setSec((x) => (x + 1) % 60), 1000); return () => clearInterval(id) }, [])
  const photo = profile?.photo || '/founders/kevin-ig.jpg'
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-empire">Toi, avec ton texte</p>
      <div className="relative aspect-[9/16] w-[220px] overflow-hidden rounded-2xl ring-2 ring-empire/60 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
        <Thumb src={photo} className="h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/40" />
        {/* Le prompteur, en haut, près de l'objectif : la phrase en cours en blanc, la suivante en gris. */}
        <div className="absolute inset-x-2 top-2 h-[86px] overflow-hidden rounded-xl bg-black/75 px-2.5 py-2 backdrop-blur">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={i} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -24, opacity: 0 }} transition={{ duration: 0.45, ease }} className="space-y-1">
              <p className="line-clamp-2 text-[12.5px] font-semibold leading-snug text-white">{shown[i]}</p>
              <p className="line-clamp-2 text-[11px] leading-snug text-neutral-500">{shown[(i + 1) % shown.length]}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <span className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white">
          <motion.span className="h-2 w-2 rounded-full bg-red-500" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1, repeat: Infinity }} />0:{String(sec).padStart(2, '0')}
        </span>
      </div>
      <div className="flex flex-wrap justify-center gap-1.5 text-[11px] font-semibold">
        {['Son montage', 'Ses textes à l’écran', 'Son rythme'].map((x) => <span key={x} className="flex items-center gap-1 rounded-full bg-empire/15 px-2 py-0.5 text-empire"><Check className="h-3 w-3" strokeWidth={3} />{x}</span>)}
      </div>
    </div>
  )
}

/** Ce que fait « Le refaire », en trois étapes qu'on voit : son texte, son montage, ta vidéo. */
function RemakeSteps({ reel }: { reel: Reel }) {
  const steps = [
    { t: 'On extrait ce qu’il dit', d: 'Le texte du reel, mot pour mot, juste en dessous.' },
    { t: 'On recopie son montage', d: 'Ses coupes, ses textes à l’écran, son rythme, plan par plan.' },
    { t: 'Tu filmes, Empire monte', d: 'Tu lis ton texte, Empire pose ta vidéo sur son montage.' },
  ]
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {steps.map((x, i) => (
        <motion.div key={x.t} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.12, ease }}
          className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111113] p-4">
          {i === 1 && (
            <div className="absolute inset-y-0 right-0 flex w-16 flex-col gap-1 p-2 opacity-60" aria-hidden>
              {[0, 1, 2, 3].map((k) => (
                <motion.div key={k} className="relative flex-1 overflow-hidden rounded bg-white/10" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.6, repeat: Infinity, delay: k * 0.4 }}>
                  <Thumb src={reel.thumb} className="h-full w-full opacity-70" />
                </motion.div>
              ))}
            </div>
          )}
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-empire text-xs font-bold text-black">{i + 1}</span>
          <p className="mt-3 pr-14 text-sm font-semibold">{x.t}</p>
          <p className="mt-1 pr-14 text-sm text-neutral-400">{x.d}</p>
        </motion.div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 2. Clone vidéo IA                                                    */
/* ------------------------------------------------------------------ */

/** Le clone, à partir d'un reel choisi : son reel (avec le son), ta photo (celle du profil d'office), et le bouton qui mène au paiement. */
function useClone(reel: Reel | null, profile: Profile | null, pay: () => void) {
  const [file, pick] = useLocalFile()
  const inputRef = useRef<HTMLInputElement>(null)
  const photo = file?.url || profile?.photo || null
  const cta = !reel ? null
    : !photo ? { text: 'Choisir ma photo', onClick: () => inputRef.current?.click() }
      : { text: 'Mettre mon visage sur son reel', onClick: pay }
  const input = <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
  const body = !reel ? null : (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-center sm:gap-8">
      <div className="relative aspect-[9/16] w-48 overflow-hidden rounded-2xl ring-1 ring-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.5)] sm:w-60">
        <ReelVideo reel={reel} sound className="h-full w-full" />
        <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold">{reel.author ? `@${cleanAuthor(reel.author)}` : 'Son reel'}</span>
        <span className="pointer-events-none absolute bottom-2 left-2 text-sm font-semibold tabular-nums drop-shadow">{fmtViews(reel.views)} vues</span>
      </div>
      <motion.div animate={{ x: [0, 8, 0] }} transition={{ duration: 1.4, repeat: Infinity }} className="rotate-90 sm:rotate-0"><ArrowRight className="h-7 w-7 text-empire" /></motion.div>
      <div className="relative aspect-[9/16] w-48 overflow-hidden rounded-2xl ring-2 ring-empire shadow-[0_0_60px_rgba(218,252,104,0.25)] sm:w-60">
        <ReelVideo reel={reel} className="h-full w-full blur-[2px] brightness-75" />
        <motion.div className="absolute inset-x-0 h-20 bg-gradient-to-b from-transparent via-empire/30 to-transparent" animate={{ top: ['-20%', '100%'] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }} />
        <button type="button" onClick={() => inputRef.current?.click()} className="group absolute inset-0 flex flex-col items-center justify-center gap-2">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <motion.img src={photo} alt="" animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2, repeat: Infinity }} className="h-24 w-24 max-w-none rounded-full object-cover ring-4 ring-empire shadow-[0_0_40px_rgba(218,252,104,0.5)]" />
          ) : <span className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-white/40 bg-black/40 text-neutral-200"><Upload className="h-6 w-6" /></span>}
          <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur group-hover:bg-black/80">{photo ? 'Ton visage · changer' : 'Choisis une photo de toi'}</span>
        </button>
        <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-empire px-2 py-0.5 text-[10px] font-bold text-black">Ton clone</span>
      </div>
    </div>
  )
  return { cta, body, input }
}

function CloneTool({ profile, pay, requestAccount }: ToolCtx) {
  const [reel, setReel] = useState<Reel | null>(takeSeed)
  const c = useClone(reel, profile, pay)
  const compAny = useCompetitors()
  const noReels = !profile && !compAny.loading && !compAny.list.length
  return (
    <ToolFrame label="Clone vidéo IA" title={reel ? 'Ton visage sur son reel.' : 'Choisis le reel à cloner.'} promise="Empire met ton visage et ta voix sur le reel qui perce chez ton concurrent. Rien à filmer." cta={c.cta}>
      {c.input}
      {noReels ? <NeedAccount requestAccount={requestAccount} why="Empire te propose les reels qui percent chez tes concurrents, à partir de ton compte." /> : !reel ? (
        <div className="space-y-3">
          <p className="text-sm text-neutral-400">Choisis le reel à cloner. Passe la souris dessus pour le voir.</p>
          <CompetitorReelPicker onPick={setReel} maxDurationS={180} />
        </div>
      ) : (
        <>
          {c.body}
          <div className="flex justify-center"><button type="button" onClick={() => setReel(null)} className="text-xs font-semibold text-neutral-500 hover:text-white">Choisir un autre reel</button></div>
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 3. Formats qui percent                                                     */
/* ------------------------------------------------------------------ */

type GlobeItem = { id: string; thumb: string; views: number; caption?: string; author?: string; mine?: boolean }

const ease = [0.22, 1, 0.36, 1] as const
const rad = (d: number) => (d * Math.PI) / 180
const LATS = [-34, -12, 10, 30]

/** Une vignette sur le globe : sa position suit l'angle de rotation, plus petite et plus pâle quand elle passe derrière. */
function GlobeNode({ item, i, n, angle, R, picked, onClick, readOnly }: {
  item: GlobeItem; i: number; n: number; angle: MotionValue<number>; R: number; picked: boolean
  onClick: (el: HTMLElement) => void; readOnly?: boolean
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
  const style = { x, y, scale, opacity, zIndex, rotateY }
  const cls = `absolute left-1/2 top-1/2 -ml-9 -mt-16 w-[72px] overflow-hidden rounded-xl border-2 shadow-[0_10px_30px_rgba(0,0,0,0.5)] sm:-ml-10 sm:-mt-[72px] sm:w-20 ${picked ? 'border-empire' : readOnly ? 'border-white/10' : 'border-white/10 hover:border-white/50'}`
  const inner = (
    <>
      <Thumb src={item.thumb} className="aspect-[9/16] w-full" />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1 pb-1 pt-3 text-[9px] font-semibold tabular-nums text-white">{fmtViews(item.views)}</span>
      {picked && <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-empire"><Check className="h-2.5 w-2.5 text-black" strokeWidth={3} /></span>}
    </>
  )
  if (readOnly) return <motion.div data-globe data-id={item.id} aria-hidden style={style} className={cls}>{inner}</motion.div>
  return (
    <motion.button
      type="button" data-globe data-id={item.id} data-picked={picked ? '1' : undefined} data-mine={item.mine ? '1' : undefined}
      onClick={(e) => onClick(e.currentTarget)}
      aria-label={`Choisir ce reel, ${fmtViews(item.views)} vues`}
      style={style}
      className={cls}
    >
      {inner}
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
function ReelGlobe({ items, picked = [], onPick, demo = false, readOnly = false }: { items: GlobeItem[]; picked?: string[]; onPick?: (it: GlobeItem, el: HTMLElement) => void; demo?: boolean; readOnly?: boolean }) {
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
    if (readOnly || !demo || reduced || demoDone.current || items.length < 4) return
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
      if (it && alive.current) onPickRef.current?.(it, best)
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
        <GlobeNode key={it.id} item={it} i={i} n={items.length} angle={angle} R={R} picked={picked.includes(it.id)} readOnly={readOnly} onClick={(el) => onPick?.(it, el)} />
      )) : (
        <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-neutral-400"><Loader2 className="h-4 w-4 animate-spin" /> On va chercher les reels qui percent…</div>
      )}
      <AnimatePresence>{cursor !== 'off' && <FakeCursor key="cur" x={cx} y={cy} press={cursor === 'press'} />}</AnimatePresence>
    </div>
  )
}

/** La vidéo d'exemple d'un format : chargée seulement quand elle est à l'écran. */
/** Un compteur qui monte jusqu'à `to` quand il arrive à l'écran. */
function RemakeCount({ to, ms = 1300 }: { to: number; ms?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const still = useReducedMotion()
  const [v, setV] = useState(0)
  useEffect(() => {
    if (still) { setV(to); return }
    if (!inView) return
    const c = animate(0, to, { duration: ms / 1000, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(Math.round(x)) })
    return () => c.stop()
  }, [inView, to, ms, still])
  return <span ref={ref} className="tabular-nums">{fmtViews(v)}</span>
}

type RemakeKey = 'classement' | 'devine' | 'pourcontre' | 'questions'
type Remake = {
  key: RemakeKey
  /** Le format mesuré sur Empire qui sert à l'estimation. Devine et Pour ou contre sont des classements dans l'app. */
  lift: FormatKey
  name: string
  how: string
  title: (topic: string, src: ProfilePost) => string
  script: (topic: string, src: ProfilePost) => string[]
}

/** Les formats d'Empire dans lesquels sa meilleure vidéo est refaite. Les titres partent de son sujet, ou de ses vraies vues. */
const REMAKES: Remake[] = [
  {
    key: 'classement', lift: 'classement', name: 'Top du pire au meilleur', how: 'Tu classes de S à D, une phrase par élément.',
    title: (t) => `${t}, mon classement`,
    script: (t) => [`Le titre à l’écran : « ${t}, mon classement »`, 'Les 6 éléments à classer, chacun avec son image, trouvés par Empire', 'Ce que tu dis sur chacun, en une phrase', 'Le S gardé pour la fin : c’est lui qu’on commente'],
  },
  {
    key: 'devine', lift: 'classement', name: 'Quiz flouté', how: 'L’image est floue, on devine, elle devient nette.',
    title: (_t, s) => `Devine laquelle a fait ${fmtViews(s.views)} vues`,
    script: (_t, s) => [`Le titre à l’écran : « Devine laquelle a fait ${fmtViews(s.views)} vues »`, '4 de tes vidéos, floutées, côte à côte', 'Tu laisses deviner 2 secondes, puis la bonne devient nette', 'Pourquoi c’est elle, en une phrase, et ton mot à commenter'],
  },
  {
    key: 'pourcontre', lift: 'classement', name: 'Pour ou contre', how: 'Chaque élément part à gauche ou à droite.',
    title: (t) => `${t}, pour ou contre ?`,
    script: (t) => [`Le titre à l’écran : « ${t}, pour ou contre ? »`, '5 éléments, chacun avec son image', 'Pour chacun : à gauche ou à droite, et pourquoi en une phrase', 'Celui qui divise gardé pour la fin'],
  },
  {
    key: 'questions', lift: 'questions', name: 'Questions', how: 'Une question à l’écran, ta réponse face caméra.',
    title: (t) => `Tu fais comment pour ${t.toLowerCase().replace(/[.?!…]+$/, '')} ?`,
    script: (t) => [`La question à l’écran : « Tu fais comment pour ${t.toLowerCase().replace(/[.?!…]+$/, '')} ? »`, 'Ta réponse courte, face caméra', 'La question suivante, puis ta réponse', 'La fin qui fait poser d’autres questions en commentaire'],
  },
]

/** Les couleurs et les libellés des rendus d'Empire (server.cjs : renderTierListPng, renderBlurRevealPng, columnRankLayout). */
const APP_TIERS: [string, string][] = [['S', '#FF7F7F'], ['A', '#FFBF7F'], ['B', '#FFDF7F'], ['C', '#FFFF7F'], ['D', '#BFFF7F']]
const APP_YELLOW = '#FCD34D'
const shadowTxt = { textShadow: '0 2px 6px rgba(0,0,0,0.85)' }

/**
 * Sa vidéo refaite dans un format, dessinée comme le montage d'Empire la sort :
 * classement (visage en haut, tableau S→D dessous, « QUEL TIER ? »), devine (visage plein cadre, grille floutée,
 * liseré jaune sur celui qu'on révèle), pour ou contre (colonnes qui flottent sur le visage), questions (sticker Instagram).
 */
function RemakePhone({ k, src, others, title, items = [], face }: { k: RemakeKey; src: ProfilePost; others: ProfilePost[]; title: string; items?: string[]; face?: string | null }) {
  const cam = face || src.thumb
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '60px' })
  const still = useReducedMotion()
  const [t, setT] = useState(still ? 9 : 0)
  useEffect(() => {
    if (still || !inView) return
    setT(0)
    const id = setInterval(() => setT((x) => (x >= 6 ? 0 : x + 1)), 1000)
    return () => clearInterval(id)
  }, [k, inView, still])
  const pics = useMemo(() => { const p = [src, ...others]; while (p.length < 6) p.push(src); return p }, [src, others])
  const names = items.length ? items : ['Élément 1', 'Élément 2', 'Élément 3', 'Élément 4']
  const faceImg = <Thumb src={cam} className="absolute inset-0 h-full w-full object-[center_22%]" />

  let body: ReactNode = null
  if (k === 'classement') {
    const placed = Math.min(names.length, Math.max(0, t))
    const cur = names[Math.min(placed, names.length - 1)]
    const rowOf = (i: number) => [0, 1, 0, 2, 3][i] ?? 3
    body = (
      <>
        <div className="absolute inset-x-0 top-0 h-[38%] overflow-hidden">{faceImg}</div>
        <div className="absolute inset-x-0 bottom-0 top-[38%] flex flex-col bg-[#121214] px-[3.5cqw] pb-[3cqw] pt-[4cqw]">
          <p className="line-clamp-2 text-center text-[6.2cqw] font-extrabold leading-[1.08] text-white">{title}</p>
          <div className="mt-[2.5cqw] flex flex-1 flex-col gap-[1.3cqw]">
            {APP_TIERS.map(([l, c], r) => (
              <div key={l} className="flex min-h-0 flex-1 overflow-hidden rounded-[1.5cqw] bg-[#212125]">
                <span className="flex w-[11cqw] shrink-0 items-center justify-center text-[6cqw] font-black text-[#111]" style={{ background: c }}>{l}</span>
                <div className="flex min-w-0 items-center gap-[1.2cqw] px-[1.2cqw]">
                  {names.slice(0, placed).map((n, i) => rowOf(i) === r && (
                    <motion.span key={n} initial={still ? false : { scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.45 }} className="relative block aspect-square h-[11cqw] shrink-0 overflow-hidden rounded-[1.2cqw] bg-[#2b2b30] ring-1 ring-white/15">
                      <Thumb src={pics[(i + 1) % pics.length].thumb} className="h-full w-full" />
                      <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-[0.5cqw] text-center text-[2.4cqw] font-bold text-white">{n}</span>
                    </motion.span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-[2cqw] flex h-[17cqw] justify-center">
            <AnimatePresence mode="wait">
              {placed < names.length && (
                <motion.div key={cur} initial={still ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}
                  className="flex items-center gap-[2cqw] rounded-[2.5cqw] bg-[#212125] p-[1.6cqw] pr-[3cqw]">
                  <span className="block aspect-square h-[13cqw] overflow-hidden rounded-[1.6cqw]" style={{ outline: `2px solid ${APP_YELLOW}` }}><Thumb src={pics[(placed + 1) % pics.length].thumb} className="h-full w-full" /></span>
                  <span className="min-w-0"><span className="block text-[3.2cqw] font-extrabold uppercase" style={{ color: APP_YELLOW }}>Quel tier ?</span><span className="block max-w-[40cqw] truncate text-[4.6cqw] font-extrabold text-white">{cur}</span></span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </>
    )
  } else if (k === 'devine') {
    const open = Math.max(-1, Math.min(3, t - 1))
    body = (
      <>
        {faceImg}
        <p className="absolute inset-x-[5cqw] top-[11%] line-clamp-2 text-center text-[6.4cqw] font-extrabold leading-[1.1] text-white" style={shadowTxt}>{title}</p>
        <div style={{ x: '-50%' } as never} className="absolute left-1/2 top-[19%] grid w-[50%] -translate-x-1/2 grid-cols-2 gap-x-[3cqw] gap-y-[0.5cqw]">
          {[0, 1, 2, 3].map((i) => {
            const on = i <= open
            const last = i === open
            return (
              <div key={i}>
                <div className="relative aspect-square overflow-hidden rounded-[22%] bg-[#141416] shadow-[0_6px_18px_rgba(0,0,0,0.7)]" style={last ? { outline: `2px solid ${APP_YELLOW}`, outlineOffset: '-2px' } : undefined}>
                  <Thumb src={pics[(i + 1) % pics.length].thumb} className={`h-full w-full transition-[filter] duration-700 ${on ? '' : 'scale-110 blur-[6px] saturate-[0.8]'}`} />
                </div>
                <p className={`mt-[0.8cqw] h-[4.6cqw] truncate text-center text-[3.4cqw] font-semibold ${on ? 'text-white' : 'text-transparent'}`} style={on ? shadowTxt : undefined}>{names[i]}</p>
              </div>
            )
          })}
        </div>
      </>
    )
  } else if (k === 'pourcontre') {
    const cols: [string, string][] = [['Contre', '#F87171'], ['Pour', '#34D399']]
    const shown = Math.max(0, Math.min(names.length, t))
    body = (
      <>
        {faceImg}
        <div className="absolute inset-x-[6cqw] top-[13%] grid grid-cols-2 gap-[2cqw]">
          {cols.map(([l, c], ci) => (
            <div key={l}>
              <p className="rounded-[2cqw] py-[1.2cqw] text-center text-[5cqw] font-extrabold text-[#111] shadow-[0_4px_14px_rgba(0,0,0,0.5)]" style={{ background: c }}>{l}</p>
              <div className="mt-[2cqw] flex flex-col items-center gap-[1.5cqw]">
                {names.slice(0, shown).map((n, i) => (i % 2 === (ci === 1 ? 0 : 1)) && (
                  <motion.div key={n} initial={still ? false : { y: -14, opacity: 0, scale: 0.7 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: 'spring', bounce: 0.45 }} className="w-[21cqw]">
                    <span className="relative block aspect-square overflow-hidden rounded-[18%] bg-[#141416] shadow-[0_6px_16px_rgba(0,0,0,0.65)]"><Thumb src={pics[(i + 1) % pics.length].thumb} className="h-full w-full" /></span>
                    <p className="mt-[0.6cqw] line-clamp-2 text-center text-[2.8cqw] font-bold leading-tight text-white" style={shadowTxt}>{n}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </>
    )
  } else {
    body = (
      <>
        {faceImg}
        <motion.div key={title} initial={still ? false : { y: -16, opacity: 0, scale: 0.9 }} animate={inView ? { y: 0, opacity: 1, scale: 1 } : undefined} transition={{ duration: 0.5, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-x-[10cqw] top-[13%] overflow-hidden rounded-[3cqw] shadow-[0_6px_20px_rgba(0,0,0,0.45)]">
          <p className="bg-[#262626] py-[1.6cqw] text-center text-[3.6cqw] font-semibold text-white">Posez-moi une question</p>
          <p className="bg-white px-[3cqw] py-[2.4cqw] text-center text-[4.6cqw] font-extrabold leading-[1.15] text-black">{/\?\s*$/.test(title) ? title : `${title} ?`}</p>
        </motion.div>
      </>
    )
  }

  return (
    <div ref={ref} className="relative aspect-[9/16] w-full overflow-hidden rounded-xl bg-[#111113] ring-1 ring-white/10 [container-type:inline-size]">
      {body}
    </div>
  )
}

/** Ses concurrents trouvés tout seuls, et ce qui perce chez eux : le premier en clair, le reste à débloquer. */
function CompetitorTopics({ list, loading, example, remakeName, pay }: { list: AutoCompetitor[]; loading: boolean; example: boolean; remakeName: string; pay: () => void }) {
  const comp = useCompetitors()
  if (comp.needNiche && comp.askNiche && !list.length) return <NicheAsk onAsk={comp.askNiche} />
  if (!loading && !list.length) return null
  const first = list[0]
  const rest = list.slice(1)
  const hook = first ? firstSentence(first.best.caption, 110) : ''
  return (
    <div className="space-y-3">
      <SectionTitle sub={example ? 'Les comptes qui percent sur son sujet ce mois-ci.' : 'Les comptes qui percent sur ton sujet ce mois-ci.'}>
        Ce qui perce chez {example ? 'ses' : 'tes'} concurrents
      </SectionTitle>
      {loading && !list.length ? <Loading>On cherche des comptes comme toi…</Loading> : (
        <>
          <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {list.map((c, i) => (
              <motion.div key={c.handle} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.07 }} className="w-24 shrink-0">
                <div className="relative">
                  <Thumb src={c.best.thumb} className="aspect-[9/16] w-24 rounded-xl" />
                  <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">{fmtViews(c.best.views)}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Avatar src={c.photo} name={c.handle} size="h-5 w-5" />
                  <span className="truncate text-[11px] text-neutral-300">@{c.handle}</span>
                </div>
              </motion.div>
            ))}
          </div>
          {first && hook && (
            <div className={`${card} flex items-start gap-3 p-4`}>
              <p className="text-sm text-neutral-300">
                <span className="font-semibold text-white">Sujet n°1 chez @{first.handle}</span> ({fmtViews(first.best.views)} vues) : « {hook} ».{' '}
                Empire le refait en <span className="font-semibold text-white">{remakeName}</span>, avec {example ? 'son' : 'ton'} avis.
              </p>
            </div>
          )}
          {rest.length > 0 && (
            <Locked compact line={`Les ${rest.length} autres sujets qui percent chez eux, refaits dans tes formats`} cta="Débloquer" onPay={pay}>
              <Placeholder lines={rest.map((c) => `@${c.handle} · ${fmtViews(c.best.views)} vues`)} />
            </Locked>
          )}
        </>
      )}
    </div>
  )
}

type AiRemake = { format: string; title: string; items: string[]; hook: string }
const remakesMem = new Map<string, Promise<AiRemake[]>>()
/** Le reel d'un concurrent refait par Empire dans les 4 formats (titres et éléments écrits par le modèle). */
function useReelRemakes(url: string | null, niche: string) {
  const [st, setSt] = useState<{ key: string; list: AiRemake[]; loading: boolean }>({ key: '', list: [], loading: false })
  const key = url ? `${url}|${niche}` : ''
  useEffect(() => {
    if (!url) return
    let alive = true
    const kept = cacheGet<AiRemake[]>(`remakes:${key}`, 24 * 3600 * 1000)
    if (kept?.length) { setSt({ key, list: kept, loading: false }); return }
    setSt({ key, list: [], loading: true })
    let pr = remakesMem.get(key)
    if (!pr) {
      pr = fetch(`/api/maquette/remakes?url=${encodeURIComponent(url)}${niche ? `&niche=${encodeURIComponent(niche)}` : ''}`)
        .then((r) => r.json()).then((j) => (Array.isArray(j?.remakes) ? (j.remakes as AiRemake[]) : [])).catch(() => [])
      remakesMem.set(key, pr)
    }
    pr.then((list) => { if (list.length) cacheSet(`remakes:${key}`, list); if (alive) setSt({ key, list, loading: false }) })
    return () => { alive = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return st.key === key ? st : { key, list: [] as AiRemake[], loading: !!url }
}

function FormatsTool({ profile, pay, requestAccount }: ToolCtx) {
  const comp = useCompetitors()
  // Par défaut : le reel le plus vu de ses concurrents, refait dans ses formats. Sinon, sa vidéo à lui.
  const compReels = comp.example ? [] : comp.list.flatMap((c) => c.reels.length ? c.reels : [c.best]).filter((r) => r.thumb && /^https?:/.test(r.url)).sort((a, b) => b.views - a.views)
  const topComp = compReels[0] || null
  const [from, setFrom] = useState<'comp' | 'mine' | null>(null)
  const ins = useInsight()
  const noPosts = !!profile && !profile.posts.length
  // Son compte s'il a des posts, sinon le compte de Kevin en exemple (dit tel quel).
  const base = profile && profile.posts.length ? profile : EXAMPLE_PROFILE
  const example = base.example === true
  const [selId, setSelId] = useState<string | null>(null)
  const [detail, setDetail] = useState(false)
  const [extra, setExtra] = useState<"react" | "illustrate" | null>(null)
  const [pickOpen, setPickOpen] = useState(false)
  const [askAccount, setAskAccount] = useState(false)
  const [fmt, setFmt] = useState<number | null>(null)
  const top = topPost(base)!
  const useComp = !example && !!topComp && (from === 'comp' || from === null)
  const niche = (comp.niche || ins.value?.niche || '').trim()
  const rr = useReelRemakes(useComp ? topComp!.url : null, niche)
  // Le post choisi dans le scan passe ici aussi ; en choisir un ici le refait (et le scan suit).
  const mine = base.posts.find((p) => p.id === (selId ?? (example ? null : ins.postId))) || top
  const src: ProfilePost = useComp ? { id: topComp!.url, thumb: topComp!.thumb, views: topComp!.views, caption: topComp!.caption, url: topComp!.url } : mine
  // Les titres et les éléments écrits par Empire pour CE post (règles de titre d'Idées), quand ils sont là.
  const aiFor = useComp ? (rr.list.length ? { remakes: rr.list } : null) : !example && ins.value && (ins.postId ?? top.id) === src.id ? ins.value : null
  const ai = (k: RemakeKey) => aiFor?.remakes.find((r) => r.format === k)
  const writing = useComp ? rr.loading : !example && ins.loading && !aiFor
  const face = profile?.photo || null
  const titleOf = (r: Remake) => ai(r.key)?.title || r.title(topic, src)
  const scriptOf = (r: Remake) => {
    const a = ai(r.key)
    if (!a) return r.script(topic, src)
    return [
      `Le titre à l’écran : « ${a.title} »`,
      `Ta première phrase : « ${a.hook} »`,
      r.key === 'questions' ? `Les objections à démonter : ${a.items.join(' · ')}` : `${r.key === 'devine' ? 'À deviner' : 'À classer'} : ${a.items.join(' · ')}, chacun avec son image`,
      'Ce que tu dis sur chacun, en une phrase',
      'La fin qui fait commenter, et ton mot-clé',
    ]
  }
  const topic = ideaLabel(firstSentence(src.caption, 80), 40) || 'Mon sujet'
  const others: ProfilePost[] = useComp ? compReels.slice(1, 5).map((r) => ({ id: r.url, thumb: r.thumb, views: r.views, caption: r.caption, url: r.url })) : base.posts.filter((p) => p.id !== src.id)
  const score = scoreFor(base)
  const unit = unitOf(base)
  const reac = usesReactions(base)
  const med = median(base.posts.map(score))
  const ratio = !useComp && med > 0 ? score(src) / med : 0

  const ests = useMemo(() => REMAKES.map((r) => estimateViews(base.posts, r.lift, captionFeatures(titleOf(r)))), [base, topic, src, aiFor]) // eslint-disable-line react-hooks/exhaustive-deps
  // Empire choisit : le format à la plus forte estimation chez lui (à égalité, le premier).
  const best = useMemo(() => {
    let bi = 0, bv = -1
    // Parti d'un reel de concurrent, seuls les deux classements sont montrés à côté de Réagir et Illustré.
    REMAKES.forEach((r, i) => { if (useComp && topComp && i > 1) return; const v = ests[i]?.high ?? FORMAT_LIFTS[r.lift].lift * 1e6; if (v > bv) { bv = v; bi = i } })
    return bi
  }, [ests, useComp, topComp])
  const cur = fmt ?? best
  const remake = REMAKES[cur]
  const script = scriptOf(remake)
  const you = example ? 'sa' : 'ta'

  return (
    <ToolFrame label="Formats qui percent" title={useComp ? 'Son reel qui perce, refait 4 fois avec toi.' : example ? 'Sa meilleure vidéo, refaite 4 fois.' : 'Ta meilleure vidéo, refaite 4 fois.'} promise={useComp ? 'Classement, devine, pour ou contre, questions : toi face caméra, 20 secondes chacun. Empire monte.' : 'Empire prend le post le plus vu et le refait dans les formats qui percent : classement, devine, pour ou contre, questions. Tu choisis, tu parles 20 secondes, Empire monte.'} cta={{ text: `Filmer « ${remake.name} »`, onClick: pay }}>
      {example && (
        <div className={`${card} space-y-3 p-4`}>
          <p className="text-sm text-neutral-300">
            {noPosts ? `On n’a pas trouvé de posts publics sur @${profile!.handle}. ` : ''}
            <span className="font-semibold text-white">Exemple sur le compte de Kevin</span>, fondateur d’Empire. Donne ton compte pour voir ta meilleure vidéo à toi.
          </p>
          {askAccount
            ? <NeedAccount requestAccount={requestAccount} why="On prend ton post le plus vu et on le refait dans les formats qui percent." />
            : <button type="button" onClick={() => setAskAccount(true)} className={btnGreen}>Voir sur mon compte <ArrowRight className="h-4 w-4" /></button>}
        </div>
      )}

      {useComp ? (
        <div className={`${card} flex items-center gap-3 p-2`}>
          <HoverThumb reel={topComp!} sound className="aspect-[9/16] w-9 shrink-0 overflow-hidden rounded-md" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-empire">Parti du reel le plus vu chez tes concurrents</p>
            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm"><span className="font-semibold tabular-nums"><RemakeCount to={topComp!.views} /> vues</span><span className="text-neutral-500">·</span>{topComp!.authorPhoto && <Avatar src={topComp!.authorPhoto} name={topComp!.author || '?'} size="h-4 w-4" />}<span className="truncate text-neutral-400">@{cleanAuthor(topComp!.author) || 'son compte'}</span></p>
          </div>
          <button type="button" onClick={() => setFrom('mine')} className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-semibold text-neutral-300 hover:text-white">Partir de ma vidéo</button>
        </div>
      ) : (
      <div className={`${card} flex gap-4 p-4`}>
        <Thumb src={src.thumb} className="aspect-[9/16] w-24 shrink-0 rounded-xl sm:w-28" />
        <div className="min-w-0 flex-1">
          {topComp && !example && <button type="button" onClick={() => setFrom('comp')} className="mb-2 block text-xs font-semibold text-empire underline-offset-4 hover:underline">← Partir du reel qui perce chez mes concurrents</button>}
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-empire">{src.id === top.id ? (reac ? `${example ? 'Sa' : 'Ta'} publication qui a le plus réagi` : `${example ? 'Sa' : 'Ta'} vidéo la plus vue`) : (reac ? 'La publication choisie' : 'La vidéo choisie')}</p>
          <p className={`${display} mt-1 text-3xl sm:text-4xl`}><RemakeCount to={score(src)} /> <span className="text-base font-normal tracking-normal text-neutral-400">{unit}</span></p>
          {ratio >= 1.5 && <p className="mt-1 text-sm text-neutral-400"><span className="font-semibold text-white">{ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1).replace('.', ',')}×</span> {you} médiane ({fmtViews(Math.round(med))} {unit})</p>}
          {firstSentence(src.caption, 120) && <p className="mt-2 line-clamp-3 text-sm text-neutral-300">« {firstSentence(src.caption, 120)} »</p>}
          {base.posts.length > 1 && (
            <button type="button" onClick={() => setPickOpen((o) => !o)} className="mt-3 text-xs font-semibold text-neutral-400 underline-offset-4 hover:text-white hover:underline">{pickOpen ? 'Fermer' : 'Partir d’une autre vidéo'}</button>
          )}
        </div>
      </div>
      )}
      {pickOpen && !useComp && <PostGrid posts={base.posts} selected={src.id} onPick={(p) => { setSelId(p.id); setPickOpen(false); setFmt(null); if (!example) ins.pick?.(p.id) }} />}

      <div className="space-y-3">
        <SectionTitle sub={writing ? `Empire écrit les titres à partir de ${useComp ? 'son reel' : 'ta vidéo'}…` : undefined}>Refaite dans les formats d’Empire</SectionTitle>
        <div className="mx-auto grid max-w-[600px] grid-cols-2 gap-3 sm:grid-cols-4">
          {/* Parti d'un reel de concurrent : Réagir et Reel illustré à côté de deux classements (Kevin, 11 décembre). */}
          {useComp && topComp && ([['react', 'Réaction', 'Son reel en haut, toi en bas.'], ['illustrate', 'Reel illustré', 'Son reel, ton hook. Rien à filmer.']] as const).map(([k, name, how], j) => (
            <motion.button key={k} type="button" onClick={() => setExtra(k)}
              initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: j * 0.09 }}
              className={`${card} relative flex flex-col p-2 pt-4 text-left transition hover:border-white/25`}>
              <div className="relative aspect-[9/16] w-full overflow-hidden rounded-xl bg-black">
                {k === 'react' ? (
                  <>
                    <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden"><Thumb src={topComp.thumb} className="h-full w-full" /></div>
                    <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden"><Thumb src={face || topComp.thumb} className="h-full w-full" /></div>
                    <span className="absolute inset-x-1.5 top-1/2 -translate-y-1/2 rounded bg-white px-1 py-0.5 text-center text-[8px] font-black leading-tight text-black">{cutTo(firstSentence(topComp.caption, 60) || 'Je réagis', 40)}</span>
                  </>
                ) : (
                  <>
                    <Thumb src={topComp.thumb} className="h-full w-full" />
                    <span className="absolute inset-x-1.5 top-[14%] rounded bg-white px-1 py-0.5 text-center text-[8px] font-black leading-tight text-black">{cutTo(firstSentence(topComp.caption, 60) || 'Ton hook', 40)}</span>
                  </>
                )}
              </div>
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">{name}</p>
              <p className="mt-0.5 line-clamp-2 text-[12.5px] font-semibold leading-snug">{how}</p>
            </motion.button>
          ))}
          {REMAKES.map((r, i) => {
            if (useComp && topComp && i > 1) return null
            const on = i === cur
            const e = ests[i]
            return (
              <motion.button key={`${r.key}-${src.id}`} type="button" onClick={() => { setFmt(i); setDetail(true) }} aria-pressed={on}
                initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: i * 0.09 }}
                className={`${card} relative flex flex-col p-2 pt-4 text-left transition ${on ? 'border-empire/70 bg-empire/[0.06]' : 'hover:border-white/25'}`}>
                {i === best && <span className="absolute -top-2.5 left-2 z-10 rounded-full bg-empire px-2 py-0.5 text-[10px] font-bold text-black">Le plus viral</span>}
                <div className={writing ? 'animate-pulse' : ''}><RemakePhone k={r.key} src={src} others={others} title={writing ? '…' : titleOf(r)} items={ai(r.key)?.items} face={face} /></div>
                <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">{r.name}</p>
                <p className="mt-0.5 line-clamp-2 text-[12.5px] font-semibold leading-snug">{writing ? <span className="text-neutral-500">Empire écrit le titre…</span> : titleOf(r)}</p>
                <p className="mt-1 whitespace-nowrap text-[11px] tabular-nums text-neutral-400">{e ? <><span className="font-semibold text-white">{fmtK(e.low)} à {fmtK(e.high)}</span> vues</> : r.how}</p>
              </motion.button>
            )
          })}
        </div>
        <p className="text-center text-[13px]"><span className="font-semibold text-empire">Empire choisit : {REMAKES[best].name}.</span> <span className="text-neutral-400">Le format qui fait le plus de vues chez {example ? 'lui' : 'toi'}. Touche un format pour voir son script.</span></p>
      </div>

      {/* Réagir ou illustrer son reel : le même studio que dans Refaire un reel viral, en fenêtre. */}
      <AnimatePresence>
      {extra && topComp && (
        <motion.div key="fmt-extra" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setExtra(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <motion.div onClick={(e) => e.stopPropagation()} initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={`${card} relative max-h-[90vh] w-full max-w-3xl space-y-4 overflow-y-auto bg-[#0f0f11] p-5`}>
            <button type="button" onClick={() => setExtra(null)} aria-label="Fermer" className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X className="h-4 w-4" /></button>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-empire">{extra === 'react' ? 'Réaction · son reel en haut, toi en bas' : 'Reel illustré · son reel, ton hook'}</p>
            {extra === 'react' ? <ReactStudio key={topComp.url} reel={topComp} profile={profile} /> : <IllustrateStudio key={topComp.url} reel={topComp} />}
            <button type="button" onClick={pay} className="w-full rounded-xl bg-empire px-4 py-3 text-sm font-semibold text-black hover:brightness-110">{extra === 'react' ? 'Filmer ma réaction' : 'Créer mon reel illustré'}</button>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Le script d'un format : en fenêtre, pour que la page tienne sans défiler. */}
      <AnimatePresence>
      {detail && (
      <motion.div key="fmt-detail" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDetail(false)}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <motion.div key={`${remake.key}-${src.id}`} onClick={(e) => e.stopPropagation()} initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={`${card} relative grid max-h-[90vh] w-full max-w-3xl gap-5 overflow-y-auto bg-[#0f0f11] p-5 sm:grid-cols-[180px_1fr]`}>
        <button type="button" onClick={() => setDetail(false)} aria-label="Fermer" className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X className="h-4 w-4" /></button>
        <div className="mx-auto w-40 sm:w-full"><RemakePhone k={remake.key} src={src} others={others} title={writing ? '…' : titleOf(remake)} items={ai(remake.key)?.items} face={face} /></div>
        <div className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-empire">{remake.name} · ce que tu dis</p>
          <p className="text-lg font-semibold leading-snug">« {titleOf(remake)} »</p>
          <ol className="space-y-2">
            {script.map((line, k) => (
              <motion.li key={k} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + k * 0.08 }} className="flex gap-3 text-sm text-neutral-200">
                <span className="w-5 shrink-0 text-right font-mono text-xs text-neutral-500">{k + 1}</span>{line}
              </motion.li>
            ))}
          </ol>
          <EstimateBox est={ests[cur]} formatKey={remake.lift} lead={`Si ${example ? 'il poste' : 'tu postes'} « ${remake.name} »`} profile={profile} requestAccount={requestAccount} />
          <button type="button" onClick={pay} className="w-full rounded-xl bg-empire px-4 py-3 text-sm font-semibold text-black hover:brightness-110">Filmer « {remake.name} »</button>
        </div>
      </motion.div>
      </motion.div>
      )}
      </AnimatePresence>
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 4. Studio vidéo longue                                                  */
/* ------------------------------------------------------------------ */


/** Ce qui sort d'une vidéo longue, jour par jour : de vrais reels montés par Empire, des posts LinkedIn et une newsletter. */
/**
 * Ce qui sort de son interview sur une semaine. Les reels sont découpés dans la même vidéo que celle montrée à gauche
 * (Kevin, 11 décembre : « on ne comprend pas qu'on a découpé la vidéo » quand c'étaient d'autres reels), un par jour,
 * et les posts LinkedIn portent son nom. Ses vrais posts écrits remplacent les textes d'exemple quand il en a.
 */
type LongDrop = { day: number; kind: 'reel' | 'post' | 'mail'; src?: string; video?: string; hook?: string; text?: string; who: string }
const LONG_DROPS: LongDrop[] = [
  { day: 0, kind: 'reel', src: '/maquette-v5/long-face.jpg', video: '/maquette-v5/long-c1.mp4', hook: 'Le vrai coût d’une agence', who: 'Léa · monteuse' },
  { day: 0, kind: 'post', text: 'Ce que j’aurais aimé savoir avant de lancer ma boîte', who: 'Tom · rédacteur' },
  { day: 1, kind: 'reel', src: '/maquette-v5/long-r1.jpg', hook: 'Personne ne te le dit', who: 'Léa · monteuse' },
  { day: 1, kind: 'post', text: 'La question qu’on m’a posée en interview', who: 'Tom · rédacteur' },
  { day: 2, kind: 'reel', src: '/maquette-v5/long-face.jpg', video: '/maquette-v5/long-c2.mp4', hook: 'J’ai tout arrêté', who: 'Léa · monteuse' },
  { day: 2, kind: 'mail', text: 'Ce que 19 minutes d’interview m’ont appris', who: 'Tom · rédacteur' },
  { day: 3, kind: 'reel', src: '/maquette-v5/long-r2.jpg', hook: 'L’erreur que tout le monde fait', who: 'Léa · monteuse' },
  { day: 3, kind: 'post', text: 'Pourquoi j’ai arrêté de tout faire seul', who: 'Tom · rédacteur' },
  { day: 4, kind: 'reel', src: '/maquette-v5/long-face.jpg', video: '/maquette-v5/long-c3.mp4', hook: 'Mon premier client', who: 'Léa · monteuse' },
  { day: 4, kind: 'post', text: 'Le chiffre qui a tout changé', who: 'Tom · rédacteur' },
  { day: 5, kind: 'reel', src: '/maquette-v5/long-r3.jpg', hook: 'Ce que je ferais autrement', who: 'Léa · monteuse' },
  { day: 6, kind: 'reel', src: '/maquette-v5/long-r4.jpg', hook: 'La suite, demain', who: 'Léa · monteuse' },
  { day: 6, kind: 'post', text: 'Une semaine de contenus sortie d’une seule interview', who: 'Tom · rédacteur' },
]
const LONG_DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

/**
 * Le chemin d'une vidéo longue : elle se fait découper, l'équipe la reprend, et des curseurs déposent
 * ce qui en sort dans son calendrier, jour après jour (reels montés, posts LinkedIn, newsletter).
 */
function LongPipeline({ video, reels, profile = null }: { video: Reel | null; reels: number; profile?: Profile | null }) {
  const still = useReducedMotion()
  const t = useLoopStep(LONG_DROPS.length + 4, 1100)
  const shown = still ? LONG_DROPS.length : Math.max(0, t - 1)
  const cur = !still && t >= 1 && t <= LONG_DROPS.length ? LONG_DROPS[t - 1] : null
  // Où le curseur dépose : colonne du jour, et la ligne (1er ou 2e contenu de la journée).
  const slotOf = (i: number) => LONG_DROPS.slice(0, i).filter((x) => x.day === LONG_DROPS[i].day).length
  const nReels = LONG_DROPS.filter((x) => x.kind === 'reel').length
  const nPosts = LONG_DROPS.filter((x) => x.kind === 'post').length
  // Ses vrais posts écrits, s'il en a : ils remplacent les textes d'exemple, dans l'ordre.
  const mine = profile ? captionedPosts(profile.posts).map((p) => shortCaption(p.caption, 70)).filter(Boolean) : []
  const author = profile ? (profile.name || profile.firstName || profile.handle) : 'Marc Dufraisse'
  const authorPhoto = profile?.photo || '/founders/marc.jpg'
  const textOf = (i: number) => {
    const x = LONG_DROPS[i]
    if (x.kind !== 'post' || !mine.length) return x.text
    const k = LONG_DROPS.slice(0, i).filter((y) => y.kind === 'post').length
    return mine[k % mine.length] || x.text
  }
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(218,252,104,0.08),transparent_60%)] p-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[200px_1fr]">
        {/* Sa vidéo, découpée, puis l'équipe */}
        <div className="flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-xl ring-1 ring-white/15">
            {video && video.url !== 'exemple'
              ? <Thumb src={video.thumb} className="aspect-video w-full" />
              : <video src="/maquette-v5/long-face.mp4" poster="/maquette-v5/long-face.jpg" autoPlay muted loop playsInline className="aspect-video w-full bg-black object-cover" />}
            {[0.2, 0.42, 0.66, 0.85].map((x, k) => (
              <motion.span key={k} className="absolute inset-y-0 w-0.5 bg-empire shadow-[0_0_12px_rgba(218,252,104,0.9)]" style={{ left: `${x * 100}%` }}
                animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.6, repeat: Infinity, delay: k * 0.25 }} />
            ))}
            <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-bold">1 · On découpe</span>
          </div>
          <p className="-mt-1.5 truncate text-[11px] text-neutral-400">{video && video.url !== 'exemple' ? firstSentence(video.caption, 40) : 'Ton interview · 19 min'}</p>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-neutral-500">2 · L’équipe écrit et monte</p>
            {[{ n: 'Léa', r: 'monteuse', p: PEOPLE[3].photo }, { n: 'Tom', r: 'rédacteur', p: PEOPLE[1].photo }, { n: 'Inès', r: 'relectrice', p: PEOPLE[2].photo }].map((x) => {
              const busy = cur?.who.startsWith(x.n)
              return (
                <div key={x.n} className="mt-1.5 flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={x.p} alt="" className={`h-6 w-6 rounded-full object-cover ring-2 transition ${busy ? 'ring-empire' : 'ring-transparent'}`} />
                  <span className="text-[11px]"><b className="font-semibold">{x.n}</b> <span className="text-neutral-500">{x.r}</span></span>
                  {busy && <span className="ml-auto h-2.5 w-2.5 animate-spin rounded-full border-2 border-empire border-t-transparent" />}
                </div>
              )
            })}
          </div>
          <p className="text-[12px] text-neutral-300"><span className="font-semibold text-white">{Math.max(reels, nReels)} reels montés</span> · {nPosts} posts écrits · 1 newsletter</p>
        </div>

        {/* 3 · Son calendrier qui se remplit */}
        <div className="relative rounded-2xl border border-white/10 bg-[#0f0f11] p-2.5">
          <p className="mb-2 flex items-center justify-between text-[11px]"><span className="font-semibold">3 · Ton calendrier, rempli pour toi</span><span className="tabular-nums text-neutral-500">{shown} / {LONG_DROPS.length} contenus</span></p>
          <div className="grid grid-cols-7 gap-1.5">
            {LONG_DAYS.map((d, di) => (
              <div key={d} className="flex min-h-[230px] flex-col gap-1.5 rounded-lg bg-white/[0.025] p-1">
                <p className="text-center text-[9.5px] font-semibold text-neutral-500">{d}</p>
                {LONG_DROPS.map((x, i) => x.day === di && i < shown && (
                  <motion.div key={i} initial={still ? false : { opacity: 0, y: -14, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', bounce: 0.4, duration: 0.5 }}>
                    {x.kind === 'reel' ? (
                      <span className="relative block overflow-hidden rounded-md ring-1 ring-white/15">
                        {x.video
                          ? <video src={x.video} poster={x.src} autoPlay muted loop playsInline className="aspect-[9/16] w-full object-cover" />
                          : <Thumb src={x.src || ''} className="aspect-[9/16] w-full" />}
                        {x.hook && <span className="absolute inset-x-0.5 top-[28%] rounded-[3px] bg-white px-0.5 py-[1px] text-center text-[6.5px] font-black leading-tight text-black">{x.hook}</span>}
                        <span className="absolute left-0.5 top-0.5 rounded bg-black/70 px-1 text-[7px] font-bold [&_svg]:h-2.5 [&_svg]:w-2.5"><NetIcon n="instagram" /></span>
                      </span>
                    ) : (
                      <span className="block rounded-md bg-white p-1 text-black">
                        <span className="flex items-center gap-1 text-[7px] font-bold [&_svg]:h-2.5 [&_svg]:w-2.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={authorPhoto} alt="" className="h-3 w-3 rounded-full object-cover" />
                          <span className="min-w-0 flex-1 truncate">{author}</span>{x.kind === 'post' ? <NetIcon n="linkedin" /> : <Mail className="h-2.5 w-2.5 text-orange-500" />}
                        </span>
                        <span className="mt-0.5 line-clamp-3 block text-[7.5px] font-semibold leading-tight">{textOf(i)}</span>
                      </span>
                    )}
                  </motion.div>
                ))}
              </div>
            ))}
          </div>
          {/* Le curseur de l'équipe qui dépose le contenu */}
          {cur && (
            <motion.div key={t} className="pointer-events-none absolute z-20" initial={{ left: '-4%', top: '45%', opacity: 0 }}
              animate={{ left: `${((cur.day + 0.55) / 7) * 100}%`, top: `${18 + slotOf(t - 1) * 38}%`, opacity: 1 }} transition={{ duration: 0.7, ease }}>
              <MousePointer2 size={18} className="fill-empire text-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
              <span className="ml-3 whitespace-nowrap rounded-full bg-empire px-1.5 py-0.5 text-[9px] font-bold text-black">{cur.who.split(' · ')[0]}</span>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}


function LongTool({ pay, profile }: ToolCtx) {
  const [url, setUrl] = useState('')
  const [video, setVideo] = useState<Reel | null>(null)
  const [busy, setBusy] = useState(false)
  const [bad, setBad] = useState(false)
  const signal = useSignal()
  const load = async (u: string) => {
    const link = u.trim()
    if (!link) return
    setBusy(true); setBad(false); setVideo(null)
    const s = signal()
    const r = await fetchReel(link, s)
    if (s.aborted) return
    setBusy(false)
    if (r) setVideo(r); else setBad(true)
  }
  const dur = video?.durationS ?? 0
  const reels = dur > 0 ? Math.max(3, Math.floor(dur / 120)) : 5
  return (
    <ToolFrame label="Studio vidéo longue" title="Une vidéo longue, des reels ET des posts écrits." promise="Envoie une interview, un podcast, un live ou un cours. L’équipe Empire la découpe en reels et en tire des posts LinkedIn et une newsletter, relus à la main." cta={{ text: video ? 'Envoyer ma vidéo en montage' : 'Envoyer une vidéo en montage', onClick: pay }}>
      <LongPipeline video={video} reels={reels} profile={profile} />
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 5. Veille concurrents                                           */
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
      <Locked line="Chaque idée recopiée dans le format le plus viral, et déclinée sur tes 7 réseaux." cta="Voir" onPay={pay} compact>
        <div className="p-2.5 text-xs text-neutral-300">Son idée · ta version · le format le plus viral · 7 réseaux</div>
      </Locked>
    </div>
  )
}

function WatchTool({ pay }: ToolCtx) {
  // Ses concurrents sont déjà trouvés par la page : on les montre tout de suite, sans relire leurs comptes.
  const comp = useCompetitors()
  const [extra, setExtra] = useState<Competitor[]>([])
  const [h, setH] = useState('')
  const [adding, setAdding] = useState(false)
  // Un compte retiré disparaît de la liste et du récap.
  const [gone, setGone] = useState<string[]>([])
  const add = async () => {
    const handle = handleOf(h)
    if (!handle) return
    const n = netOfLink(h) || 'instagram'
    const key = `${n}:${handle.toLowerCase()}`
    if (extra.some((c) => c.key === key)) { setH(''); return }
    setExtra((l) => [...l, { key, net: n, handle, status: 'busy' }])
    setH(''); setAdding(false)
    const p = await fetchProfile(n, handle)
    setExtra((l) => l.map((x) => (x.key === key ? { ...x, status: p ? 'ok' : 'bad', profile: p ?? undefined } : x)))
  }
  // Le récap : les reels qui percent le plus chez eux, un par ligne, avec pourquoi, et quoi en faire.
  const followed = comp.list.filter((c) => !gone.includes(c.handle))
  const feed = followed
    .flatMap((c) => {
      const rs = c.reels.length ? c.reels : [c.best]
      const avg = rs.length > 1 ? rs.reduce((a, r) => a + r.views, 0) / rs.length : 0
      return rs.slice(0, 2).map((r) => ({ c, r, x: avg > 0 ? r.views / avg : 0 }))
    })
    .filter(({ r }) => r.thumb && /^https?:/.test(r.url))
    .sort((a, b) => b.r.views - a.r.views)
    .slice(0, 4)
  const hook = (r: Reel) => firstSentence(r.caption, 90) || 'Son reel le plus vu ce mois-ci'
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <ToolFrame label="Veille concurrents" title="On copie ce qui marche chez tes concurrents." promise="Empire suit les comptes de ta niche et repère leurs reels qui percent. Tu choisis : tu le copies avec tes mots, ou tu le clones avec ton visage." cta={{ text: 'Suivre mes concurrents avec Empire', onClick: pay }}>
      {/* Les comptes suivis : trouvés tout seuls à partir de son compte. */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-neutral-400">Tu suis</span>
        {(comp.loading && !comp.list.length ? [null, null, null] : followed.slice(0, 6)).map((c, i) => c ? (
          <motion.span key={c.handle} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }} className="group flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] py-0.5 pl-0.5 pr-1.5 text-xs font-semibold">
            <Avatar src={c.photo} name={c.handle} size="h-6 w-6" />@{c.handle}
            <button type="button" onClick={() => setGone((g) => [...g, c.handle])} aria-label={`Ne plus suivre @${c.handle}`} className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-neutral-500 hover:bg-white/10 hover:text-white"><X className="h-3 w-3" /></button>
          </motion.span>
        ) : <span key={i} className="h-7 w-24 animate-pulse rounded-full bg-white/[0.06]" />)}
        {extra.map((c) => <span key={c.key} className="flex items-center gap-1.5 rounded-full border border-empire/40 bg-empire/10 py-1 pl-2 pr-2.5 text-xs font-semibold">{c.status === 'busy' ? <Loader2 className="h-3 w-3 animate-spin" /> : c.status === 'bad' ? <X className="h-3 w-3 text-red-400" /> : <Check className="h-3 w-3 text-empire" />}@{c.handle}</span>)}
        {adding ? (
          <form onSubmit={(e) => { e.preventDefault(); add(); pay() }} className="flex items-center gap-1">
            <input value={h} onChange={(e) => setH(e.target.value)} placeholder="@soncompte" autoCapitalize="none" autoFocus className="w-36 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs text-white placeholder:text-neutral-600 focus:border-empire/60 focus:outline-none" />
            <button type="submit" disabled={!handleOf(h)} className="rounded-full bg-empire px-2.5 py-1 text-xs font-semibold text-black disabled:opacity-50">Suivre</button>
          </form>
        ) : <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-1 rounded-full border border-dashed border-white/20 px-2.5 py-1 text-xs font-semibold text-neutral-400 hover:text-white"><Plus className="h-3 w-3" /> Ajouter</button>}
      </div>

      {comp.needNiche && comp.askNiche && !comp.list.length ? <NicheAsk onAsk={comp.askNiche} /> : (
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0f0f11]">
          <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.02] px-5 py-3.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-empire text-black"><Search className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Ce qui perce chez eux</p>
              <p className="text-xs text-neutral-500">Mis à jour <span className="capitalize">{today}</span></p>
            </div>
            <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-neutral-300">{feed.length || '…'} reels qui percent</span>
          </div>
          <div className="grid gap-px bg-white/[0.06] sm:grid-cols-2">
            {(comp.loading && !feed.length ? [null, null, null, null] : feed).map((f, i) => f ? (
              <motion.div key={f.r.url} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08, ease }} className="flex items-center gap-3 bg-[#0f0f11] p-3">
                <HoverThumb reel={f.r} sound className="aspect-[9/16] w-16 shrink-0 overflow-hidden rounded-xl ring-1 ring-white/10 transition-transform hover:scale-110 sm:w-[72px]" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-xs text-neutral-400"><Avatar src={f.c.photo} name={f.c.handle} size="h-4 w-4" />@{f.c.handle}<span className="[&_svg]:h-3.5 [&_svg]:w-3.5"><NetIcon n={f.r.net} /></span></p>
                  <p className={`${display} mt-0.5 text-xl tabular-nums`}><RemakeCount to={f.r.views} /><span className="ml-1 text-xs font-normal tracking-normal text-neutral-500">vues</span>{f.x >= 1.5 && <span className="ml-2 whitespace-nowrap rounded-full bg-empire/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-normal text-empire">{f.x.toFixed(1).replace(".", ",")}×</span>}</p>
                  <p className="mt-1 line-clamp-1 text-xs text-neutral-300"><span className="text-neutral-500">Son accroche : </span>« {hook(f.r)} »</p>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  <button type="button" onClick={pay} className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black hover:brightness-90">Copier ce reel</button>
                  <button type="button" onClick={pay} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-neutral-200 hover:border-empire/60 hover:text-white">Cloner ce reel</button>
                </div>
              </motion.div>
            ) : (
              <div key={i} className="flex items-center gap-3 bg-[#0f0f11] p-3"><div className="aspect-[9/16] w-16 animate-pulse rounded-xl bg-white/[0.05]" /><div className="flex-1 space-y-2"><div className="h-3 w-24 animate-pulse rounded bg-white/[0.06]" /><div className="h-5 w-32 animate-pulse rounded bg-white/[0.06]" /></div></div>
            ))}
          </div>
        </div>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 6. Multidiffusion                                                   */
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

/** Les réseaux qui publient une vidéo, et ceux qui publient du texte : Empire passe de l'un à l'autre. */
const VIDEO_NETS = new Set<Net>(['instagram', 'tiktok', 'youtube', 'facebook'])
const SOURCE_NET: Record<ProfileNet, Net> = { instagram: 'instagram', tiktok: 'tiktok', youtube: 'youtube', linkedin: 'linkedin' }

/** Ce que devient son post sur un réseau : la même vidéo, un texte réécrit, ou une vidéo illustrée (à partir d'un texte). */
function cascadeKind(n: Net, sourceIsVideo: boolean): string {
  if (VIDEO_NETS.has(n)) return sourceIsVideo ? 'Ta vidéo, au bon format' : 'Vidéo illustrée par Empire'
  return sourceIsVideo ? 'Texte réécrit à partir de ta vidéo' : 'Ton texte, adapté'
}

/** Estimation prudente sur un autre réseau, à partir des vraies vues du post : dite « estimation », jamais un résultat. */
function cascadeEstimate(n: Net, views: number): [number, number] {
  const [lo, hi] = VIDEO_NETS.has(n) ? [0.3, 1] : [0.1, 0.5]
  return [roundNice(views * lo), roundNice(views * hi)]
}

/** 28 000 → « 28k », 1 350 000 → « 1,4M » : tient dans une petite carte. */
function fmtK(n: number) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace('.', ',').replace(',0', '')}M`
  if (n >= 1000) return `${Math.round(n / 1000)}k`
  return String(Math.round(n))
}

/**
 * Son post posé sur un globe qui tourne lentement ; un arc lumineux part vers chaque réseau, l'un après l'autre,
 * et le réseau s'allume avec son format (vidéo ou texte) et une estimation de vues.
 */
function CascadeOrbit({ post, profile, subjectThumb, subject }: { post: ProfilePost; profile: Profile; subjectThumb?: string; subject?: string }) {
  const source = SOURCE_NET[profile.net]
  const sourceIsVideo = profile.net !== 'linkedin'
  const others = CASCADE.filter((x) => x.n !== source)
  const still = useReducedMotion()
  const t = useLoopStep(others.length + 4, 900, post.id)
  const lit = still ? others.length : t - 1
  const raw = postCaption(post.caption)
  const R = 41 // % du conteneur : les réseaux, autour du globe
  const pos = (i: number) => {
    const ang = -90 + (i * 360) / others.length
    return { x: 50 + R * Math.cos((ang * Math.PI) / 180), y: 50 + R * Math.sin((ang * Math.PI) / 180) }
  }
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[420px]">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" aria-hidden>
        <defs>
          <radialGradient id="globe-fill" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#1d2410" />
            <stop offset="60%" stopColor="#0d0f0b" />
            <stop offset="100%" stopColor="#070707" />
          </radialGradient>
          <radialGradient id="globe-glow" cx="50%" cy="50%" r="50%">
            <stop offset="60%" stopColor="rgba(218,252,104,0.18)" />
            <stop offset="100%" stopColor="rgba(218,252,104,0)" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="40" fill="url(#globe-glow)" />
        <circle cx="50" cy="50" r="30" fill="url(#globe-fill)" stroke="rgba(218,252,104,0.35)" strokeWidth="0.3" />
        {/* Les parallèles */}
        {[-20, -10, 0, 10, 20].map((dy) => (
          <ellipse key={dy} cx="50" cy={50 + dy} rx={Math.sqrt(900 - dy * dy)} ry={Math.sqrt(900 - dy * dy) * 0.18} fill="none" stroke="rgba(218,252,104,0.13)" strokeWidth="0.25" />
        ))}
        {/* Les méridiens, qui tournent */}
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <motion.ellipse key={k} cx="50" cy="50" ry="30" fill="none" stroke="rgba(218,252,104,0.16)" strokeWidth="0.25"
            initial={{ rx: 30 * Math.abs(Math.cos((k * Math.PI) / 6)) }}
            animate={still ? undefined : { rx: [30, 0, 30].map((v, j) => (j === 1 ? 0.01 : v)) }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear', delay: k * 2 }} />
        ))}
        {/* Les arcs vers chaque réseau */}
        {others.map((x, i) => {
          const p = pos(i)
          const mx = (50 + p.x) / 2 + (p.y - 50) * 0.25
          const my = (50 + p.y) / 2 - (p.x - 50) * 0.25
          const on = lit > i
          return (
            <g key={x.n}>
              <path d={`M50 50 Q${mx} ${my} ${p.x} ${p.y}`} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.3" />
              <motion.path d={`M50 50 Q${mx} ${my} ${p.x} ${p.y}`} fill="none" stroke="#dafc68" strokeWidth="0.45" strokeLinecap="round"
                initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 0.9 : 0 }} transition={{ duration: 0.6, ease }} />
            </g>
          )
        })}
      </svg>

      {/* Son post, au centre du globe */}
      <div className="absolute left-1/2 top-1/2 w-[24%] -translate-x-1/2 -translate-y-1/2">
        <div className="overflow-hidden rounded-xl ring-2 ring-empire shadow-[0_0_60px_rgba(218,252,104,0.3)]">
          {sourceIsVideo ? <Thumb src={post.thumb} className="aspect-[4/5] w-full" /> : (
            <div className="flex aspect-[4/5] w-full flex-col gap-1 bg-white p-2">
              <span className="flex items-center gap-1"><Avatar src={profile.photo} name={profile.name} size="h-4 w-4" /><i className="block h-1 w-8 rounded-full bg-neutral-300" /></span>
              <p className="line-clamp-6 text-[7px] leading-[1.35] text-neutral-700">{raw || '…'}</p>
            </div>
          )}
        </div>
        <p className="mx-auto mt-1.5 w-fit whitespace-nowrap rounded-full bg-empire px-2.5 py-1 text-[10px] font-bold text-black">{lit >= others.length ? 'Publié partout' : `${Math.max(0, lit)} / ${others.length} réseaux`}</p>
      </div>

      {/* Les réseaux, autour */}
      {others.map((x, i) => {
        const p = pos(i)
        const on = lit > i
        const isVideo = VIDEO_NETS.has(x.n)
        const [lo, hi] = cascadeEstimate(x.n, post.views)
        return (
          <motion.div key={x.n} className="absolute w-[25%]" style={{ left: `${p.x}%`, top: `${p.y}%`, x: '-50%', y: '-50%' }}
            initial={false} animate={{ opacity: on ? 1 : 0.35, scale: on ? 1 : 0.9 }} transition={{ duration: 0.45, ease }}>
            <div className={`rounded-xl border bg-[#101012]/95 p-1.5 backdrop-blur transition-colors ${on ? 'border-empire/50 shadow-[0_0_24px_rgba(218,252,104,0.15)]' : 'border-white/10'}`}>
              <p className="flex items-center gap-1 text-[10px] font-semibold [&_svg]:h-3.5 [&_svg]:w-3.5"><NetIcon n={x.n} /><span className="truncate">{x.name.split(' ')[0]}</span>
                {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5 }} className="ml-auto flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-empire"><Check className="h-2 w-2 text-black" strokeWidth={4} /></motion.span>}
              </p>
              <p className="mt-0.5 truncate text-[8.5px] text-neutral-500">{isVideo ? (sourceIsVideo ? 'ta vidéo' : subject ? `vidéo · ${subject}` : 'vidéo illustrée') : 'texte réécrit'}</p>
              <p className={`mt-0.5 whitespace-nowrap text-[10px] font-semibold tabular-nums ${on ? 'text-empire' : 'text-neutral-600'}`}>+{fmtK(lo)} à {fmtK(hi)} vues</p>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}


function NetsTool({ profile, pay, requestAccount }: ToolCtx) {
  const [sel, setSel] = useState<string | undefined>(undefined)
  // Un texte (LinkedIn) devient une vidéo : illustrée par le reel le plus vu sur le sujet du post (« Squeezie »).
  const ins = useInsight()
  const subject = profile?.net === 'linkedin' ? (ins.value?.subject || '').trim() : ''
  const subjectReels = useViral(subject || null)
  if (!profile) return (
    <ToolFrame label="Multidiffusion" title="Un post, sept publications." promise="Ta vidéo devient un texte, ton texte devient une vidéo, et tout part sur tes 7 réseaux.">
      <NeedAccount requestAccount={requestAccount} why="Pour partir d’un de tes vrais posts." />
    </ToolFrame>
  )
  const post = profile.posts.find((p) => p.id === sel) || topPost(profile)
  const source = SOURCE_NET[profile.net]
  const sourceIsVideo = profile.net !== 'linkedin'
  const others = CASCADE.filter((x) => x.n !== source)
  const totalLo = post ? others.reduce((a, x) => a + cascadeEstimate(x.n, post.views)[0], 0) : 0
  const totalHi = post ? others.reduce((a, x) => a + cascadeEstimate(x.n, post.views)[1], 0) : 0
  return (
    <ToolFrame label="Multidiffusion" title="Un post, sept publications."
      promise={sourceIsVideo ? 'Ta vidéo part au bon format sur Instagram, TikTok, YouTube et Facebook, et devient un texte pour LinkedIn, X et Threads. En un clic.' : 'Ton texte part sur LinkedIn, X et Threads, et devient une vidéo pour Instagram, TikTok, YouTube et Facebook. En un clic.'}
      cta={post ? { text: `Publier sur les 7 réseaux · +${fmtViews(totalLo)} à ${fmtViews(totalHi)} vues`, onClick: pay } : null}>
      {!post ? <NoPosts /> : (
        <>
          <CascadeOrbit post={post} profile={profile} subject={subject || undefined} subjectThumb={subjectReels?.[0]?.thumb} />
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {profile.posts.slice(0, 10).map((p) => (
              <button key={p.id} type="button" onClick={() => setSel(p.id)} aria-pressed={p.id === post.id} className={`relative w-14 shrink-0 overflow-hidden rounded-lg border-2 transition ${p.id === post.id ? 'border-empire' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                <Thumb src={p.thumb} className="aspect-[4/5] w-full" />
              </button>
            ))}
          </div>
          <p className="text-center text-sm text-neutral-400">Ce post a fait <span className="font-semibold tabular-nums text-white">{fmtStat(post, profile)}</span>. Sur les {others.length} autres réseaux : <span className="font-semibold tabular-nums text-white">{fmtViews(totalLo)} à {fmtViews(totalHi)} vues de plus</span> (estimation).</p>
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 7. Republication automatique                                            */
/* ------------------------------------------------------------------ */

/**
 * La règle, et sa conséquence sous ses yeux : ses posts au-dessus du seuil s'allument l'un après l'autre
 * (le plus vu d'abord), les autres s'éteignent. Changer le seuil rejoue la sélection.
 */
function RuleSelect({ posts, threshold, onThreshold, label, what = 'posts' }: { posts: ProfilePost[]; threshold: number; onThreshold: (v: number) => void; label: string; what?: string }) {
  const prof = useProfile()
  const score = scoreFor(prof)
  const unit = unitOf(prof)
  const shown = posts.slice(0, 12)
  const eligibleIds = shown.filter((p) => score(p) >= threshold).map((p) => p.id)
  const total = posts.filter((p) => score(p) >= threshold).length
  const still = useReducedMotion()
  const delayOf = (id: string) => (still ? 0 : 0.15 + Math.max(0, eligibleIds.indexOf(id)) * 0.12)
  return (
    <div className={`${card} p-5`}>
      <SectionTitle>{label}</SectionTitle>
      <div className="mt-3 flex flex-wrap gap-2">
        {ladderFor(posts, score).map((v) => (
          <button key={v} type="button" onClick={() => onThreshold(v)} aria-pressed={threshold === v} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold tabular-nums transition ${threshold === v ? 'border-empire/60 bg-empire/10 text-white' : 'border-white/10 text-neutral-400 hover:text-white'}`}>{fmtViews(v)} {unit}</button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
        {shown.map((p) => {
          const on = score(p) >= threshold
          return (
            <motion.div key={p.id} initial={false} animate={{ opacity: on ? 1 : 0.3, scale: on ? 1 : 0.94 }} transition={{ duration: 0.35, delay: on ? delayOf(p.id) : 0 }} className="relative overflow-hidden rounded-lg">
              <Thumb src={p.thumb} className="aspect-[4/5] w-full" />
              <motion.span initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.25, delay: on ? delayOf(p.id) : 0 }} className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-inset ring-empire" />
              {on && (
                <motion.span key={`ok-${threshold}`} initial={still ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.45, delay: delayOf(p.id) }} className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-empire">
                  <Check className="h-3 w-3 text-black" strokeWidth={3.5} />
                </motion.span>
              )}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-1 pb-0.5 pt-3 text-center text-[10px] font-semibold tabular-nums">{fmtViews(score(p))}</span>
            </motion.div>
          )
        })}
      </div>
      <p className="mt-3 text-sm text-neutral-300">
        <span className="font-semibold tabular-nums text-white">{total}</span> de tes {posts.length} derniers {what} dépassent {fmtViews(threshold)} {unit}{total ? ` : ils repartent, ${unit === 'vues' ? 'le plus vu' : 'celui qui a le plus réagi'} d’abord.` : '. Baisse le seuil pour en avoir.'}
      </p>
    </div>
  )
}

/** L'agenda de la republication : une ligne par semaine, le post posé sur le lundi, comme dans le calendrier d'Empire. */
function RepostAgenda({ weeks, posts }: { weeks: Date[]; posts: ProfilePost[] }) {
  const prof = useProfile()
  const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
  return (
    <div className={`${card} overflow-hidden`}>
      <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-white/10 bg-white/[0.03] text-center text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
        <span className="py-2" />
        {days.map((d) => <span key={d} className="py-2">{d}</span>)}
      </div>
      {weeks.map((w, i) => {
        const p = posts[i]
        return (
          <motion.div key={w.toISOString()} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.08 }}
            className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] items-stretch border-b border-white/[0.06] last:border-0">
            <span className="flex flex-col justify-center px-2 text-[10px] leading-tight text-neutral-500">Sem. {i + 1}<span className="text-neutral-400">{w.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span></span>
            {days.map((d, j) => j === 0 && p ? (
              <div key={d} className="p-1">
                <div className="relative overflow-hidden rounded-md ring-2 ring-empire/70">
                  <Thumb src={p.thumb} className="aspect-[4/5] w-full" />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-1 pb-0.5 pt-3 text-center text-[8px] font-bold tabular-nums">{fmtStat(p, prof)}</span>
                </div>
              </div>
            ) : <span key={d} className="m-1 rounded-md bg-white/[0.02]" />)}
          </motion.div>
        )
      })}
    </div>
  )
}

/** Les seuils, en pastilles : un clic change la règle. */
function ThresholdChips({ posts, threshold, onThreshold, lead }: { posts: ProfilePost[]; threshold: number; onThreshold: (v: number) => void; lead: string }) {
  const prof = useProfile()
  const score = scoreFor(prof)
  const unit = unitOf(prof)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-neutral-300">{lead}</span>
      {ladderFor(posts, score).map((v) => (
        <button key={v} type="button" onClick={() => onThreshold(v)} aria-pressed={threshold === v} className={`rounded-full border px-3 py-1 text-sm font-semibold tabular-nums transition ${threshold === v ? 'border-empire bg-empire text-black' : 'border-white/10 text-neutral-400 hover:text-white'}`}>{fmtViews(v)} {unit}</button>
      ))}
    </div>
  )
}

type CalItem = { id: string; thumb?: string; stat: string; kind: 'repost' | 'trial' }
/** Les jours où ça sort, répartis sur 4 semaines (jamais deux le même jour, jamais tous le lundi). */
const CAL_DAYS = [1, 3, 6, 9, 11, 14, 17, 19, 22, 25]
/**
 * Le calendrier commun : les republications (♻, sur tous les réseaux) et les reels d'essai (montrés à des inconnus
 * sur Instagram) tombent sur des jours différents. Ils entrent un par un, comme posés par Empire.
 */
function RecycleCalendar({ reposts, trials, focus }: { reposts: CalItem[]; trials: CalItem[]; focus: 'repost' | 'trial' }) {
  const start = useMemo(() => { const d = new Date(); d.setHours(9, 0, 0, 0); const dow = (d.getDay() + 6) % 7; return new Date(d.getTime() - dow * 86400000) }, [])
  // On alterne : une republication, un essai, une republication…
  const mixed: CalItem[] = []
  for (let i = 0; i < Math.max(reposts.length, trials.length); i++) { if (reposts[i]) mixed.push(reposts[i]); if (trials[i]) mixed.push(trials[i]) }
  const byDay = new Map(mixed.slice(0, CAL_DAYS.length).map((it, i) => [CAL_DAYS[i] + 1, it]))
  const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
  const today = Math.floor((Date.now() - start.getTime()) / 86400000)
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0f0f11]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
        <p className="text-sm font-semibold">Ton calendrier, les 4 prochaines semaines</p>
        <div className="flex items-center gap-3 text-[11px]">
          <span className={`flex items-center gap-1.5 ${focus === 'repost' ? 'text-white' : 'text-neutral-500'}`}><i className="h-2.5 w-2.5 rounded-sm bg-empire" /> Republication</span>
          <span className={`flex items-center gap-1.5 ${focus === 'trial' ? 'text-white' : 'text-neutral-500'}`}><i className="h-2.5 w-2.5 rounded-sm bg-[#7cc4ff]" /> Reel d’essai</span>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px bg-white/[0.06]">
        {days.map((d, i) => <p key={i} className="bg-[#0f0f11] py-1 text-center text-[10px] font-semibold text-neutral-500">{d}</p>)}
        {Array.from({ length: 28 }).map((_, k) => {
          const day = new Date(start.getTime() + k * 86400000)
          const it = byDay.get(k)
          const past = k < today
          const order = it ? mixed.indexOf(it) : 0
          const trial = it?.kind === 'trial'
          const dim = it && it.kind !== focus
          return (
            <div key={k} className={`relative h-[86px] bg-[#0f0f11] p-1 ${past ? 'opacity-40' : ''}`}>
              <span className={`text-[10px] ${k === today ? 'rounded bg-white px-1 font-bold text-black' : 'text-neutral-600'}`}>{day.getDate()}</span>
              {it && (
                <motion.div initial={{ opacity: 0, y: -24, scale: 0.7, rotate: -6 }} animate={{ opacity: dim ? 0.45 : 1, y: 0, scale: 1, rotate: 0 }} transition={{ delay: 0.2 + order * 0.14, type: 'spring', bounce: 0.45 }}
                  style={{ x: '-50%' }} className={`absolute bottom-1 left-1/2 top-5 aspect-[9/16] overflow-hidden rounded-md ring-2 ${trial ? 'ring-[#7cc4ff]' : 'ring-empire'}`}>
                  <Thumb src={it.thumb} className="h-full w-full" />
                  <span className={`absolute left-0.5 top-0.5 rounded px-1 text-[8px] font-bold text-black ${trial ? 'bg-[#7cc4ff]' : 'bg-empire'}`}>{trial ? 'Essai' : 'Relance'}</span>
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent text-center text-[9px] font-bold tabular-nums">{it.stat}</span>
                </motion.div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Le calendrier commun, rempli depuis ses vrais posts : les mieux vus repartent, les reels partent aussi en essai. */
function useRecycleItems(profile: Profile, threshold: number) {
  const score = scoreFor(profile)
  const above = profile.posts.filter((p) => score(p) >= threshold).sort((a, b) => score(b) - score(a))
  const safe = above.filter((p) => !CONTENT_WARNING_RX.test(p.caption || ''))
  const reposts: CalItem[] = above.slice(0, 5).map((p) => ({ id: `r-${p.id}`, thumb: p.thumb, stat: fmtStat(p, profile), kind: 'repost' }))
  const trials: CalItem[] = profile.net === 'instagram' || profile.net === 'tiktok' ? safe.slice(0, 5).map((p) => ({ id: `t-${p.id}`, thumb: p.thumb, stat: fmtViews(score(p)), kind: 'trial' })) : []
  return { reposts, trials }
}

function RepostTool({ profile, pay, requestAccount }: ToolCtx) {
  const [t, setT] = useState<number | null>(null)
  if (!profile) return (
    <ToolFrame label="Republication automatique" title="Tes meilleurs posts reviennent tout seuls." promise="Fixe une règle, par exemple plus de 10 000 vues. Empire les republie automatiquement sur tous tes réseaux.">
      <NeedAccount requestAccount={requestAccount} why="Pour trouver tes posts qui ont le mieux marché." />
    </ToolFrame>
  )
  return <RecycleTool profile={profile} pay={pay} t={t} setT={setT} focus="repost" />
}

/** Republication et reels d'essai : même règle, même calendrier, deux façons de redonner vie à un post. */
function RecycleTool({ profile, pay, t, setT, focus }: { profile: Profile; pay: () => void; t: number | null; setT: (v: number) => void; focus: 'repost' | 'trial' }) {
  const score = scoreFor(profile)
  const threshold = t ?? thresholdFor(profile.posts, score)
  const { reposts, trials } = useRecycleItems(profile, threshold)
  const repost = focus === 'repost'
  return (
    <ToolFrame label={repost ? 'Republication automatique' : 'Reels d’essai'}
      title={repost ? 'Tes meilleurs posts reviennent tout seuls.' : 'Tes meilleurs reels montrés à des inconnus.'}
      promise={repost ? 'Un post qui a dépassé ta règle repart automatiquement sur tous tes réseaux, à un nouveau jour. Rien à réécrire, rien à reprogrammer.'
        : 'Un reel d’essai, c’est une fonction d’Instagram : ton reel est montré seulement à des gens qui ne te suivent pas. Ton profil ne bouge pas, tu gagnes des abonnés.'}
      cta={profile.posts.length ? { text: repost ? 'Activer la republication' : 'Lancer mes reels d’essai', onClick: pay } : null}>
      {!profile.posts.length ? <NoPosts /> : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ThresholdChips posts={profile.posts} threshold={threshold} onThreshold={setT} lead={repost ? 'Republier mes posts à plus de' : 'Relancer mes reels à plus de'} />
            {repost
              ? <div className="flex items-center gap-1">{ALL_NETS.map((n, i) => <motion.span key={n} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="origin-center scale-90"><NetIcon n={n} /></motion.span>)}</div>
              : <p className="flex items-center gap-1.5 text-xs text-neutral-400"><span className="[&_svg]:h-4 [&_svg]:w-4"><NetIcon n="instagram" /></span> Montré à des inconnus, pas sur ton profil</p>}
          </div>
          {reposts.length || trials.length
            ? <RecycleCalendar reposts={reposts} trials={trials} focus={focus} />
            : <p className={`${card} p-4 text-sm text-neutral-400`}>Aucun de tes derniers posts ne dépasse ce seuil. Choisis un seuil plus bas.</p>}
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 8. Reels d’essai                                             */
/* ------------------------------------------------------------------ */

const CONTENT_WARNING_RX = /^[\s"'«“(\[]*(?:⚠|tw(?![\p{L}])|cw(?![\p{L}])|trigger warning|content warning|avertissement)/iu

function TrialTool({ profile, pay, requestAccount }: ToolCtx) {
  const [t, setT] = useState<number | null>(null)
  if (!profile) return (
    <ToolFrame label="Reels d’essai" title="Tes meilleurs reels montrés à des inconnus." promise="Montrés à des gens qui ne te suivent pas, invisibles sur ton profil.">
      <NeedAccount requestAccount={requestAccount} why="Pour choisir tes reels qui ont le mieux marché." />
    </ToolFrame>
  )
  return <RecycleTool profile={profile} pay={pay} t={t} setT={setT} focus="trial" />
}

/* ------------------------------------------------------------------ */
/* 9. Repartage d’équipe                                                */
/* ------------------------------------------------------------------ */

/** Les bêtas (repartage d'équipe, pod) : la formule nommée comme dans la grille des prix. */
const BETA_PLAN = ''

/** Des comptes de repartage, tirés de son prénom, sur tous les réseaux (des exemples, jamais présentés comme réels). */
const CLIP_NETS: (Net | 'mail')[] = ['instagram', 'linkedin', 'tiktok', 'youtube', 'mail', 'twitter', 'threads', 'facebook']
function clipAccounts(first: string, n: number) {
  const f = (first || 'toi').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '') || 'toi'
  const names = [`clip.${f}`, `${f}.clips`, `${f}.y`, `${f}2`, `${f}3`, `bestof.${f}`, `${f}.shorts`, `${f}.daily`, `team.${f}`, `${f}.fr`, `${f}4`, `${f}.extraits`, `les.${f}`, `${f}.podcast`, `${f}5`, `${f}.live`, `${f}.news`, `${f}6`, `${f}.hq`, `${f}.moments`]
  return names.slice(0, n).map((h, i) => ({ h, net: CLIP_NETS[i % CLIP_NETS.length] }))
}

/**
 * On ne lui demande pas de prénoms : il invite. Un lien à envoyer à son équipe, ses clients, ses fans ;
 * chacun relie son compte, et chaque post repart sur le sien avec le lien suivi (comme l'espace affiliés de l'app).
 */
function ClipTool({ profile, pay, requestAccount }: ToolCtx) {
  const [n, setN] = useState(5)
  const post = topPost(profile)
  const still = useReducedMotion()
  // Plus il y a de comptes, plus le post part vite de l'un à l'autre : la boucle garde la même durée.
  const t = useLoopStep(n + 4, Math.max(160, 820 - n * 32), `${post?.id}-${n}`)
  if (!profile) return (
    <ToolFrame label="Repartage d’équipe" beta title="Ton post repart chez ceux qui veulent t’aider." promise="Tes clients, tes collègues, tes fans branchent leur compte une fois. Ensuite, chaque post que tu publies repart chez eux tout seul.">
      <NeedAccount requestAccount={requestAccount} why="Pour voir ton vrai post repartagé par ton équipe." />
    </ToolFrame>
  )
  const base = post?.views || 0
  // Un repartage touche surtout les abonnés du compte : on compte 30 % de ton post, par compte (estimation).
  const per = roundNice(base * 0.3)
  const lit = still ? n : Math.max(0, Math.min(n, t - 1))
  const accounts = clipAccounts(profile.firstName || profile.name, n)
  const caption = postCaption(post?.caption)
  return (
    <ToolFrame label="Repartage d’équipe" beta title={base ? `+${fmtViews(roundNice(per * n))} vues par post, avec ${n} compte${n > 1 ? 's' : ''}.` : 'Ton post repart chez ceux qui veulent t’aider.'} promise="Tes clients, tes collègues, tes fans branchent leur compte une fois. Chaque post que tu publies repart chez eux tout seul, sur leur réseau, avec ton lien." cta={{ text: 'Créer mon lien de repartage', onClick: pay }}>
      {/* Pas de curseur : on ajoute un compte d'un clic, et le résultat monte (Kevin, 11 décembre). */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3 pl-4">
        <span className="text-sm text-neutral-300">Comptes qui repartagent</span>
        <div className="flex items-center gap-2">
          <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => setN((x) => Math.max(1, x - 1))} aria-label="Un compte de moins" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-lg font-semibold text-neutral-300 hover:text-white">−</motion.button>
          <motion.span key={n} initial={{ scale: 1.4, color: '#ffffff' }} animate={{ scale: 1, color: '#dafc68' }} className={`${display} w-10 text-center text-3xl tabular-nums`}>{n}</motion.span>
          <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => setN((x) => Math.min(20, x + 1))} aria-label="Un compte de plus" className="flex h-9 items-center gap-1 rounded-full bg-empire px-3 text-sm font-semibold text-black hover:brightness-110"><Plus className="h-4 w-4" strokeWidth={3} /> Ajouter</motion.button>
        </div>
        {base > 0 && <p className="ml-auto text-right text-sm text-neutral-400"><motion.span key={`v${n}`} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={`${display} block text-2xl tabular-nums text-white`}>+{fmtViews(roundNice(per * n))} vues</motion.span>par post (≈ 30 % de ton post par compte)</p>}
      </div>
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(80%_60%_at_50%_0%,rgba(218,252,104,0.10),transparent_60%)] p-4">
        <div className="flex items-center justify-center gap-4">
          <div className="w-16 overflow-hidden rounded-xl ring-2 ring-empire shadow-[0_0_40px_rgba(218,252,104,0.25)]"><Thumb src={post?.thumb || profile.photo} className="aspect-[4/5] w-full" /></div>
          <div>
            <p className="text-[12px] font-semibold text-empire">Ton post</p>
            <p className="text-sm text-neutral-300">repart sur <span className="font-semibold tabular-nums text-white">{lit}</span> / {n} comptes</p>
            <p className={`${display} text-2xl tabular-nums`}>+{fmtViews(per * lit)}<span className="ml-1 text-xs font-normal tracking-normal text-neutral-500">vues</span></p>
          </div>
        </div>
        <div className={`mt-4 grid gap-2 ${n > 10 ? 'grid-cols-5 sm:grid-cols-10' : 'grid-cols-5'}`}>
          <AnimatePresence initial={false}>
            {accounts.map((a, i) => {
              const on = i < lit
              const video = a.net === 'instagram' || a.net === 'tiktok' || a.net === 'youtube' || a.net === 'facebook'
              return (
                <motion.div key={a.h} layout initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ duration: 0.3, ease }}
                  className={`relative min-w-0 rounded-lg border p-1 transition-colors ${on ? 'border-empire/50 bg-empire/[0.06]' : 'border-white/10 bg-white/[0.02]'}`}>
                  <p className="flex items-center gap-1 text-[8.5px] font-semibold [&_svg]:h-3 [&_svg]:w-3">
                    {a.net === 'mail' ? <Mail className="h-3 w-3 shrink-0 text-orange-400" /> : <span className="shrink-0"><NetIcon n={a.net} /></span>}
                    <span className="truncate">@{a.h}</span>
                  </p>
                  <motion.div initial={false} animate={{ opacity: on ? 1 : 0.15 }} transition={{ duration: 0.3 }} className="mt-1 overflow-hidden rounded">
                    {video ? <Thumb src={post?.thumb} className="aspect-[4/5] w-full" /> : (
                      <div className="flex aspect-[4/5] w-full flex-col gap-0.5 bg-white p-1">
                        <span className="text-[6px] font-bold text-neutral-500">{a.net === 'mail' ? 'Newsletter' : 'Post'}</span>
                        <span className="line-clamp-5 text-[6px] leading-[1.3] text-neutral-800">{caption || '…'}</span>
                      </div>
                    )}
                  </motion.div>
                  {i === lit && !still && <motion.span key={t} initial={{ scale: 0.9, opacity: 0.9 }} animate={{ scale: 1.12, opacity: 0 }} transition={{ duration: 0.6 }} className="pointer-events-none absolute inset-0 rounded-lg border-2 border-empire" />}
                  <p className={`mt-0.5 text-center text-[9px] tabular-nums ${on ? 'font-semibold text-empire' : 'text-neutral-600'}`}>{on ? `+${fmtViews(per)}` : '…'}</p>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
        <p className="mt-3 text-center text-[11px] text-neutral-500">Exemples de comptes de repartage. Chacun publie sur son réseau, au bon format.</p>
      </div>
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 10. Shooting photo IA                                                */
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

/** De vrais contenus faits avec Empire, un par emplacement : miniature YouTube IA, couverture de reel IA, photoshoots. Des exemples, pas le visage du visiteur. */
const SHOOT_EXAMPLES = [
  { src: '/maquette-v5/shoot-studio.jpg', ratio: 'aspect-square', label: 'Post LinkedIn' },
  { src: '/maquette-v5/yt-respire.jpg', ratio: 'aspect-video', label: 'Miniature YouTube' },
  { src: '/maquette-v5/ig/ig1.jpg', ratio: 'aspect-[9/16]', label: 'Couverture du reel' },
  { src: '/maquette-v5/shoot-cafe.jpg', ratio: 'aspect-[4/5]', label: 'Couverture du carrousel' },
]
function ShootExamples() {
  return (
    <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-4">
      {SHOOT_EXAMPLES.map((s) => (
        <div key={s.label} className="flex flex-col gap-1">
          <div className="overflow-hidden rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.src} alt="" className={`${s.ratio} w-full object-cover`} />
          </div>
          <p className="text-center text-[9px] text-neutral-500">{s.label}</p>
        </div>
      ))}
    </div>
  )
}

/** La photo de la séance, mise en situation : miniature YouTube, couverture de reel Instagram, image de post LinkedIn, story. */
function ShootUses({ src, title, name, avatar }: { src: string; title: string; name: string; avatar: string | null }) {
  const img = <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
  return (
    <div className="grid gap-3 sm:grid-cols-[1.6fr_1fr_1fr]">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-1.5">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="absolute inset-y-0 right-0 h-full w-[60%] object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent" />
          <p className="absolute left-3 top-1/2 w-[55%] -translate-y-1/2 text-[clamp(14px,2.4vw,22px)] font-black uppercase leading-[1.02] text-white">{title}<span className="text-empire">.</span></p>
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1 text-[10px] font-semibold text-white">12:04</span>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-neutral-400 [&_svg]:h-4 [&_svg]:w-4"><NetIcon n="youtube" /> Miniature YouTube</p>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="space-y-1.5">
        <div className="relative aspect-[9/16] overflow-hidden rounded-xl bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {img}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          <p className="absolute inset-x-2 top-[38%] rounded-md bg-white px-1.5 py-1 text-center text-[11px] font-black leading-tight text-black">{title}</p>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-neutral-400 [&_svg]:h-4 [&_svg]:w-4"><NetIcon n="instagram" /> Couverture de reel</p>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="space-y-1.5">
        <div className="flex aspect-[9/16] flex-col overflow-hidden rounded-xl bg-white text-neutral-900">
          <div className="flex items-center gap-1.5 p-2"><Avatar src={avatar} name={name} size="h-5 w-5" /><span className="truncate text-[10px] font-semibold">{name}</span></div>
          <p className="line-clamp-3 px-2 text-[10px] leading-snug">{title}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="relative mt-2 flex-1">{img}</div>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-neutral-400 [&_svg]:h-4 [&_svg]:w-4"><NetIcon n="linkedin" /> Image de post</p>
      </motion.div>
    </div>
  )
}

/** Les séances qu'Empire sait faire, chacune avec une vraie photo faite par Empire. */
const SHOOT_STYLES = [
  { id: 'studio', name: 'Studio pro', src: '/maquette-v5/shoot-studio.jpg', for: 'Photo de profil, posts LinkedIn' },
  { id: 'cafe', name: 'Café, au téléphone', src: '/maquette-v5/shoot-cafe.jpg', for: 'Reels, posts du quotidien' },
  { id: 'atelier', name: 'Au travail', src: '/maquette-v5/shoot-atelier.jpg', for: 'Coulisses, carrousels' },
  { id: 'librairie', name: 'Librairie', src: '/maquette-v5/shoot-librairie.jpg', for: 'Conseils, citations' },
  { id: 'veste', name: 'Élégant', src: '/maquette-v5/shoot-veste.jpg', for: 'Offres, pages de vente' },
]

const SHOOT_PLACES = ['Miniature YouTube', 'Couverture de reel', 'Image de post LinkedIn', 'Photo de profil']

function ShootTool({ profile, pay, requestAccount }: ToolCtx) {
  const [file, pick] = useLocalFile()
  const inputRef = useRef<HTMLInputElement>(null)
  const [style, setStyle] = useState<string | null>(null)
  const photo = file?.url || profile?.photo || null
  const name = profile?.name || 'Toi'
  // Sans choix, la séance défile toute seule ; un clic la fixe.
  const auto = useLoopStep(SHOOT_STYLES.length - 1, 2600, style)
  const cur = SHOOT_STYLES.find((x) => x.id === style) || SHOOT_STYLES[auto]
  const flashKey = `${cur.id}-${style ? 'p' : auto}`
  return (
    <ToolFrame label="Shooting photo IA" title="Une photo de toi. Toute une séance." promise="Tu donnes une photo prise au téléphone, tu choisis le style. Empire fait tes photos de séance, et l’image de chaque post." cta={{ text: `Créer mes photos « ${cur.name} »`, onClick: pay }}>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <div className="relative grid grid-cols-[auto_auto_1fr] items-center gap-4 overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(80%_70%_at_80%_50%,rgba(218,252,104,0.08),transparent_60%)] p-5">
        <button type="button" onClick={() => inputRef.current?.click()} className="group text-center">
          <div className="relative mx-auto h-24 w-24 overflow-hidden rounded-2xl ring-1 ring-white/15 sm:h-28 sm:w-28">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="" className="h-full w-full object-cover" />
            ) : <span className="flex h-full w-full items-center justify-center bg-white/[0.05]"><Upload className="h-5 w-5 text-neutral-400" /></span>}
          </div>
          <p className="mt-1.5 text-[11px] text-neutral-400 group-hover:text-white">{photo ? (file ? 'Ta photo · changer' : 'Ta photo de profil · changer') : 'Ajoute ta photo'}</p>
        </button>
        <motion.div animate={{ x: [0, 6, 0] }} transition={{ duration: 1.4, repeat: Infinity }}><ArrowRight className="h-5 w-5 text-empire" /></motion.div>
        <div className="relative mx-auto w-full max-w-[230px]">
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl ring-2 ring-empire/60 shadow-[0_30px_80px_rgba(0,0,0,0.5)]">
            <AnimatePresence mode="popLayout">
              <motion.img key={cur.id} src={cur.src} alt="" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease }} className="absolute inset-0 h-full w-full object-cover" />
            </AnimatePresence>
            <motion.span key={flashKey} className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
            <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold backdrop-blur">{cur.name}</span>
            <motion.span key={`use-${flashKey}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="absolute inset-x-2 bottom-2 rounded-lg bg-white/90 px-2 py-1 text-center text-[10px] font-semibold text-black">{cur.for}</motion.span>
          </div>
          {!photo && !profile && <p className="mt-2 text-center text-[11px] text-neutral-500">Exemple fait par Empire. Les tiennes ont ton visage.</p>}
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {SHOOT_STYLES.map((x) => (
          <button key={x.id} type="button" onClick={() => setStyle(x.id)} aria-pressed={x.id === cur.id} className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm font-semibold transition ${x.id === cur.id ? 'border-empire bg-empire/10 text-white' : 'border-white/10 text-neutral-400 hover:text-white'}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.src} alt="" className="h-6 w-6 rounded-full object-cover" />{x.name}
          </button>
        ))}
      </div>
      <p className="text-center text-xs text-neutral-500">Chaque photo sert partout : {SHOOT_PLACES.join(', ').toLowerCase()}.</p>
      {!profile && <NeedAccount requestAccount={requestAccount} why="Pour prendre ta photo de profil et ton nom." />}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 11. Liens suivis                                                    */
/* ------------------------------------------------------------------ */

type GuestLink = { url: string; slug: string; claim: string }
const randomToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

/**
 * Un vrai lien graab.me, créé tout de suite sans compte (le lien d'essai de l'onboarding d'Empire),
 * et un vrai clic compté : il ouvre son lien, le clic arrive dans Empire et s'affiche ici.
 */
/**
 * Ce que fait ton lien, en direct : il finit ton post, les clics arrivent de chaque réseau, jusqu'au rendez-vous
 * et à la vente. En boucle tant qu'il n'a pas créé le sien ; avec son lien, les chiffres repartent de zéro.
 */
function LinkLive({ short, real }: { short: string; real?: { clicks: number } }) {
  const t = useLoopStep(9, 650, short)
  const demo = !real
  const clicks = demo ? [0, 3, 7, 12, 18, 23, 29, 34, 37, 37][t] : real.clicks
  const rdv = demo ? (t >= 5 ? (t >= 7 ? 3 : 1) : 0) : 0
  const sale = demo && t >= 8 ? 1 : 0
  const nets: [Net, number][] = [['linkedin', 21], ['instagram', 9], ['threads', 7]]
  const fans = PEOPLE.slice(0, 5)
  return (
    <div className="grid items-stretch gap-4 sm:grid-cols-[1fr_1.15fr]">
      {/* Le post qui finit par le lien, et les gens qui cliquent */}
      <div className="relative overflow-hidden rounded-2xl bg-white p-4 text-neutral-900">
        <div className="flex items-center gap-2"><span className="[&_svg]:h-4 [&_svg]:w-4"><NetIcon n="linkedin" /></span><span className="text-xs font-semibold text-neutral-500">Ton post, tel qu’il sort</span></div>
        <p className="mt-2 text-[13px] leading-snug text-neutral-700">…et c’est exactement ce qui a tout changé pour mes clients.</p>
        <motion.p key={short} initial={{ backgroundColor: 'rgba(218,252,104,0.9)' }} animate={{ backgroundColor: 'rgba(218,252,104,0)' }} transition={{ duration: 1.4 }} className="mt-2 w-fit rounded px-1 text-[13px] font-semibold text-sky-700">Réserve ton appel : {short}</motion.p>
        <div className="mt-4 flex items-center">
          {fans.map((f, i) => (
            <motion.img key={f.name} src={f.photo} alt="" initial={false} animate={{ opacity: demo ? (t > i ? 1 : 0.15) : 0.15, y: demo && t === i + 1 ? [-10, 0] : 0, scale: demo && t > i ? 1 : 0.85 }} transition={{ duration: 0.35 }}
              className="-ml-2 h-8 w-8 max-w-none rounded-full border-2 border-white object-cover first:ml-0" />
          ))}
          <span className="ml-2 text-xs text-neutral-500">{demo ? 'cliquent sur ton lien' : 'en attente de tes premiers clics'}</span>
        </div>
        {demo && t >= 1 && t <= 7 && (
          <motion.span key={t} initial={{ opacity: 0, y: 0, scale: 0.6 }} animate={{ opacity: [0, 1, 0], y: -28, scale: 1 }} transition={{ duration: 0.65 }} className="absolute right-4 top-1/2 rounded-full bg-empire px-2 py-0.5 text-[11px] font-bold text-black">+1 clic</motion.span>
        )}
      </div>
      {/* Le suivi : clics, d'où ils viennent, rendez-vous, vente */}
      <div className="rounded-2xl border border-white/10 bg-[#111113] p-4">
        <div className="flex items-baseline justify-between">
          <p className="text-xs font-semibold text-neutral-400">{short}</p>
          <span className="flex items-center gap-1 text-[10px] font-semibold text-empire"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-empire" /> En direct</span>
        </div>
        <p className={`${display} mt-1 text-4xl tabular-nums`}>{clicks}<span className="ml-1.5 text-sm font-normal tracking-normal text-neutral-400">clics</span></p>
        <div className="mt-3 space-y-1.5">
          {nets.map(([n, v]) => (
            <div key={n} className="flex items-center gap-2 text-xs">
              <span className="[&_svg]:h-3.5 [&_svg]:w-3.5"><NetIcon n={n} /></span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><motion.i className="block h-full rounded-full bg-white/70" animate={{ width: `${demo ? Math.min(100, (clicks / 37) * (v / 21) * 100) : 0}%` }} transition={{ duration: 0.5 }} /></div>
              <span className="w-5 text-right tabular-nums text-neutral-400">{demo ? Math.round((clicks / 37) * v) : 0}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <motion.div animate={{ scale: rdv ? [1, 1.06, 1] : 1 }} key={`r${rdv}`} className={`rounded-xl p-2.5 ${rdv ? 'bg-white text-black' : 'bg-white/[0.04]'}`}><p className="text-xl font-semibold tabular-nums">{rdv}</p><p className={`text-[11px] ${rdv ? 'text-neutral-500' : 'text-neutral-500'}`}>rendez-vous</p></motion.div>
          <motion.div animate={{ scale: sale ? [1, 1.1, 1] : 1 }} key={`s${sale}`} className={`rounded-xl p-2.5 ${sale ? 'bg-empire text-black' : 'bg-white/[0.04]'}`}><p className="text-xl font-semibold tabular-nums">{sale ? '800 €' : '0 €'}</p><p className="text-[11px] text-neutral-500">{sale ? '1 vente' : 'ventes'}</p></motion.div>
        </div>
      </div>
    </div>
  )
}

/** Un lien créé sans compte est gardé 48 h (après, il ne redirige plus) : le compte à rebours le dit. */
function LinkKeptFor({ at }: { at: number }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  const left = Math.max(0, at + 48 * 3600 * 1000 - now)
  const h = Math.floor(left / 3600000)
  const m = Math.floor((left % 3600000) / 60000)
  const sec = Math.floor((left % 60000) / 1000)
  const pad = (x: number) => String(x).padStart(2, '0')
  return (
    <div className="flex items-center gap-3 rounded-xl border border-amber-300/30 bg-amber-300/[0.06] px-4 py-2.5">
      <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-300" /></span>
      <p className="text-[13px] text-neutral-200">Ton lien est gardé encore <span className="font-mono font-semibold tabular-nums text-white">{pad(h)}:{pad(m)}:{pad(sec)}</span>. Crée ton compte pour le garder pour toujours.</p>
    </div>
  )
}

function LinkTool({ pay, profile }: ToolCtx) {
  const [url, setUrl] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [link, setLink] = useState<GuestLink | null>(null)
  const [clicks, setClicks] = useState(0)
  const [waiting, setWaiting] = useState<string | null>(null)
  const [lastAt, setLastAt] = useState<string | null>(null)
  const [linkAt, setLinkAt] = useState(0)
  const valid = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(url.trim())
  const showErr = tried && !!url.trim() && !valid

  const create = async () => {
    setTried(true)
    if (!valid || busy) return
    setBusy(true); setErr('')
    try {
      const r = await fetch('/api/maquette/link', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: url.trim() }) })
      const j = await r.json().catch(() => ({}))
      if (r.ok && j?.slug && j?.claim) {
        setLink({ url: j.url, slug: j.slug, claim: j.claim }); setClicks(0); setLastAt(null); setLinkAt(Date.now())
        // Gardé pour la visite : les autres outils (vente, mot-clé) disent « ton lien est ajouté » au lieu de le redemander.
        try { sessionStorage.setItem(GUEST_LINK_KEY, j.url) } catch { /* rien */ }
      }
      else setErr(j?.error || 'Ton lien n’a pas pu être créé. Réessaie.')
    } catch { setErr('Le serveur ne répond pas. Réessaie dans un instant.') }
    setBusy(false)
  }

  // Après une ouverture : on attend que le clic arrive dans Empire (60 s au plus).
  useEffect(() => {
    if (!waiting || !link) return
    let stop = false
    const t0 = Date.now()
    const tick = async () => {
      if (stop) return
      try {
        const r = await fetch(`/api/maquette/link?slug=${link.slug}&claim=${link.claim}&token=${waiting}`)
        const j = await r.json().catch(() => ({}))
        if (j?.recorded) {
          setClicks((c) => c + 1)
          setLastAt(j.recordedAt ? new Date(j.recordedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'à l’instant')
          setWaiting(null); return
        }
      } catch { /* on réessaie */ }
      if (Date.now() - t0 < 60_000) setTimeout(tick, 2500); else setWaiting(null)
    }
    const first = setTimeout(tick, 1500)
    return () => { stop = true; clearTimeout(first) }
  }, [waiting, link])

  const open = () => {
    if (!link) return
    const token = randomToken()
    setWaiting(token)
    window.open(`${link.url}?onboarding_test=${token}`, '_blank', 'noopener,noreferrer')
  }
  const short = link?.url ? `https://${link.url.replace(/^https?:\/\//, '')}` : ''

  return (
    <ToolFrame label="Liens suivis" title="Chaque post finit par ton lien." promise="Donne l’adresse où tu veux envoyer les gens. Empire crée ton vrai lien graab.me : chaque clic est compté, jusqu’au rendez-vous et à la vente." cta={link ? { text: 'Créer mon compte et garder ce lien', onClick: pay } : null}>
      {/* Une fois le lien créé, le formulaire s'efface : un seul bouton à l'écran, celui qui teste le lien. */}
      {!link ? (
        <form noValidate onSubmit={(e) => { e.preventDefault(); create() }} className="space-y-3">
          <LinkLive short={`https://graab.me/${profile ? slugOf(profile.handle) : 'toi'}`} />
          {/* Le champ en bas, bien visible : c'est là qu'il agit. */}
          <div className={`rounded-2xl border bg-[#101012] p-3 shadow-[0_0_0_4px_rgba(218,252,104,0.06)] ${showErr ? 'border-amber-300/60' : 'border-empire/40'}`}>
            <p className="px-1 text-[13px] font-semibold">Où veux-tu envoyer les gens ?</p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <span className="relative flex-1">
                <LinkIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-empire" />
                <input value={url} onChange={(e) => { setUrl(e.target.value); setErr('') }} onBlur={() => { if (url.trim()) setTried(true) }}
                  placeholder="calendly.com/toi, ta page d’offre, ton site" autoCapitalize="none" aria-invalid={showErr}
                  className="h-12 w-full rounded-xl border border-white/10 bg-black/50 pl-10 pr-3 text-[15px] text-white placeholder:text-neutral-600 focus:border-empire/70 focus:outline-none" />
              </span>
              <button type="submit" disabled={!url.trim() || busy} className={`${btnGreen} h-12 shrink-0`}>{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> On crée…</> : <>Créer mon lien <ArrowRight className="h-4 w-4" /></>}</button>
            </div>
            {showErr && <p data-link-error className="mt-2 px-1 text-sm text-amber-200/90">Colle une adresse complète, par exemple calendly.com/toi</p>}
            {err && <p className="mt-2 px-1 text-sm text-amber-200/90">{err}</p>}
          </div>
        </form>
      ) : <button type="button" onClick={() => setLink(null)} className="text-sm text-neutral-500 underline-offset-4 hover:text-white hover:underline">Changer d’adresse</button>}
      {link && (
        <>
          {/* Son lien, et un seul bouton pour le tester : le clic s'affiche juste en dessous. */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`${card} flex flex-wrap items-center gap-3 border-empire/30 p-4`}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-empire"><LinkIcon className="h-5 w-5 text-black" /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-lg font-semibold">{short}</p>
              <p className="truncate text-xs text-neutral-400" role="status">
                {waiting ? <span className="inline-flex items-center gap-1.5"><Loader2 className="h-3 w-3 animate-spin text-empire" /> On attend ton clic…</span>
                  : lastAt ? <span className="text-empire">{clicks} clic{clicks > 1 ? 's' : ''} compté{clicks > 1 ? 's' : ''}</span>
                    : <>vers {url.trim().replace(/^https?:\/\//i, '')}</>}
              </p>
            </div>
            <button type="button" onClick={open} className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-white hover:bg-white/5">Tester</button>
          </motion.div>
          <LinkKeptFor at={linkAt} />
          <LinkLive short={short} real={{ clicks }} />
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 12. DM par mot-clé                                                  */
/* ------------------------------------------------------------------ */

const KW_SUGGEST = ['GUIDE', 'LIEN', 'OUI', 'PDF', 'GO']

function KeywordTool({ profile, pay, requestAccount }: ToolCtx) {
  const [kw, setKw] = useState('GUIDE')
  const [res, setRes] = useState('')
  const [scope, setScope] = useState<'all' | 'one'>('all')
  const word = kw.trim().toUpperCase().replace(/\s+/g, '').slice(0, 20)
  const shown = word || 'GUIDE'
  // Ce qui se passe chez la personne, en boucle : elle commente, tu réponds, elle reçoit, elle donne son email.
  const t = useLoopStep(5, 1500, shown)
  if (!profile) return (
    <ToolFrame label="DM par mot-clé" title="Il commente un mot. Il reçoit ta ressource." promise="Choisis un mot-clé. Empire répond sous le commentaire et envoie ta ressource en privé.">
      <NeedAccount requestAccount={requestAccount} why="Pour l’essayer sous un de tes vrais posts." />
    </ToolFrame>
  )
  const post = topPost(profile)
  const link = res.trim() ? (/^https?:\/\//i.test(res.trim()) ? res.trim() : `https://${res.trim()}`) : guestLinkShort()
  const me = profile.firstName || profile.name || profile.handle
  const fan = PEOPLE[0]
  return (
    <ToolFrame label="DM par mot-clé" title={`Il commente « ${shown} ». Il reçoit ta ressource en privé.`} promise="Tu choisis un mot. Quand quelqu’un le commente, Empire lui répond, lui envoie ta ressource en message privé et récupère son email." cta={word ? { text: `Envoyer ma ressource à chaque « ${word} »`, onClick: pay } : null}>
      {!post ? <NoPosts /> : (
        <div className="grid items-start gap-8 sm:grid-cols-[1fr_auto]">
          <div className="space-y-5">
            <div>
              <p className="text-sm text-neutral-400">Le mot à commenter</p>
              <input value={kw} onChange={(e) => setKw(e.target.value.toUpperCase().replace(/\s+/g, '').slice(0, 20))} placeholder="GUIDE" aria-label="Mot-clé"
                className="mt-1 w-full border-b-2 border-empire/60 bg-transparent pb-1 text-5xl font-black uppercase tracking-tight text-white placeholder:text-neutral-700 focus:border-empire focus:outline-none" />
              <div className="mt-3 flex flex-wrap gap-1.5">{KW_SUGGEST.map((w) => <button key={w} type="button" onClick={() => setKw(w)} className={`rounded-full px-3 py-1 text-xs font-semibold ${word === w ? 'bg-empire text-black' : 'bg-white/[0.06] text-neutral-300 hover:bg-white/10'}`}>{w}</button>)}</div>
            </div>
            <div>
              <p className="text-sm text-neutral-400">Ce qu’il reçoit en privé</p>
              <input value={res} onChange={(e) => setRes(e.target.value)} placeholder={guestLinkShort() || 'Le lien de ton guide, ta page, ta vidéo…'} autoCapitalize="none" className={`${field} mt-1`} />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {([['all', 'Sous tous mes posts'], ['one', 'Sous mon post le plus vu']] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => setScope(k)} className={`rounded-full border px-3 py-1.5 ${scope === k ? 'border-empire bg-empire/15 text-white' : 'border-white/15 text-neutral-400 hover:text-white'}`}>{l}</button>
              ))}
              <span className="flex items-center gap-1 text-neutral-500 [&_svg]:h-4 [&_svg]:w-4"><NetIcon n="instagram" /><NetIcon n="facebook" /> Instagram et Facebook</span>
            </div>
          </div>

          <div className="sm:-mt-2"><MiniPhone>
            <div className="relative h-[470px] overflow-hidden text-[12px]">
              {/* Son reel, en plein écran et cadré en haut : on voit la vidéo, les commentaires passent dessous. */}
              <Thumb src={post.thumb} className="absolute inset-0 h-full w-full object-top" />
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/85" />
              <div className="absolute inset-x-0 top-7 flex items-center gap-2 px-3 py-1.5 text-white"><Avatar src={profile.photo} name={me} size="h-6 w-6" /><span className="font-semibold drop-shadow">{profile.handle}</span></div>
              <div className="absolute inset-x-0 bottom-3 space-y-2 px-3 text-white">
                <p className="w-fit rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">Commente <span className="rounded bg-[#dafc68] px-1 font-black text-black">{shown}</span> et je te l’envoie</p>
                <AnimatePresence>
                  {t >= 1 && <motion.div key="c" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2">
                    <img src={fan.photo} alt="" className="h-6 w-6 rounded-full object-cover" /><p className="drop-shadow"><b>{fan.name.toLowerCase()}.pro</b> <span className="rounded bg-[#dafc68] px-1 font-bold text-black">{shown}</span></p>
                  </motion.div>}
                  {t >= 2 && <motion.div key="r" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="ml-7 flex items-center gap-2">
                    <Avatar src={profile.photo} name={me} size="h-5 w-5" /><p className="drop-shadow"><b>{profile.handle}</b> Je t’envoie ça en privé.</p>
                  </motion.div>}
                </AnimatePresence>
              </div>
              {/* Le message privé : un écran à part, comme dans Instagram (jamais à moitié par-dessus la vidéo). */}
              <AnimatePresence>
                {t >= 3 && (
                  <motion.div key="dm" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.4, ease }} className="absolute inset-0 flex flex-col bg-white pt-7 text-[#17191c]">
                    <p className="flex items-center gap-2 border-b border-neutral-100 px-3 pb-2.5 font-semibold"><Avatar src={profile.photo} name={me} size="h-7 w-7" /><span className="leading-tight">{me}<span className="block text-[10px] font-normal text-neutral-400">Message privé</span></span></p>
                    <div className="flex flex-1 flex-col justify-end gap-1.5 px-3 pb-3">
                      <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-neutral-100 px-3 py-2">Voici ta ressource :<br /><span className="break-all font-semibold text-sky-600 underline">{link || 'ton-lien'}</span></p>
                      {t >= 4 && <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="max-w-[85%] rounded-2xl rounded-bl-md bg-neutral-100 px-3 py-2">Tu me laisses ton email pour la suite ?</motion.p>}
                      {t >= 5 && <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="ml-auto w-fit rounded-2xl rounded-br-md bg-[#3797f0] px-3 py-2 text-white">{fan.name.toLowerCase()}@gmail.com</motion.p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </MiniPhone></div>
        </div>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 13. Bienvenue aux abonnés                                                */
/* ------------------------------------------------------------------ */

const WELCOME_NETS = [
  { n: 'instagram', l: 'Instagram' },
  { n: 'linkedin', l: 'LinkedIn' },
  { n: 'tiktok', l: 'TikTok' },
  { n: 'youtube', l: 'YouTube' },
] as const

function WelcomeTool({ profile, pay, requestAccount }: ToolCtx) {
  const [msg, setMsg] = useState<string | null>(null)
  const [nets, setNets] = useState<Record<string, boolean>>({ instagram: true, linkedin: true, tiktok: true, youtube: false })
  // Ce qui se passe, en boucle : il s'abonne, il reçoit ton bonjour, il répond, il devient un contact.
  // Deux tours : sur Instagram, puis sur LinkedIn.
  const tt = useLoopStep(7, 1600)
  const t = tt % 4
  const li = tt >= 4
  if (!profile) return (
    <ToolFrame label="Bienvenue aux abonnés" title="Chaque nouvel abonné reçoit un message de toi." promise="Tu écris ton message une fois. Chaque nouvel abonné le reçoit en privé.">
      <NeedAccount requestAccount={requestAccount} why="Pour envoyer ton message depuis ton compte." />
    </ToolFrame>
  )
  // Signé de son prénom, et de son métier s'il en a un vrai (jamais une catégorie Instagram comme « Community »).
  const def = `Salut {prénom}, merci pour le follow !\nTu es là pour quoi ?\n1. Consommer du contenu gratuit\n2. Créer du contenu pour ta boîte\n3. Autre chose\nTiens-moi au courant, à bientôt.\n${profile.firstName}`
  const text = msg ?? def
  const on = WELCOME_NETS.filter((x) => nets[x.n])
  const fan = PEOPLE[3]
  return (
    <ToolFrame label="Bienvenue aux abonnés" title="Chaque nouvel abonné reçoit un message de toi." promise="Tu écris ton message une fois. L’app Empire sur ton Mac l’envoie à chaque nouvel abonné, depuis ton compte. S’il répond, il arrive dans tes contacts." cta={on.length ? { text: 'Installer l’app Empire sur mon Mac', onClick: pay } : null}>
      <div className="grid items-start gap-8 sm:grid-cols-[1fr_auto]">
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {WELCOME_NETS.map((x) => {
              const v = !!nets[x.n]
              return (
                <button key={x.n} type="button" onClick={() => setNets((c) => ({ ...c, [x.n]: !c[x.n] }))} aria-pressed={v}
                  className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition ${v ? 'border-empire bg-empire/10 text-white' : 'border-white/15 text-neutral-500 hover:text-white'}`}>
                  <span className={`[&_svg]:h-4 [&_svg]:w-4 ${v ? '' : 'opacity-50 grayscale'}`}><NetIcon n={x.n} /></span>{x.l}{v && <Check className="h-3.5 w-3.5 text-empire" strokeWidth={3} />}
                </button>
              )
            })}
          </div>
          <ol className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
            {['Quelqu’un s’abonne', 'Il reçoit ton message en privé', 'Il te répond', 'Il arrive dans tes contacts Empire'].map((x, i) => (
              <li key={x} className={`flex items-center gap-3 text-sm transition ${t >= i ? 'text-white' : 'text-neutral-600'}`}>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${t > i ? 'bg-empire text-black' : t === i ? 'bg-white text-black' : 'bg-white/10'}`}>{t > i ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}</span>{x}
              </li>
            ))}
          </ol>
          <label className="block">
            <span className="text-sm text-neutral-400">Ton message</span>
            <textarea value={text} onChange={(e) => setMsg(e.target.value)} rows={7} className={`${field} mt-1 resize-none text-[14px] leading-snug`} />
            <span className="mt-1 block text-xs text-neutral-500">{'{prénom}'} devient le prénom de l’abonné.</span>
          </label>
          <p className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-neutral-300">
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-white" aria-hidden><path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.2 1-4 2.5-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.6-1-2.6-4zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z" /></svg>
            Ça tourne dans l’app Empire sur ton Mac, depuis ton compte.
          </p>
        </div>

        <div className="sm:-mt-6">
        <MiniPhone>
          <div key={li ? 'li' : 'ig'} className="relative h-[470px] overflow-hidden bg-[#f6f6f3] px-3 pt-8 text-[11.5px]">
            <p className="mb-2 flex items-center justify-center gap-1.5 text-[10px] font-semibold text-neutral-500 [&_svg]:h-3.5 [&_svg]:w-3.5"><NetIcon n={li ? 'linkedin' : 'instagram'} /> {li ? 'LinkedIn' : 'Instagram'}</p>
            <AnimatePresence>
              {t >= 0 && <motion.div key="n" initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 rounded-2xl bg-white p-2.5 shadow-sm">
                <img src={fan.photo} alt="" className="h-8 w-8 rounded-full object-cover" /><p className="min-w-0 flex-1 leading-tight"><b>{li ? fan.name + ' Martin' : `${fan.name.toLowerCase()}.pro`}</b> {li ? 'vous suit désormais' : 'a commencé à te suivre'}</p><span className={`rounded-md px-2 py-1 text-[10px] font-semibold text-white ${li ? 'bg-[#0a66c2]' : 'bg-[#3797f0]'}`}>{li ? 'Message' : 'Suivre'}</span>
              </motion.div>}
            </AnimatePresence>
            <div className="mt-3 space-y-2">
              <p className="flex items-center gap-2 border-b border-neutral-200 pb-2 font-semibold"><img src={fan.photo} alt="" className="h-6 w-6 rounded-full object-cover" /> {li ? `${fan.name} Martin` : fan.name}</p>
              <AnimatePresence>
                {t >= 1 && <motion.p key="m" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`ml-auto w-fit max-w-[90%] whitespace-pre-line rounded-2xl rounded-br-md px-3 py-2 text-white ${li ? 'bg-[#0a66c2]' : 'bg-[#3797f0]'}`}>{text.replace(/\{pr[ée]nom\}/gi, fan.name)}</motion.p>}
                {t >= 2 && <motion.p key="r" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-fit max-w-[88%] rounded-2xl rounded-bl-md bg-white px-3 py-2">2, je veux créer du contenu pour ma boîte</motion.p>}
              </AnimatePresence>
            </div>
            <AnimatePresence>
              {t >= 3 && (
                <motion.div key="lead" initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="absolute inset-x-3 bottom-4 rounded-2xl bg-[#111] p-3 text-white">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#dafc68]"><Check className="h-3.5 w-3.5" strokeWidth={3} /> Nouveau contact dans Empire</p>
                  <p className="mt-1.5 flex items-center gap-2"><img src={fan.photo} alt="" className="h-7 w-7 rounded-full object-cover" /><span><b>{fan.name}</b><span className="block text-[10.5px] text-neutral-400">veut créer du contenu pour sa boîte</span></span></p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </MiniPhone>
        </div>
      </div>
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 14. Newsletter de vente                                                 */
/* ------------------------------------------------------------------ */

const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.'

function MailTool({ profile, pay, requestAccount }: ToolCtx) {
  const [sel, setSel] = useState<string | undefined>(undefined)
  const ins = useInsight()
  if (!profile) return (
    <ToolFrame label="Newsletter de vente" title="Ton post devient une newsletter." promise="Choisis un de tes posts. Tu vois la newsletter qu’il devient.">
      <NeedAccount requestAccount={requestAccount} why="Pour partir d’un de tes vrais posts." />
    </ToolFrame>
  )
  const posts = captionedPosts(profile.posts)
  const post = posts.find((p) => p.id === (sel ?? ins.postId)) || posts[0]
  // La newsletter écrite par Empire pour CE post. On montre son titre ; le reste est écrit, et se lit avec un compte.
  const nl = ins.value && (ins.postId ?? posts[0]?.id) === post?.id ? ins.value.newsletter : null
  const writing = ins.loading && !nl
  const title = nl?.subject || (post ? firstSentence(post.caption, 110) : '')
  const body = nl?.body?.replace(/^Bonjour,?\s*/i, '') || (post ? stripTrailingTags(postCaption(post.caption).replace(/[ \t]+/g, ' ')) : '')
  const pubName = `La lettre de ${profile.firstName || profile.name || profile.handle}`
  // Le sous-titre : la première phrase du texte qui ne reprend pas le titre.
  const subtitle = firstSentence(body.split(/\n+/).find((l) => l.trim() && !title.startsWith(l.trim().slice(0, 20))) || '', 140)
  const today = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
  const readMin = Math.max(2, Math.round(body.split(/\s+/).length / 200) + 2)
  // Le corps ne répète pas le sous-titre qu'on vient d'afficher.
  const bodyShown = subtitle && body.trim().startsWith(subtitle.replace(/[.…]+$/, '').slice(0, 40)) ? body.trim().slice(body.trim().indexOf('\n') > 0 ? body.trim().indexOf('\n') : subtitle.length).trim() || body : body
  return (
    <ToolFrame label="Newsletter de vente" title="Ta newsletter de vente, qui t’amène des rendez-vous." promise="Choisis un de tes posts. Empire en écrit une newsletter qui vend, avec ton lien de rendez-vous." cta={post && !writing ? { text: 'Lire ma newsletter en entier', onClick: pay } : null}>
      {!post ? <p className={`${card} p-4 text-sm text-neutral-400`}>Aucun de tes derniers posts n’a de légende assez longue pour une newsletter.</p> : (
        <div className="grid gap-4 sm:grid-cols-[96px_1fr]">
          {/* Ses posts en colonne, à côté de la newsletter : tout tient sans défiler. */}
          <div className="flex gap-2 overflow-x-auto sm:flex-col sm:overflow-visible">
            {posts.slice(0, 4).map((p) => {
              const on = p.id === post.id
              return (
                <button key={p.id} type="button" onClick={() => { setSel(p.id); ins.pick?.(p.id) }} aria-pressed={on} className={`relative w-20 shrink-0 overflow-hidden rounded-xl border-2 transition sm:w-full ${on ? 'border-empire' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                  <Thumb src={p.thumb} className="aspect-[4/5] w-full" />
                  <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1 py-0.5 text-[9px] font-semibold tabular-nums">{fmtStat(p, profile)}</span>
                </button>
              )
            })}
          </div>
          {/* Une vraie page Substack : la publication en haut, le titre en serif, l'auteur, puis le texte. */}
          <div className="overflow-hidden rounded-2xl bg-white text-[#363737] shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between border-b border-[#e6e6e6] px-5 py-3">
              <div className="flex items-center gap-2.5"><Avatar src={profile.photo} name={profile.name} size="h-8 w-8" /><span className="font-serif text-[17px] font-bold text-black">{pubName}</span></div>
              <span className="rounded-md bg-[#ff6719] px-3.5 py-1.5 text-[13px] font-semibold text-white">S’abonner</span>
            </div>
            <article className="mx-auto max-w-[620px] px-5 pb-5 pt-5 sm:px-8">
              {writing ? <p className="h-9 w-4/5 animate-pulse rounded bg-neutral-200" /> : <motion.h3 key={title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="line-clamp-3 font-serif text-[24px] font-bold leading-[1.15] tracking-[-0.01em] text-black sm:text-[27px]">{title}</motion.h3>}

              <div className="mt-3.5 flex items-center gap-2.5">
                <Avatar src={profile.photo} name={profile.name} size="h-9 w-9" />
                <div className="min-w-0 text-[13px]">
                  <p className="font-semibold text-black">{profile.name}</p>
                  <p className="text-[#757575]">{today} · {readMin} min de lecture</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-4 border-y border-[#e6e6e6] py-1.5 text-[#757575]">
                <Heart className="h-[18px] w-[18px]" /><MessageCircle className="h-[18px] w-[18px]" /><Repeat2 className="h-[18px] w-[18px]" /><span className="ml-auto"><Share className="h-[18px] w-[18px]" /></span>
              </div>
              {/* Le texte n'est pas montré : il est écrit dans son compte. Ici, un faux texte flouté. */}
              <div className="relative mt-3.5 max-h-[120px] select-none overflow-hidden" aria-hidden>
                <p className="font-serif text-[16px] leading-[1.65] text-[#363737] blur-[5px]">{LOREM}</p>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-white" />
              </div>
            </article>
          </div>
        </div>
      )}
    </ToolFrame>
  )
}

/** Un bouton vert dans la page : tant qu'il est à l'écran, la barre du bas se cache (même règle que `Locked`). */
function InlineCta({ text, onClick }: { text: string; onClick: () => void }) {
  const register = useContext(InlineCtaCtx)
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const el = btn.current
    if (!el || !register) return
    return register(el)
  }, [register])
  return <button ref={btn} type="button" data-inline-cta onClick={onClick} className={`${btnGreen} px-5 py-2.5 text-sm`}>{text} <ArrowRight className="h-4 w-4" /></button>
}

/* ------------------------------------------------------------------ */
/* 15. Posts de vente automatiques                                          */
/* ------------------------------------------------------------------ */

/** De vrais contenus de vente faits avec Empire, un par type. Des exemples, pas les posts bruts du visiteur. */
const SALE_EXAMPLES = ['/maquette-v5/t-35ans.jpg', '/maquette-v5/ig/ig-hero.jpg', '/maquette-v5/ig/ig5.jpg', '/maquette-v5/ig/ig2.jpg']
const SALE_TYPES = ['Carrousel de vente', 'Reel de vente', 'Post de vente', 'Story de vente']
function SaleExamples() {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {SALE_EXAMPLES.map((src, i) => (
        <div key={i} className={`${card} min-w-0 overflow-hidden`}>
          <div className="relative">
            <Thumb src={src} className="aspect-[4/5] w-full" />
            <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold text-white">{SALE_TYPES[i]}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
/**
 * Ses contenus de vente, montrés tels qu'ils sortent : carrousel, reel, post et story, avec sa photo, son offre et son mot.
 * Les textes sont des modèles d'Empire remplis avec ce qu'il a tapé : rien sur lui n'est inventé.
 */
const SALE_DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const SALE_DAYS_LONG = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
type SalePlan = { on: boolean; day: number }

function saleNodes(profile: Profile, word: string, what: string, link: string): { type: string; node: ReactNode }[] {
  const photo = profile.photo
  const name = profile.name || `@${profile.handle}`
  const top = topPost(profile)
  const offer = what.trim().replace(/[.!…\s]+$/, '') || 'mon accompagnement'
  const href = link || `https://graab.me/${slugOf(profile.handle)}`
  const frame = 'relative aspect-[4/5] w-full overflow-hidden rounded-xl'
  const items: { type: string; node: ReactNode }[] = [
    {
      type: 'Carrousel de vente',
      node: (
        <div className={`${frame} flex flex-col justify-between bg-[#111] p-3`}>
          <div className="flex items-center gap-1.5"><Avatar src={photo} name={name} size="h-5 w-5" /><span className="truncate text-[9px] font-semibold text-white">{name}</span><span className="ml-auto rounded bg-white/15 px-1 text-[8px] text-white">1/5</span></div>
          <p className="text-[15px] font-black leading-[1.05] text-white">Ce que je fais pour toi<span className="text-empire">.</span></p>
          <div>
            <p className="line-clamp-2 text-[10px] text-neutral-300">{offer}</p>
            <div className="mt-2 flex items-center justify-between"><span className="flex gap-0.5">{[0, 1, 2, 3, 4].map((k) => <i key={k} className={`block h-1 w-1 rounded-full ${k ? 'bg-white/30' : 'bg-empire'}`} />)}</span><span className="text-[9px] font-semibold text-empire">Swipe →</span></div>
          </div>
        </div>
      ),
    },
    {
      type: 'Reel de vente',
      node: (
        <div className={frame}>
          <Thumb src={photo || top?.thumb} className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/70" />
          <p className="absolute inset-x-2 top-1/3 rounded-md bg-white px-1.5 py-1 text-center text-[10px] font-bold leading-tight text-black">Commente « {word} » : je t’envoie tout</p>
          <p className="absolute inset-x-2 bottom-2 line-clamp-2 text-[9px] text-white">{offer}</p>
        </div>
      ),
    },
    {
      type: 'Post de vente',
      node: (
        <div className={`${frame} flex flex-col bg-white p-3 text-neutral-900`}>
          <div className="flex items-center gap-1.5"><Avatar src={photo} name={name} size="h-6 w-6" /><div className="min-w-0"><p className="truncate text-[10px] font-semibold">{name}</p><p className="text-[8px] text-neutral-500">À l’instant</p></div></div>
          <p className="mt-2 line-clamp-6 whitespace-pre-line text-[10px] leading-snug">Tu veux avancer sur {offer.toLowerCase()} ?{'\n'}Je t’explique comment je travaille, et ce que tu en retires.{'\n\n'}Commente <b>{word}</b> : je t’envoie les détails en privé.</p>
          <p className="mt-auto truncate text-[9px] font-semibold text-sky-700">{href}</p>
        </div>
      ),
    },
    {
      type: 'Story de vente',
      node: (
        <div className={frame}>
          <Thumb src={photo || top?.thumb} className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />
          <div className="absolute inset-x-0 top-2 mx-2 flex gap-0.5">{[0, 1, 2].map((k) => <i key={k} className={`block h-0.5 flex-1 rounded ${k ? 'bg-white/40' : 'bg-white'}`} />)}</div>
          <p className="absolute inset-x-3 top-1/3 text-center text-[12px] font-black leading-tight text-white">{offer}</p>
          <span className="absolute inset-x-6 bottom-6 flex items-center justify-center gap-1 rounded-lg bg-white py-1 text-[9px] font-bold text-sky-700"><LinkIcon className="h-2.5 w-2.5" /> {href.split('/')[0]}</span>
        </div>
      ),
    },
  ]
  return items
}

function SalesTool({ profile, pay, requestAccount }: ToolCtx) {
  const comp = useCompetitors()
  const [what] = useState(() => (comp.niche || realJob(profile) || '').trim())
  const had = useMemo(() => guestLinkShort(), [])
  // Ce qu'Empire publie pour vendre, et quel jour : il choisit.
  const [plan, setPlan] = useState<SalePlan[]>([{ on: true, day: 1 }, { on: true, day: 3 }, { on: false, day: 0 }, { on: true, day: 5 }])
  // Le contenu montré en grand : il tourne tout seul, lentement, jusqu'à ce qu'il en choisisse un.
  const [sel, setSel] = useState(0)
  const [picked, setPicked] = useState(false)
  const still = useReducedMotion()
  useEffect(() => {
    if (picked || still) return
    const id = setInterval(() => setSel((x) => (x + 1) % 4), 4200)
    return () => clearInterval(id)
  }, [picked, still])
  if (!profile) return (
    <ToolFrame label="Posts de vente automatiques" title="Tes posts de vente republiés chaque semaine." promise="Carrousel, reel, post, story de vente : republiés chaque semaine avec ton mot à commenter.">
      <div className="space-y-2">
        <SectionTitle sub="De vrais contenus de vente faits avec Empire.">Ton mois de vente</SectionTitle>
        <SaleExamples />
      </div>
      <NeedAccount requestAccount={requestAccount} why="Ajoute ton compte : Empire fait tes contenus de vente avec ta photo, sous ton @." />
    </ToolFrame>
  )
  const items = saleNodes(profile, 'DEMO', what, had)
  const nOn = plan.filter((x) => x.on).length
  const cur = items[sel]
  const p = plan[sel]
  return (
    <ToolFrame label="Posts de vente automatiques" title="Tes posts de vente republiés chaque semaine." promise="Empire fait ton carrousel, ton reel, ton post et ta story de vente, avec ta photo et ton lien. Ils repartent chaque semaine, au jour que tu choisis, sans que tu les reprogrammes."
      cta={nOn ? { text: `Republier ${nOn} contenu${nOn > 1 ? 's' : ''} de vente chaque semaine`, onClick: pay } : null}>
      <div className="grid gap-5 sm:grid-cols-[1fr_250px]">
        {/* La semaine : chaque contenu de vente activé est posé sur son jour (Kevin, 11 décembre : « mets-le dans un calendrier »).
            On touche un contenu pour le voir en grand, puis un jour pour l'y déplacer. */}
        <div className="space-y-3">
          <div className="grid grid-cols-7 gap-1.5">
            {SALE_DAYS.map((d, day) => (
              <button key={d} type="button" onClick={() => { if (plan[sel].on) setPlan((c) => c.map((y, k) => (k === sel ? { ...y, day } : y))) }}
                className={`flex min-h-[170px] flex-col items-center gap-1.5 rounded-xl border p-1.5 transition ${plan[sel].on && plan[sel].day === day ? 'border-empire/60 bg-empire/[0.05]' : 'border-white/10 bg-white/[0.02] hover:border-white/25'}`}>
                <span className="text-[10px] font-semibold uppercase text-neutral-500">{d}</span>
                {items.map((x, i) => plan[i].on && plan[i].day === day ? (
                  <motion.span key={x.type} layoutId={`sale-${x.type}`} onClick={(e) => { e.stopPropagation(); setSel(i); setPicked(true) }} transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                    className={`block w-full overflow-hidden rounded-lg ring-2 ${i === sel ? 'ring-empire' : 'ring-transparent'}`}>
                    <span className="pointer-events-none block h-[86px] overflow-hidden"><span className="block w-[150px] origin-top-left scale-[0.46]">{x.node}</span></span>
                    <span className="block truncate bg-black/60 px-1 py-0.5 text-[9.5px] font-semibold">{x.type.replace(' de vente', '')}</span>
                  </motion.span>
                ) : null)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            {items.map((x, i) => (
              <button key={x.type} type="button" onClick={() => { setPlan((c) => c.map((y, k) => (k === i ? { ...y, on: !y.on } : y))); setSel(i); setPicked(true) }} aria-pressed={plan[i].on}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold transition ${plan[i].on ? 'bg-empire/15 text-empire' : 'border border-dashed border-white/25 text-neutral-300 hover:border-empire/60 hover:text-white'}`}>
                {plan[i].on ? <><Check className="h-3 w-3" strokeWidth={3.5} /> {x.type} activé</> : <><Plus className="h-3 w-3" strokeWidth={3} /> Activer {x.type.toLowerCase()}</>}
              </button>
            ))}
          </div>
          <p className="flex items-center gap-2 text-[12px] text-neutral-400"><Check className="h-3.5 w-3.5 text-empire" strokeWidth={3} /> Ton lien <span className="font-mono text-neutral-300">{had || `https://graab.me/${slugOf(profile.handle)}`}</span> finit chaque contenu.</p>
        </div>

        {/* Le contenu en grand */}
        <div>
          <AnimatePresence mode="wait">
            <motion.div key={sel} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ duration: 0.45, ease }}
              className="pointer-events-none overflow-hidden rounded-2xl shadow-[0_30px_80px_rgba(0,0,0,0.5)] ring-1 ring-white/10">
              {cur.node}
            </motion.div>
          </AnimatePresence>
          <p className="mt-3 flex items-center gap-1.5 text-[12px] font-semibold">
            <motion.span animate={still ? undefined : { rotate: 360 }} transition={{ duration: 6, repeat: Infinity, ease: 'linear' }} className="inline-flex"><RotateCcw className="h-3.5 w-3.5 text-empire" /></motion.span>
            {p.on ? `${cur.type} · chaque ${SALE_DAYS_LONG[p.day].toLowerCase()}` : `${cur.type} · pas encore activé`}
          </p>
        </div>
      </div>
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 16. Empire Pod                                                       */
/* ------------------------------------------------------------------ */

function PodTool({ profile, requestAccount, pay }: ToolCtx) {
  const post = topPost(profile)
  const t = useLoopStep(8, 700)
  const reacts = [
    { k: 'like', text: 'a aimé' }, { k: 'c', text: 'a commenté : « Tellement vrai »' }, { k: 'like', text: 'a aimé' }, { k: 'c', text: 'a commenté : « Je garde ça »' },
    { k: 'like', text: 'a aimé' }, { k: 'share', text: 'a partagé' }, { k: 'c', text: 'a commenté : « Merci pour ça »' }, { k: 'like', text: 'a aimé' },
  ]
  const count = [0, 4, 9, 13, 19, 24, 29, 33, 38][Math.min(t, 8)]
  return (
    <ToolFrame label="Empire Pod" beta title="Tu publies. D’autres clients d’Empire te poussent." promise="Dès que tu publies, des créateurs qui utilisent Empire comme toi sont prévenus : ils aiment et commentent ton post dans la première heure, celle qui décide de sa portée. Tu fais pareil pour eux." cta={{ text: 'Faire pousser mes posts', onClick: pay }}>
      {!profile ? <NeedAccount requestAccount={requestAccount} why="Pour voir ton post poussé par les autres clients d’Empire." /> : !post ? <NoPosts /> : (
        <div className="grid items-center gap-8 sm:grid-cols-[auto_1fr]">
          <div className="relative mx-auto w-[220px]">
            <div className="overflow-hidden rounded-2xl bg-white text-neutral-900 shadow-[0_30px_80px_rgba(0,0,0,0.5)]">
              <div className="flex items-center gap-2 px-3 py-2 text-[12px] font-semibold"><Avatar src={profile.photo} name={profile.name} size="h-6 w-6" /> {profile.handle}<span className="ml-auto text-[10px] font-normal text-neutral-500">il y a 12 min</span></div>
              <Thumb src={post.thumb} className="aspect-[4/5] w-full" />
              <div className="flex items-center gap-1.5 px-3 py-2 text-[12px]"><Heart className="h-4 w-4 fill-red-500 text-red-500" /><motion.b key={count} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="tabular-nums">{count}</motion.b> réactions</div>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-neutral-400">Pendant la première heure</p>
            <div className="h-[300px] space-y-2 overflow-hidden">
              <AnimatePresence initial={false}>
                {reacts.slice(0, t).map((r, i) => {
                  const who = PEOPLE[i % PEOPLE.length]
                  return (
                    <motion.div key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease }} className={`${card} flex items-center gap-3 px-3 py-2`}>
                      <img src={who.photo} alt="" className="h-8 w-8 rounded-full object-cover" />
                      <p className="min-w-0 flex-1 truncate text-sm"><b>{who.name}</b> <span className="text-neutral-400">{r.text}</span></p>
                      <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-neutral-300">client Empire</span>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
            <p className="text-xs text-neutral-500">Exemple : les prénoms et les commentaires sont inventés.</p>
          </div>
        </div>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 17. Top des posts Empire                                                 */
/* ------------------------------------------------------------------ */

function TopTool({ profile, pay }: ToolCtx) {
  // Le sujet de départ : ce qu'Empire a compris de ses posts, sinon son vrai métier (jamais sa bio).
  const ins = useInsight()
  const initial = (ins.value?.competitorQueries?.[0] || realJob(profile)).trim()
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
    <ToolFrame label="Top des posts Empire" beta title="Ce qui perce dans ta niche cette semaine." promise="Les reels qui prennent en ce moment sur ton sujet, avec leurs vraies vues. Chaque semaine, dans ton compte." cta={state === 'done' && reels.length ? { text: `Voir les ${reels.length} reels qui percent`, onClick: pay } : null}>
      <form onSubmit={(e) => { e.preventDefault(); run(q) }} className="flex flex-col gap-2 sm:flex-row">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ton sujet : coaching, immobilier, IA…" className={field} />
        <button type="submit" disabled={!q.trim()} className={`${btnGreen} shrink-0`}>{state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Chercher</button>
      </form>
      {state === 'busy' && <Loading>On cherche ce qui perce sur « {ran} »… ça peut prendre 30 s.</Loading>}
      {state === 'done' && (reels.length ? (
        <div className="space-y-3">
          <SectionTitle sub={`Sur « ${ran} », les plus vus d’abord.`}>Ce qui perce dans ta niche cette semaine</SectionTitle>
          <div className="relative">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {reels.map((r, i) => {
              // Les trois premiers se voient ; la suite se découvre avec un compte.
              if (i === 3) return (
                <div key="more" className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-empire/40 bg-gradient-to-b from-empire/[0.12] to-transparent p-4 text-center">
                  <div className="flex -space-x-3">{reels.slice(3, 6).map((x) => <Avatar key={x.url} src={x.authorPhoto} name={cleanAuthor(x.author) || '?'} size="h-9 w-9 ring-2 ring-[#0b0b0c]" />)}</div>
                  <p className="text-base font-semibold">+{reels.length - 3} reels qui percent sur ton sujet</p>
                  <InlineCta text="Les voir" onClick={pay} />
                </div>
              )
              if (i > 3) return null
              const why = analyzeCaption(r.caption, r.views)[0]
              const est = estimateViews(profile?.posts, 'filme', captionFeatures(r.caption))
              const author = cleanAuthor(r.author)
              return (
                <motion.a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: i * 0.05 }} className={`${card} group block overflow-hidden`}>
                  <div className="relative">
                    <Thumb src={r.thumb} className="aspect-[9/16] w-full transition duration-300 group-hover:scale-[1.03]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30" />
                    {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-empire px-2 py-0.5 text-[10px] font-bold text-black">N°1</span>}
                    <span className="absolute right-2 top-2"><NetIcon n={r.net} /></span>
                    <div className="absolute inset-x-2 bottom-2">
                      <p className={`${display} text-2xl tabular-nums text-white`}>{fmtViews(r.views)}<span className="ml-1 text-xs font-normal tracking-normal text-neutral-300">vues</span></p>
                      {author && <p className="flex items-center gap-1.5 truncate text-[11px] text-neutral-200"><Avatar src={r.authorPhoto} name={author} size="h-4 w-4" /> @{author}</p>}
                    </div>
                  </div>
                  <div className="space-y-1 p-2.5">
                    {why && <p className="line-clamp-2 text-[11px] text-neutral-300">{why.text}</p>}
                    {est && <p className="text-[10px] text-neutral-500">Si tu le refais : <span className="font-semibold tabular-nums text-neutral-300">{fmtViews(est.low)} à {fmtViews(est.high)}</span></p>}
                  </div>
                </motion.a>
              )
            })}
          </div>
          </div>
          <PayNudge cost="Trouver ces reels à la main : ~1 h de scroll par semaine, et tu rates ceux qui percent hors de ton fil (estimation)." />
        </div>
      ) : <p className="text-sm text-neutral-400">Rien trouvé sur ce sujet pour l’instant. Essaie un mot plus large.</p>)}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* Le plein écran                                                       */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* 18. Empire in Claude (MCP)                                           */
/* ------------------------------------------------------------------ */

/** Ce qu'il peut demander à Claude une fois Empire connecté : de vrais outils du serveur MCP d'Empire. */
function mcpAsks(profile: Profile | null) {
  const top = profile ? captionedPosts(profile.posts)[0] : null
  const subject = top ? shortCaption(top.caption, 50) : 'mon dernier reel'
  return [
    { q: `Écris un post LinkedIn sur « ${subject} » et programme-le demain 8 h.`, tools: ['empire_write_post', 'empire_schedule'], a: 'C’est fait : ton post est écrit à partir de ton reel et programmé demain à 8 h sur LinkedIn. Tu le retrouves dans ton calendrier Empire.' },
    { q: 'Combien de leads cette semaine, et d’où ils viennent ?', tools: ['empire_leads'], a: 'Cette semaine : tes nouveaux contacts, rangés par origine (mot commenté, lien de ta bio, rendez-vous). Je te liste les 3 à relancer en premier.' },
    { q: 'Republie mes 3 posts les plus vus la semaine prochaine, sur tous mes réseaux.', tools: ['empire_list_content', 'empire_schedule'], a: 'Je te propose lundi, mercredi et vendredi à 8 h. Je programme dès que tu me dis oui.' },
    { q: 'Qu’est-ce qui a percé chez mes concurrents ce matin ?', tools: ['empire_watch_brief'], a: 'Voici les 3 posts qui ont pris chez les comptes que tu suis, avec pourquoi, et l’idée à refaire pour toi.' },
  ]
}

function McpTool({ profile, pay }: ToolCtx) {
  const asks = useMemo(() => mcpAsks(profile), [profile])
  const [i, setI] = useState(0)
  const cur = asks[i]
  return (
    <ToolFrame label="Empire MCP" title="Tu parles à Claude. Il pilote Empire." promise="Empire se connecte à Claude en un clic (connecteur MCP). Tu lui écris comme à un assistant, il le fait dans ton compte Empire, et te demande ton accord avant de publier." cta={{ text: 'Connecter Empire à Claude', onClick: pay }}>
      <div className="space-y-2">
        <p className="text-sm font-semibold">Touche une demande :</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {asks.map((x, k) => (
            <button key={k} type="button" onClick={() => setI(k)} className={`${card} p-3 text-left text-sm transition ${k === i ? 'border-empire/70 bg-empire/[0.07]' : 'text-neutral-300 hover:border-white/25'}`}>« {x.q} »</button>
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl bg-[#f7f5f0] p-4 text-[#1a1a1a]">
        <div className="mb-3 flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#d97757] text-[12px] font-black text-white">✳</span><p className="font-bold">Claude</p><span className="ml-auto rounded-full bg-black/[0.06] px-2 py-0.5 text-[10px] font-semibold text-neutral-600">Empire connecté</span></div>
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="space-y-2.5">
            <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#e9e6df] px-3 py-2 text-sm">{cur.q}</p>
            {cur.tools.map((t, k) => (
              <motion.div key={t} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + k * 0.5 }} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm shadow-sm ring-1 ring-black/[0.05]">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#111] text-[9px] font-black text-empire">E</span>
                <span className="font-mono text-xs text-neutral-500">{t}</span>
                <Check className="ml-auto h-4 w-4 text-emerald-600" strokeWidth={3} />
              </motion.div>
            ))}
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 + cur.tools.length * 0.5 }} className="text-sm leading-relaxed">{cur.a}</motion.p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { n: 1, t: 'Tu crées ton compte Empire', d: 'Tes réseaux, ton calendrier, tes leads au même endroit.' },
          { n: 2, t: 'Tu ajoutes le connecteur', d: 'Dans Claude : Paramètres, Connecteurs, Empire. Une minute.' },
          { n: 3, t: 'Tu lui écris', d: 'Claude écrit, programme, compte tes leads. Tu relis et tu valides avant de publier. Les envois automatiques partent seuls, et seulement si tu les actives.' },
        ].map((x) => (
          <div key={x.n} className={`${card} p-4`}>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-empire text-xs font-bold text-black">{x.n}</span>
            <p className="mt-2 text-sm font-semibold">{x.t}</p>
            <p className="mt-1 text-xs text-neutral-400">{x.d}</p>
          </div>
        ))}
      </div>
    </ToolFrame>
  )
}

const TOOLS: Record<string, ToolDef> = {
  copy: { label: 'Refaire un reel viral', Comp: CopyTool },
  clone: { label: 'Clone vidéo IA', Comp: CloneTool },
  formats: { label: 'Formats qui percent', Comp: FormatsTool },
  long: { label: 'Studio vidéo longue', Comp: LongTool },
  watch: { label: 'Veille concurrents', Comp: WatchTool },
  nets: { label: 'Multidiffusion', Comp: NetsTool },
  repost: { label: 'Republication automatique', Comp: RepostTool },
  trial: { label: 'Reels d’essai', Comp: TrialTool },
  clip: { label: 'Repartage d’équipe', Comp: ClipTool },
  shoot: { label: 'Shooting photo IA', Comp: ShootTool },
  link: { label: 'Liens suivis', Comp: LinkTool },
  keyword: { label: 'DM par mot-clé', Comp: KeywordTool },
  welcome: { label: 'Bienvenue aux abonnés', Comp: WelcomeTool },
  mail: { label: 'Newsletter de vente', Comp: MailTool },
  sales: { label: 'Posts de vente automatiques', Comp: SalesTool },
  pod: { label: 'Empire Pod', Comp: PodTool },
  top: { label: 'Top des posts Empire', Comp: TopTool },
  mcp: { label: 'Empire MCP', Comp: McpTool },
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
