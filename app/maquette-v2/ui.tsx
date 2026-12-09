'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Check, Loader2, Lock, Search, Sparkles } from 'lucide-react'
import { SocialIcons } from '@/components/ui/social-icons'
import { useEmpire } from './state'

/* ------------------------------------------------------------------ */
/* Animations utilitaires                                              */
/* ------------------------------------------------------------------ */

export function useCount(target: number, run: boolean, ms = 1100) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!run) return
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, run, ms])
  return v
}

/** Révèle une liste élément par élément, comme un flux qui arrive du serveur */
export function useStream<T>(items: T[], run: boolean, every = 420) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!run) return
    setN(0)
    const t = setInterval(() => setN((x) => { if (x >= items.length) { clearInterval(t); return x } return x + 1 }), every)
    return () => clearInterval(t)
  }, [run, items.length, every])
  return items.slice(0, n)
}

/** Texte qui s'écrit mot par mot */
export function useTypewriter(text: string, run: boolean, wps = 14) {
  const [n, setN] = useState(0)
  const words = text.split(' ')
  useEffect(() => {
    if (!run) return
    setN(0)
    const t = setInterval(() => setN((x) => { if (x >= words.length) { clearInterval(t); return x } return x + 1 }), 1000 / wps)
    return () => clearInterval(t)
  }, [run, text, wps, words.length])
  return { shown: words.slice(0, n).join(' '), done: n >= words.length }
}

/* ------------------------------------------------------------------ */
/* Briques                                                             */
/* ------------------------------------------------------------------ */

export type Net = 'instagram' | 'linkedin' | 'tiktok' | 'youtube' | 'threads' | 'twitter' | 'facebook'
export const ALL_NETS: Net[] = ['instagram', 'linkedin', 'tiktok', 'youtube', 'threads', 'twitter', 'facebook']
export const NET_LABEL: Record<Net, string> = { instagram: 'Instagram', linkedin: 'LinkedIn', tiktok: 'TikTok', youtube: 'YouTube', threads: 'Threads', twitter: 'X', facebook: 'Facebook' }

export function NetIcon({ n, on = true, size = 'sm' }: { n: Net; on?: boolean; size?: 'sm' | 'md' }) {
  const I = SocialIcons[n]
  return (
    <span title={NET_LABEL[n]} className={`inline-flex items-center justify-center rounded-md ${size === 'md' ? 'h-9 w-9 [&_svg]:h-5 [&_svg]:w-5' : 'h-7 w-7 [&_svg]:h-4 [&_svg]:w-4'} ${on ? 'bg-white/10' : 'bg-white/[0.03] opacity-30 grayscale'}`}>
      <I />
    </span>
  )
}

export function PhoneFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative aspect-[9/16] w-full overflow-hidden rounded-[1.8rem] border border-white/10 bg-[#0b0b0b] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/5 ${className}`}>
      {children}
      <div className="absolute left-1/2 top-2.5 h-5 w-24 -translate-x-1/2 rounded-full bg-black/90" />
    </div>
  )
}

export function Watermark() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <div className="-rotate-[24deg] whitespace-nowrap text-[26px] font-black uppercase tracking-[0.2em] text-white/45 [text-shadow:0_2px_8px_rgba(0,0,0,.6)]">
        Aperçu Empire · Aperçu Empire
      </div>
    </div>
  )
}

/** « Toi » neutre : jamais le visage de Kevin là où le visiteur doit s'imaginer */
export function Silhouette({ label = true }: { label?: boolean }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-neutral-800 to-neutral-950">
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" className="absolute inset-x-0 bottom-0 h-[80%] w-full text-neutral-600">
        <circle cx="50" cy="34" r="16" fill="currentColor" />
        <path d="M18 100c0-22 14-36 32-36s32 14 32 36z" fill="currentColor" />
      </svg>
      {label && <span className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-empire px-2.5 py-0.5 text-[10px] font-bold text-black">Toi</span>}
    </div>
  )
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.16em] text-empire">{children}</p>
}

