'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, Check, Copy, Loader2, MessageCircle, Send, Users } from 'lucide-react'
import { useReducedMotion } from 'framer-motion'
import { NetIcon } from '../maquette-v2/ui'
import { useInsight } from './profile'
import { PROOFS } from './wow'
import { offerById, seasonOfferName } from './offers'
import { ConversionPreview, type PreviewOfferProps } from './previewSlots'

// Le visiteur choisit une démonstration. La formule et le montant restent les mêmes.
const projects = [
  {
    label: 'Un Reel', proof: 'excuses',
    steps: ['Choisis un Reel de ta niche.', 'Filme-toi en suivant le script.', 'Valide le montage et programme ton Reel.'],
  },
  {
    label: '7 réseaux', proof: 'partout',
    steps: ['Importe une vidéo.', 'Relis les posts LinkedIn, Threads et X.', 'Programme les sept publications.'],
  },
  {
    label: 'Des prospects', proof: 'clients',
    steps: ['Choisis le mot à commenter.', 'Prépare le message privé.', 'Retrouve tes prospects dans Empire.'],
  },
]

function Testimonial({ chapter }: { chapter: number }) {
  const quote = PROOFS[projects[chapter].proof]
  return (
    <figure data-testimonial className="flex items-start gap-3 text-left">
      <img alt="" src={quote.photo.replace('https://www.empire-internet.com/case-studies/', '/case-studies/')} className="mt-0.5 size-9 shrink-0 rounded-full object-cover" loading="lazy" />
      <div>
        <blockquote className="text-sm leading-snug text-neutral-200 [@media(max-height:740px)]:text-[13px]">« {quote.text} »</blockquote>
        <figcaption className="mt-1 text-xs text-neutral-400">{quote.name}{quote.role && ' · ' + quote.role}</figcaption>
      </div>
    </figure>
  )
}

// On utilise uniquement les accroches déjà calculées. Les recommandations restent derrière l’email.
function FirstIdea() {
  const { value } = useInsight()
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'manual'>('idle')
  const hook = value?.remakes?.find(r => r.hook?.trim())?.hook.trim()
  if (!hook) return null
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(hook)
      setCopyState('done')
    } catch { setCopyState('manual') }
  }
  return (
    <div data-first-idea className="mt-5 flex flex-wrap items-center justify-between gap-x-4 border-l-2 border-empire pl-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-empire">Une accroche à tester sur ton prochain Reel</p>
        <p className="mt-1 max-w-2xl select-text text-balance text-lg font-medium leading-snug [overflow-wrap:anywhere]">« {hook} »</p>
      </div>
      <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-neutral-300 hover:text-white">
        {copyState === 'done' ? <Check size={15} /> : <Copy size={15} />}
        <span aria-live="polite">{copyState === 'done' ? 'Accroche copiée' : copyState === 'manual' ? 'Sélectionne le texte pour le copier' : 'Copier l’accroche'}</span>
      </button>
    </div>
  )
}

const footage = ['match-source', 'match-moi', 'final-cut']
const messages = [
  { icon: MessageCircle, title: 'Commentaire', text: 'GUIDE' },
  { icon: Send, title: 'Message privé', text: 'Voici ton guide, Léa.' },
  { icon: Users, title: 'Prospect', text: 'Léa a répondu.' },
]

function Example({ project, step, still }: { project: number; step: number; still: boolean }) {
  const clip = '/maquette-v5/' + (project === 0 ? footage[step] : 'final-cut')
  const { icon: Icon, title, text } = messages[step]
  return (
    <div aria-hidden className="relative aspect-[9/16] h-full shrink-0 overflow-hidden rounded-xl bg-black">
      {still || project === 2
        ? <img src={project === 2 ? '/maquette-v5/shoot-atelier.jpg' : clip + '.jpg'} alt="" className="size-full object-cover" />
        : <video key={clip} muted playsInline autoPlay loop poster={clip + '.jpg'} src={clip + '.mp4'} className="size-full object-cover" />}
      {project === 1 && <div className="absolute inset-0 flex flex-col items-center justify-end gap-1 bg-gradient-to-t from-black via-black/40 pb-3">
        <div className="grid grid-cols-2 justify-center gap-0.5 sm:grid-cols-3">
          {(['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin', 'threads', 'twitter'] as const).map((net, i) =>
            <div className={i < 4 || step > 0 ? 'rounded-md bg-black/80' : 'opacity-30'} key={net}><NetIcon n={net} /></div>)}
        </div>
        {step === 2 && <span className="text-center text-[11px] font-semibold text-empire">7 programmées</span>}
      </div>}
      {project === 2 && <div className="absolute inset-x-1 bottom-2 rounded-lg bg-white p-1.5 text-[10px] leading-snug text-black sm:text-[11px]">
        <Icon size={15} className="mb-1 text-[#0971c2]"/><b>{title}</b><p>{text}</p>
      </div>}
    </div>
  )
}

