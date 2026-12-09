'use client'

/**
 * Les outils plein écran de la maquette v5 : on clique le bouton d'une scène, on FAIT la chose sur de vraies données
 * (son compte, celui d'un concurrent, un lien de reel, une recherche), on voit un vrai résultat partiel,
 * et la partie qui a de la valeur est verrouillée. Voir = gratuit, le résultat = payer.
 * Rien n'est inventé : vues et abonnés viennent des comptes lus, les estimations sont dites « estimation »,
 * les compteurs de résultat partent de 0. Une photo ou une vidéo choisie reste sur l'appareil (URL locale).
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Calendar, Check, Film, Link as LinkIcon, Loader2, Lock, Plus, Search, Trash2, Upload, X } from 'lucide-react'
import type { Ask } from './gates'
import { NetIcon, type Net } from '../maquette-v2/ui'
import {
  type Profile, type ProfileNet, type ProfilePost, type Reel,
  RULE_LADDER, captionedPosts, fetchProfile, fetchReel, fetchViral, fmtViews, shortCaption, slugOf, thresholdFor, useProfile,
} from './profile'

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

/** La première phrase d'une légende, sans hashtags. Vide si rien de lisible. */
function firstSentence(c: string | undefined | null, max = 140): string {
  if (!c) return ''
  const t = c.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/@[\w.]+/g, '')
  const lines = t.split(/\n+/).map((l) => l.trim()).filter(Boolean)
  const first = (lines[0] || '').split(/(?<=[.!?])\s+/)[0] || ''
  return shortCaption(first, max)
}
/** Une légende nettoyée (espaces), coupée au mot à la longueur d'un réseau. */
function cutTo(c: string, max: number) {
  const t = c.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1)
  const sp = cut.lastIndexOf(' ')
  return `${(sp > max * 0.5 ? cut.slice(0, sp) : cut).replace(/[\s,.;:!?-]+$/, '')}…`
}
const lcFirst = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s)
const cleanAuthor = (a?: string) => (a || '').replace(/^@/, '')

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
type LocalFile = { url: string; name: string; size: number }
function useLocalFile() {
  const [file, setFile] = useState<LocalFile | null>(null)
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url) }, [file])
  const pick = useCallback((f: File | null | undefined) => {
    setFile(f ? { url: URL.createObjectURL(f), name: f.name, size: f.size } : null)
  }, [])
  return [file, pick] as const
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