export function CreditTag({ cost, className = '' }: { cost: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/40 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-neutral-300 ${className}`}>
      <Sparkles className="h-3 w-3 text-empire" /> {cost === 0 ? 'Gratuit' : `${cost} crédits`}
    </span>
  )
}

/** Le bouton d'action principal : débite les crédits, ou ouvre la porte qui manque */
export function ActionButton({ cost, children, onDone, className = '', secondary = false }: { cost: number; children: ReactNode; onDone: () => void; className?: string; secondary?: boolean }) {
  const { spend } = useEmpire()
  return (
    <button
      type="button"
      onClick={() => { if (spend(cost)) onDone() }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold ${secondary ? 'border border-white/15 text-white hover:bg-white/5' : 'bg-empire text-black hover:brightness-110'} ${className}`}
    >
      {children}
      {cost > 0 && <span className={`rounded-full px-2 py-0.5 text-[11px] ${secondary ? 'bg-white/10' : 'bg-black/15'}`}>{cost} cr.</span>}
    </button>
  )
}

/** Bouton qui exige une porte (compte ou 1 €) et dit laquelle */
export function GateButton({ need, reason, children, className = '', onPass }: { need: 'account' | 'paid'; reason: string; children: ReactNode; className?: string; onPass?: () => void }) {
  const { user, paid, askGate } = useEmpire()
  const open = need === 'account' ? !!user : paid
  return (
    <button
      type="button"
      onClick={() => (open ? onPass?.() : askGate(need, reason))}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold ${open ? 'bg-empire text-black hover:brightness-110' : 'border border-empire/50 bg-empire/10 text-empire hover:bg-empire/20'} ${className}`}
    >
      {!open && <Lock className="h-4 w-4" />}
      {children}
      {!open && <span className="rounded-full bg-black/30 px-2 py-0.5 text-[11px]">{need === 'account' ? 'compte gratuit' : '1 € · 3 jours'}</span>}
    </button>
  )
}

/** Contenu flouté derrière une porte : c'est ici que se joue la friction */
export function Locked({ need, reason, cta, children, className = '' }: { need: 'account' | 'paid'; reason: string; cta: string; children: ReactNode; className?: string }) {
  const { user, paid } = useEmpire()
  const open = need === 'account' ? !!user : paid
  if (open) return <div className={className}>{children}</div>
  return (
    <div className={`relative ${className}`}>
      <div className="pointer-events-none select-none blur-[6px]" aria-hidden>{children}</div>
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-transparent via-[#080808]/40 to-[#080808]/80 p-4">
        <div className="text-center">
          <p className="mb-3 max-w-xs text-sm text-neutral-300">{reason}</p>
          <GateButton need={need} reason={reason}>{cta}</GateButton>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Écrans d'une page outil                                             */
/* ------------------------------------------------------------------ */

export function FullPage({ title, onClose, rail, at, children }: { title: string; onClose: () => void; rail?: string[]; at?: number; children: ReactNode }) {
  const { credits, paid, setSpaceOpen, items } = useEmpire()
  return (
    <div className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-[#080808]">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-6">
        <button type="button" onClick={onClose} className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-neutral-300 hover:bg-white/5 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Ton espace</span>
        </button>
        {rail ? (
          <ol className="hidden items-center gap-2 text-xs md:flex">
            {rail.map((r, i) => (
              <li key={r} className="flex items-center gap-2">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${i < (at ?? 0) ? 'bg-empire text-black' : i === at ? 'border border-empire text-empire' : 'border border-white/15 text-neutral-600'}`}>
                  {i < (at ?? 0) ? <Check className="h-3 w-3" /> : i + 1}
                </span>
                <span className={i === at ? 'font-semibold text-white' : i < (at ?? 0) ? 'text-neutral-300' : 'text-neutral-600'}>{r}</span>
                {i < rail.length - 1 && <span className="h-px w-5 bg-white/15" />}
              </li>
            ))}
          </ol>
        ) : <p className="text-sm font-semibold text-neutral-400">{title}</p>}
        <button type="button" onClick={() => setSpaceOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-neutral-200 hover:border-empire/50">
          <Sparkles className="h-3.5 w-3.5 text-empire" /> {paid ? 'Illimité' : `${credits} crédits`} <span className="text-neutral-500">· {items.length} créé{items.length > 1 ? 's' : ''}</span>
        </button>
      </div>
      <div className="relative flex-1">{children}</div>
    </div>
  )
}