function Walkthrough({ project }: { project: number }) {
  const still = !!useReducedMotion()
  const [chosen, choose] = useState<number | null>(null)
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (still || chosen !== null || step === 2) return
    const timer = setTimeout(() => setStep(s => s + 1), 5000)
    return () => clearTimeout(timer)
  }, [step, chosen, still])
  const active = chosen ?? step
  return (
    <div className="mt-3 flex h-[clamp(158px,21svh,202px)] w-full gap-3 sm:mt-4 sm:gap-5 md:h-[clamp(200px,27svh,242px)]">
      <Example project={project} step={active} still={still} />
      <ol className="flex min-w-0 flex-1 flex-col justify-evenly">
        {projects[project].steps.map((text, i) => <li key={i}>
          <button type="button" aria-pressed={i === active} onClick={() => choose(i)}
            className={'flex min-h-11 w-full items-start gap-2 py-1 text-left text-[13px] leading-[1.25] sm:text-[15px] sm:leading-snug ' + (active === i ? 'font-semibold text-white' : 'text-neutral-400 hover:text-white')}>
            <span className={'mt-px grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold ' + (i === active ? 'bg-empire text-black' : 'bg-white/10')}>{i+1}</span>
            {text}
          </button>
        </li>)}
      </ol>
    </div>
  )
}

function FirstMonth({ pay, paying, error, handle, ask }: PreviewOfferProps) {
  const [project, select] = useState(0)
  const base = offerById('idees')
  return (
    <div data-offer-preview className="grid gap-3 md:grid-cols-[1.14fr_1fr] md:gap-7">
      <div className="min-w-0">
        <p className="hidden truncate pr-6 md:block text-[12px] font-semibold text-empire">{handle ? '@'+handle : 'Ta première semaine'}</p>
        <h2 className="text-balance pr-6 text-[23px] font-semibold leading-[1.08] tracking-[-0.04em] md:mt-2 md:pr-0 md:text-[32px]"><span className="md:hidden">Par où commencer ?</span><span className="hidden md:inline">Par quoi veux-tu commencer ?</span></h2>
        <div role="group" aria-label="Choisir la démonstration" className="mt-3 flex gap-1 rounded-xl md:mt-4 bg-white/[0.065] p-1">
          {projects.map(({ label }, i) => <button key={i} type="button" aria-pressed={i===project} onClick={() => select(i)}
            className={'min-h-11 flex-auto rounded-lg px-1 text-[12px] font-semibold transition-colors sm:text-sm ' + (i === project ? 'bg-white text-black' : 'text-neutral-300 hover:bg-white/10')}>{label}</button>)}
        </div>
        <Walkthrough key={project} project={project} />
        <div className="mt-5 hidden border-t border-white/10 pt-5 md:block"><Testimonial chapter={project} /></div>
      </div>
      <div className="min-w-0 border-t border-white/10 pt-3 md:border-l md:border-t-0 md:pl-7 md:pt-1">
        <div className="flex flex-row-reverse items-center justify-between gap-2 md:flex-col md:items-start">
          <p className="text-right text-[11px] font-semibold uppercase tracking-widest text-empire md:text-left md:text-xs">{seasonOfferName()}</p>
          <div className="flex shrink-0 items-baseline gap-1.5">
            <strong className="text-3xl font-semibold leading-none tracking-[-0.055em] md:text-5xl">{base.price} €</strong><span className="text-sm text-neutral-300 md:text-base">/ mois</span>
          </div>
        </div>
        {ask && <p className="mt-2 text-sm text-empire">Pour {ask.label}</p>}
        <dl className="my-3 space-y-2 text-[13px] leading-snug md:my-6 md:space-y-5 md:text-[15px]">
          <div>
            <dt className="flex items-center gap-2 font-semibold"><Check size={16} className="text-empire"/>Aujourd’hui · {base.price} € pour le premier mois</dt>
            <dd className="ml-6 mt-0.5 text-neutral-300">Toutes les fonctions pendant 7 jours, y compris les 7 réseaux et les messages automatiques.</dd>
          </div>
          <div>
            <dt className="flex items-center gap-2 font-semibold"><Check size={16} className="text-empire"/>Jour 8 · aucun nouveau débit</dt>
            <dd className="ml-6 mt-0.5 text-neutral-300">Tu gardes {base.name} pour créer tes Reels et publier sur 1 réseau.</dd>
          </div>
        </dl>
        <button type="button" disabled={paying} onClick={pay}
          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-empire px-2 text-base font-bold text-black transition hover:brightness-110 disabled:opacity-70">
          {paying ? <Loader2 className="size-4 animate-spin"/> : null} Commencer pour {base.price} € <ArrowRight size={17} />
        </button>
        {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
        <p className="mt-2 text-center text-xs leading-snug text-neutral-300 md:mt-3 md:text-[13px]">Renouvellement à {base.price} €/mois. <br className="hidden md:block"/>Résiliable à tout moment.</p>
        <a href="/tarifs" className="mt-1 flex min-h-11 items-center justify-center gap-1 text-[13px] text-neutral-400 underline underline-offset-4 hover:text-white">Comparer les trois offres</a>
        <div className="mt-3 border-t border-white/10 pt-4 md:hidden"><Testimonial chapter={project} /></div>
      </div>
    </div>
  )
}

const proposal = { FirstIdea, Testimonial, FirstMonth }

export function PreviewProvider({ children }: { children: ReactNode }) {
  return <ConversionPreview.Provider value={proposal}>{children}</ConversionPreview.Provider>
}