function ToolFrame({ label, title, promise, beta, children, cta }: {
  label: string
  title: string
  promise: string
  beta?: boolean
  children: ReactNode
  cta?: { text: string; onClick: () => void } | null
}) {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 pt-14 sm:px-6 sm:pt-16">
      <header className="pr-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-empire">{label}{beta ? ' · bêta' : ''}</p>
        <h2 className={`${display} mt-2 text-3xl sm:text-4xl`}>{title}</h2>
        <p className="mt-3 max-w-xl text-sm text-neutral-400 sm:text-base">{promise}</p>
      </header>
      <div className="mt-7 flex-1 space-y-6 pb-8">{children}</div>
      {cta ? (
        <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c] to-transparent px-4 pb-4 pt-8 sm:-mx-6 sm:px-6">
          <button type="button" onClick={cta.onClick} className={`${btnGreen} w-full py-3.5`}>{cta.text} <ArrowRight className="h-4 w-4" /></button>
        </div>
      ) : <div className="h-6" />}
    </div>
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
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/10 ${className}`}>
      <div aria-hidden className="pointer-events-none select-none blur-[6px]">{children}</div>
      <div className={`absolute inset-0 flex bg-black/50 ${compact ? 'items-center justify-between gap-3 px-3' : 'flex-col items-center justify-center gap-3 p-4 text-center'}`}>
        <div className={`flex items-center gap-2 ${compact ? 'min-w-0' : 'flex-col'}`}>
          <span className={`flex shrink-0 items-center justify-center rounded-full bg-white/10 ${compact ? 'h-7 w-7' : 'h-9 w-9'}`}><Lock className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} /></span>
          <p className={`text-neutral-200 ${compact ? 'truncate text-xs' : 'max-w-xs text-sm'}`}>{line}</p>
        </div>
        <button type="button" onClick={onPay} className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-empire font-semibold text-black hover:brightness-110 ${compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'}`}>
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
        <div className="mt-4 flex items-center gap-3 text-sm text-neutral-300"><Loader2 className="h-4 w-4 animate-spin text-empire" /> On lit @{handleOf(h)}…</div>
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
function ReelFinder({ onReel, allowTopic, placeholder }: { onReel: (r: Reel) => void; allowTopic: boolean; placeholder: string }) {
  const [q, setQ] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'bad' | 'empty' | 'list'>('idle')
  const [list, setList] = useState<Reel[]>([])
  const signal = useSignal()
  const run = async () => {
    const v = q.trim()
    if (!v) return
    const s = signal()
    setState('busy')
    if (looksLikeUrl(v) || !allowTopic) {
      const r = await fetchReel(v, s)
      if (s.aborted) return
      if (r) { setState('idle'); onReel(r) } else setState('bad')
    } else {
      const rs = await fetchViral(v, s)
      if (s.aborted) return
      setList(rs.slice(0, 6)); setState(rs.length ? 'list' : 'empty')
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
      {state === 'bad' && <p className="text-sm text-amber-200/90">On n’arrive pas à lire ce lien pour l’instant, essaie un autre.</p>}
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

/* ------------------------------------------------------------------ */
/* 1. Viral Reel Remake                                                 */
/* ------------------------------------------------------------------ */

function CopyTool({ profile, pay }: ToolCtx) {
  const [reel, setReel] = useState<Reel | null>(null)
  const hook = reel ? firstSentence(reel.caption) : ''
  return (
    <ToolFrame label="Viral Reel Remake" title="Refais un reel qui a déjà percé." promise="Colle le lien d’un reel, ou tape un sujet. Empire relève son accroche et son montage, toi tu dis le texte avec tes mots." cta={reel ? { text: 'Voir mon script et filmer', onClick: pay } : null}>
      {!reel ? (
        <ReelFinder allowTopic onReel={setReel} placeholder="Lien Instagram, TikTok, YouTube… ou un sujet" />
      ) : (
        <>
          <ReelCard reel={reel} actions={<button type="button" onClick={() => setReel(null)} className="text-xs font-semibold text-neutral-400 hover:text-white">Changer de reel</button>} />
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
          <ReelFinder allowTopic={false} onReel={setReel} placeholder="Colle le lien du reel" />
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
                <Bubble from="empire">C’est prêt : ton visage et ta voix dans ce reel, sans allumer la caméra.</Bubble>
                <Locked line="Ton reel cloné, avec ton visage et ta voix." cta="Lancer mon clone" onPay={pay} className="mx-auto max-w-xs">
                  <div className="relative">
                    <Thumb src={reel.thumb} className="aspect-[9/16] w-full" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo} alt="" className="absolute left-1/2 top-1/3 h-28 w-28 -translate-x-1/2 rounded-full border-4 border-white object-cover" />
                  </div>
                </Locked>
                <div className="flex justify-center"><button type="button" onClick={() => { pick(null); setUseProfilePhoto(false) }} className="text-xs font-semibold text-neutral-400 hover:text-white">Changer de photo</button></div>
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

function FormatsTool({ profile, pay }: ToolCtx) {
  const [q, setQ] = useState('')
  const [idea, setIdea] = useState('')
  const [viral, setViral] = useState<Reel[] | null>(null)
  const signal = useSignal()
  const top = profile ? captionedPosts(profile.posts)[0] : undefined
  const go = async (v: string) => {
    const t = v.trim()
    if (!t) return
    setIdea(t); setViral(null)
    const s = signal()
    const rs = await fetchViral(t, s)
    if (!s.aborted) setViral(rs)
  }
  const formats = idea ? [
    { name: 'Réaction', title: `Réaction : ${idea}` },
    { name: 'Classement', title: `Top 5 : ${idea}` },
    { name: 'Fausse FAQ', title: `Les 3 questions qu’on me pose sur ${lcFirst(idea)}` },
  ] : []
  return (
    <ToolFrame label="Format Engine" title="Une idée, trois reels." promise="Tape une idée. Empire en tire trois formats qui se regardent, et te montre ce qui marche déjà sur ce sujet." cta={idea ? { text: 'Filmer mes 3 formats', onClick: pay } : null}>
      <form onSubmit={(e) => { e.preventDefault(); go(q) }} className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ton idée, en une phrase" className={field} />
          <button type="submit" disabled={!q.trim()} className={`${btnGreen} shrink-0`}>Trouver mes formats <ArrowRight className="h-4 w-4" /></button>
        </div>
        {top && <button type="button" onClick={() => { const t = shortCaption(top.caption, 80); setQ(t); go(t) }} className="text-sm font-semibold text-neutral-300 underline-offset-4 hover:underline">Partir de mon post le plus vu ({fmtViews(top.views)} vues)</button>}
      </form>
      {idea && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {formats.map((f) => (
              <div key={f.name} className={`${card} flex flex-col p-4`}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">{f.name}</p>
                <p className="mt-2 font-semibold">{f.title}</p>
                <Locked line="Le script" cta="Filmer" onPay={pay} compact className="mt-4">
                  <div className="space-y-1.5 p-3 text-xs text-neutral-300"><p>0 à 3 s : l’accroche</p><p>3 à 15 s : le cœur</p><p>15 à 20 s : la chute</p></div>
                </Locked>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            {viral === null ? (
              <p className="flex items-center gap-2 text-sm text-neutral-400"><Loader2 className="h-4 w-4 animate-spin" /> On cherche ce qui marche sur ce sujet…</p>
            ) : viral.length ? (
              <>
                <SectionTitle sub="De vrais reels, avec leurs vraies vues.">Sur ce sujet, ce mois-ci</SectionTitle>
                {viral.slice(0, 3).map((r) => <ReelCard key={r.url} reel={r} />)}
              </>
            ) : null}
          </div>
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 4. Long-Form Studio                                                  */
/* ------------------------------------------------------------------ */

function LongTool({ pay }: ToolCtx) {
  const [file, pick] = useLocalFile()
  const [dur, setDur] = useState<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => setDur(null), [file])
  const reels = dur && dur > 0 ? Math.max(3, Math.floor(dur / 120)) : 3
  return (
    <ToolFrame label="Long-Form Studio" title="Tu filmes une fois. Ta monteuse fait le reste." promise="Choisis ta vidéo longue : interview, face caméra, cours. On te dit ce qu’une vraie monteuse en tire." cta={file ? { text: 'Envoyer à ma monteuse', onClick: pay } : null}>
      <input ref={inputRef} type="file" accept="video/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {!file ? (
        <button type="button" onClick={() => inputRef.current?.click()} className={`${card} flex w-full flex-col items-center gap-3 border-dashed p-10 text-center hover:bg-white/[0.05]`}>
          <Film className="h-8 w-8 text-neutral-400" />
          <span className="font-semibold">Choisir ma vidéo</span>
          <span className="text-sm text-neutral-500">Ta vidéo reste sur ton appareil.</span>
        </button>
      ) : (
        <>
          <video key={file.url} src={file.url} preload="metadata" className="hidden" onLoadedMetadata={(e) => setDur(e.currentTarget.duration || -1)} onError={() => setDur(-1)} />
          <div className={`${card} flex items-center gap-3 p-4`}>
            <Film className="h-6 w-6 shrink-0 text-neutral-400" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{file.name}</p>
              <p className="text-sm text-neutral-400">{fmtSize(file.size)}{dur === null ? ' · lecture…' : dur > 0 ? ` · ${fmtDuration(dur)}` : ' · durée illisible'}</p>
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
          <Note>Ta vidéo reste sur ton appareil.</Note>
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 5. Competitor Intelligence                                           */
/* ------------------------------------------------------------------ */

type Competitor = { key: string; net: ProfileNet; handle: string; status: 'busy' | 'ok' | 'bad'; profile?: Profile }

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
  const anyOk = list.some((c) => c.status === 'ok')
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
              {c.status === 'busy' && <p className="mt-4 flex items-center gap-2 text-sm text-neutral-400"><Loader2 className="h-4 w-4 animate-spin" /> On lit ses posts…</p>}
              {c.status === 'bad' && <p className="mt-4 text-sm text-amber-200/90">On n’arrive pas à lire ce compte. Vérifie qu’il est public.</p>}
              {c.status === 'ok' && c.profile && (c.profile.posts.length ? (
                <div className="mt-4 space-y-3">
                  {c.profile.posts.slice(0, 4).map((p) => (
                    <div key={p.id} className="space-y-1.5">
                      <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex gap-3">
                        <Thumb src={p.thumb} className="aspect-[4/5] w-16 shrink-0 rounded-lg" />
                        <div className="min-w-0">
                          <p className="font-semibold tabular-nums">{fmtViews(p.views)} <span className="text-xs font-normal text-neutral-400">vues</span></p>
                          <p className="line-clamp-2 text-xs text-neutral-400">{shortCaption(p.caption, 90) || 'Sans légende'}</p>
                        </div>
                      </a>
                      <Locked line="Pourquoi ça a marché · le format · à refaire pour toi" cta="Voir" onPay={pay} compact>
                        <div className="p-2.5 text-xs text-neutral-300">L’accroche · le format · ta version</div>
                      </Locked>
                    </div>
                  ))}
                </div>
              ) : <p className="mt-4 text-sm text-neutral-400">Aucun post public lisible.</p>)}
            </div>
          ))}
        </div>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 6. Content Cascade                                                   */
/* ------------------------------------------------------------------ */

const CASCADE: { n: Net; name: string; max: number; title?: boolean }[] = [
  { n: 'instagram', name: 'Instagram Reel', max: 2200 },
  { n: 'tiktok', name: 'TikTok', max: 2200 },
  { n: 'youtube', name: 'YouTube Short', max: 100, title: true },
  { n: 'linkedin', name: 'LinkedIn', max: 3000 },
  { n: 'twitter', name: 'X', max: 280 },
  { n: 'threads', name: 'Threads', max: 500 },
  { n: 'facebook', name: 'Facebook', max: 2000 },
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
              const raw = post.caption || ''
              const text = x.title ? cutTo(firstSentence(raw, 200) || raw, x.max) : cutTo(raw, x.max)
              return (
                <div key={x.n} className={`${card} flex gap-3 p-3`}>
                  <Thumb src={post.thumb} className="aspect-[4/5] w-14 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-semibold"><NetIcon n={x.n} /> {x.name}</p>
                    <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-xs text-neutral-300">{text || 'Sans légende : Empire l’écrit pour ce réseau.'}</p>
                    <p className="mt-1 text-[10px] text-neutral-500 tabular-nums">{text.length} / {x.max} caractères</p>
                  </div>
                </div>
              )
            })}
          </div>
          <Locked line="La publication programmée sur tes 7 réseaux, en une validation." cta="Publier sur les 7 réseaux" onPay={pay}>
            <Placeholder lines={CASCADE.map((x) => `${x.name} · programmé`)} />
          </Locked>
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
              <SectionTitle sub="Un post par semaine, le plus vu d’abord.">Tes 6 prochaines semaines</SectionTitle>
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
          ) : <p className={`${card} p-4 text-sm text-neutral-400`}>Aucun de tes derniers posts ne dépasse ce seuil. Choisis un palier plus bas.</p>}
          <Locked line="La règle tourne seule : un post par semaine, sur tous tes réseaux." cta="Activer la republication" onPay={pay}>
            <Placeholder lines={[`Règle active · plus de ${fmtViews(threshold)} vues`, `Prochaine republication · ${fmtDay(weeks[0])}`, 'Vues gagnées à la republication · 0']} />
          </Locked>
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 8. Trial Reels Recycling                                             */
/* ------------------------------------------------------------------ */

function TrialTool({ profile, pay, requestAccount }: ToolCtx) {
  const weeks = useMemo(() => nextMondays(4), [])
  if (!profile) return (
    <ToolFrame label="Trial Reels Recycling" title="Des inconnus découvrent tes meilleurs reels." promise="Montrés à des gens qui ne te suivent pas, invisibles sur ton profil.">
      <NeedAccount requestAccount={requestAccount} why="Pour choisir tes reels qui ont le mieux marché." />
    </ToolFrame>
  )
  const top = profile.posts.slice(0, 4)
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
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 9. Team Amplification                                                */
/* ------------------------------------------------------------------ */

type Mate = { name: string; net: ProfileNet }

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
    <ToolFrame label="Team Amplification" beta title="Ton équipe repartage tes posts." promise="Bêta réservée aux formules Clients et Équipe. Dès que tu publies, ton post repart sur leurs comptes, avec ton lien." cta={mates.length && post ? { text: 'Ouvrir le repartage', onClick: pay } : null}>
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
          <p className="absolute bottom-1.5 left-2 max-w-[70%] text-[11px] font-black uppercase leading-tight text-white">{title}</p>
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
  const title = shortCaption(firstSentence(top?.caption) || '', 42) || 'Ce que personne ne te dit'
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
            <div className={card}><ShootFrames photo={photo} name={name} job={profile?.job} title={title} /></div>
          </div>
          <div className="space-y-2">
            <SectionTitle sub="Lumière, décor, cadrage refaits pour chaque post.">Version shooting</SectionTitle>
            <Locked line="Tes 4 images en shooting, sans photographe." cta="Générer mes images" onPay={pay}>
              <ShootFrames photo={photo} name={name} job={profile?.job} title={title} studio />
            </Locked>
          </div>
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
  const valid = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(url.trim())
  const slug = profile ? slugOf(profile.handle) : 'toi'
  return (
    <ToolFrame label="Tracked Links" title="Chaque post finit par ton lien." promise="Donne l’adresse où tu veux envoyer les gens. Chaque clic est compté, jusqu’au rendez-vous et à la vente." cta={done ? { text: 'Activer mon lien', onClick: pay } : null}>
      <form onSubmit={(e) => { e.preventDefault(); if (valid) setDone(true) }} className="flex flex-col gap-2 sm:flex-row">
        <input value={url} onChange={(e) => { setUrl(e.target.value); setDone(false) }} placeholder="Ta page de rendez-vous, ton offre, ton site" autoCapitalize="none" className={field} />
        <button type="submit" disabled={!valid} className={`${btnGreen} shrink-0`}>Créer mon lien <ArrowRight className="h-4 w-4" /></button>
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
            <div className="p-3 text-sm text-neutral-300">Promotion automatique · activée</div>
          </Locked>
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
  const link = res.trim().replace(/^https?:\/\//i, '') || 'ton lien'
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
                <p className="max-w-[90%] rounded-2xl rounded-bl-md bg-white/10 px-3 py-2">Hello ! Comme promis, voici ta ressource : {link}</p>
                <p className="max-w-[90%] rounded-2xl rounded-bl-md bg-white/10 px-3 py-2">Tu me laisses ton email, je t’envoie la suite ?</p>
              </div>
            </div>
          </div>
          <Locked line={`Réponse et message envoyés à chaque « ${word} », sans toi.`} cta="Activer sur ce post" onPay={pay}>
            <Placeholder lines={['Messages envoyés · 0', 'Emails récupérés · 0']} />
          </Locked>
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
  const def = `Salut {prénom}, merci pour l’abonnement ! Ici je partage ce qui marche${profile.job ? ` en ${lcFirst(profile.job)}` : ''}. Dis-moi ce qui t’amène, je te réponds.\n${profile.firstName}`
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
  const title = post ? firstSentence(post.caption, 90) : ''
  const body = post ? (post.caption || '').replace(/#[\p{L}\p{N}_]+/gu, '').trim() : ''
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
              <p className="mt-4 line-clamp-[10] whitespace-pre-line text-[15px] leading-relaxed">{body}</p>
            </div>
          </article>
          <Locked line="Publiée sur Substack, gratuit, avec ton lien suivi jusqu’au rendez-vous." cta="Publier sur Substack" onPay={pay}>
            <Placeholder lines={['Publication Substack · prête', 'Clics · 0', 'Rendez-vous · 0']} />
          </Locked>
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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {weeks.map((d, i) => (
              <div key={d.toISOString()} className={`${card} overflow-hidden`}>
                <Thumb src={posts[i % posts.length].thumb} className="aspect-[4/5] w-full" />
                <div className="p-2.5">
                  <p className="text-xs font-semibold">{types[i]}</p>
                  <p className="text-[11px] text-neutral-400">{fmtDay(d)}</p>
                  <p className="mt-1 text-[11px] text-neutral-300">Commente {word}{offer.trim() ? ` · ${offer.trim().replace(/^https?:\/\//i, '').slice(0, 24)}` : ''}</p>
                </div>
              </div>
            ))}
          </div>
          <Locked line="Tes 4 contenus de vente écrits, puis republiés chaque semaine sur tous tes réseaux." cta="Lancer mes posts de vente" onPay={pay}>
            <Placeholder lines={['Carrousel · 8 slides écrites pour ton offre', 'Reel · le script de vente', 'Démos réservées · 0']} />
          </Locked>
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
    <ToolFrame label="Empire Pod" beta title="Tu publies. Les membres te poussent." promise="Bêta réservée aux formules Clients et Équipe. Les membres d’Empire le poussent dans la première heure, celle qui décide de sa portée." cta={{ text: 'Rejoindre la bêta', onClick: pay }}>
      {!profile ? <NeedAccount requestAccount={requestAccount} why="Pour voir ton post poussé par les membres." /> : !post ? <NoPosts /> : (
        <>
          <div className={`${card} flex gap-3 p-3`}>
            <Thumb src={post.thumb} className="aspect-[4/5] w-24 shrink-0 rounded-xl" />
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold"><Avatar src={profile.photo} name={profile.name} size="h-6 w-6" /> @{profile.handle}</p>
              <p className="mt-2 line-clamp-3 text-sm text-neutral-300">{shortCaption(post.caption, 140) || 'Ton prochain post'}</p>
              <p className="mt-2 text-xs text-neutral-500">Ton post à pousser à sa prochaine publication.</p>
            </div>
          </div>
          <Locked line="Les membres prévenus dès que tu publies : like et commentaire dans la première heure." cta="Rejoindre la bêta" onPay={pay}>
            <Placeholder lines={['Minute 1 · les membres sont prévenus', 'Minute 10 · premiers commentaires', 'Minute 60 · la portée est lancée']} />
          </Locked>
        </>
      )}
    </ToolFrame>
  )
}

/* ------------------------------------------------------------------ */
/* 17. Empire Top Posts                                                 */
/* ------------------------------------------------------------------ */

function TopTool({ profile, pay }: ToolCtx) {
  const initial = (profile?.job || shortCaption(profile?.bio, 40) || '').trim()
  const [q, setQ] = useState(initial)
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [reels, setReels] = useState<Reel[]>([])
  const [ran, setRan] = useState('')
  const signal = useSignal()
  const run = useCallback(async (v: string) => {
    const t = v.trim()
    if (!t) return
    const s = signal()
    setState('busy'); setRan(t)
    const rs = await fetchViral(t, s)
    if (s.aborted) return
    setReels(rs.slice(0, 9)); setState('done')
  }, [signal])
  useEffect(() => { if (initial) run(initial) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ToolFrame label="Empire Top Posts" beta title="Ce qui perce dans ta niche, cette semaine." promise="Tape ton sujet. Tu vois les reels qui prennent, avec leurs vraies vues." cta={state === 'done' && reels.length ? { text: 'Rejoindre la bêta', onClick: pay } : null}>
      <form onSubmit={(e) => { e.preventDefault(); run(q) }} className="flex flex-col gap-2 sm:flex-row">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ton sujet : coaching, immobilier, IA…" className={field} />
        <button type="submit" disabled={!q.trim() || state === 'busy'} className={`${btnGreen} shrink-0`}>{state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Chercher</button>
      </form>
      {state === 'done' && (reels.length ? (
        <div className="space-y-2">
          <SectionTitle sub={`Sur « ${ran} », les plus vus d’abord.`}>Qui percent dans ta niche cette semaine</SectionTitle>
          {reels.map((r) => (
            <div key={r.url} className="space-y-1.5">
              <ReelCard reel={r} />
              <Locked line="Le format de ce reel, prêt à filmer pour toi." cta="Reprendre ce format" onPay={pay} compact>
                <div className="p-2.5 text-xs text-neutral-300">Format · accroche · ta version</div>
              </Locked>
            </div>
          ))}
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