export function AskScreen({ eyebrow, title, sub, placeholder, cta, suggestions, onSubmit, cost = 0, children }: {
  eyebrow: string; title: ReactNode; sub?: string; placeholder: string; cta: string; suggestions: string[]; onSubmit: (q: string) => void; cost?: number; children?: ReactNode
}) {
  const [q, setQ] = useState('')
  const { spend } = useEmpire()
  const go = (v: string) => { if (spend(cost)) onSubmit(v) }
  return (
    <div className="flex min-h-[calc(100vh-57px)] flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-3xl text-center">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">{title}</h1>
        {sub && <p className="mx-auto mt-3 max-w-xl text-neutral-400">{sub}</p>}
        <form onSubmit={(e) => { e.preventDefault(); go(q.trim() || suggestions[0]) }} className="mx-auto mt-8 rounded-3xl border border-white/15 bg-[#101012]/95 p-3 text-left shadow-2xl focus-within:border-empire/60">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="w-full bg-transparent px-3 py-3 text-lg text-white placeholder:text-neutral-500 focus:outline-none" />
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-1 pt-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
              <span>Exemples :</span>
              {suggestions.map((c) => (
                <button key={c} type="button" onClick={() => go(c)} className="max-w-[260px] truncate rounded-full border border-white/10 px-3 py-1 text-sm text-neutral-300 hover:border-empire/50 hover:text-white">{c}</button>
              ))}
            </div>
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-empire px-6 py-3 font-semibold text-black hover:brightness-110">
              <Search className="h-4 w-4" /> {cta}
              {cost > 0 && <span className="rounded-full bg-black/15 px-2 py-0.5 text-[11px]">{cost} cr.</span>}
            </button>
          </div>
        </form>
        <p className="mt-4 text-xs text-neutral-500">{cost > 0 ? `${cost} crédits sur tes 500 offerts · sans compte` : 'Gratuit, sans compte.'}</p>
        {children}
      </div>
    </div>
  )
}

export function ScanScreen({ lines, every = 900 }: { lines: string[]; every?: number }) {
  const [l, setL] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setL((x) => Math.min(lines.length - 1, x + 1)), every)
    return () => clearInterval(t)
  }, [lines.length, every])
  return (
    <div className="relative flex min-h-[calc(100vh-57px)] flex-col items-center justify-center overflow-hidden px-4">
      <motion.div className="pointer-events-none absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-empire/15 to-transparent" initial={{ top: '-10%' }} animate={{ top: '100%' }} transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }} />
      <div className="relative rounded-2xl border border-white/10 bg-black/80 px-8 py-6 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-empire" />
        <AnimatePresence mode="wait">
          <motion.p key={l} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mt-3 text-lg text-neutral-200">{lines[l]}</motion.p>
        </AnimatePresence>
        <div className="mt-4 flex justify-center gap-1">{lines.map((_, i) => <span key={i} className={`h-1 w-6 rounded-full ${i <= l ? 'bg-empire' : 'bg-white/10'}`} />)}</div>
      </div>
    </div>
  )
}

/** Une étape qui attend un délai avant de passer à la suivante */
export function useTimeout(fn: () => void, ms: number, run: boolean) {
  useEffect(() => {
    if (!run) return
    const t = setTimeout(fn, ms)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, ms])
}

export function ResultShell({ title, sub, children, aside }: { title: ReactNode; sub?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12">
      <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-start">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-4xl">{title}</h1>
          {sub && <p className="mt-2 text-neutral-400">{sub}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {aside && <div className="lg:sticky lg:top-20">{aside}</div>}
      </div>
    </div>
  )
}

/** Carte de choix « télécharger ou publier » : la tentation de contourner coûte autant que payer */
export function ChoiceCard({ title, lines, children, muted = false }: { title: string; lines: string[]; children: ReactNode; muted?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${muted ? 'border-white/10 bg-white/[0.02]' : 'border-empire/40 bg-empire/[0.05]'}`}>
      <p className="font-semibold">{title}</p>
      <ul className="mt-2 space-y-1 text-sm text-neutral-400">{lines.map((l) => <li key={l}>· {l}</li>)}</ul>
      <div className="mt-3">{children}</div>
    </div>
  )
}
