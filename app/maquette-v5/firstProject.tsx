'use client'

import { useState, type ReactNode } from 'react'
import { ArrowRight, Check, Copy, Loader2 } from 'lucide-react'
import { examples, PricingExamples } from './pricingExamples'
import { Diagnostic, ExitOpportunity, ProfileScope, usePlan } from './profileAdvice'
import { useInsight } from './profile'
import { PROOFS } from './wow'
import { offerById } from './offers'
import { TRIAL_OVER, useSeasonName, useTrialState } from './gates'
import { ConversionPreview, type PreviewOfferProps } from './previewSlots'

function Testimonial({ chapter }: { chapter: number }) {
  const priority = usePlan()?.plan.primary
  const proof = priority && priority.chapter===chapter ? ({ interview:'video', routine:'strategie', formats:'vues' } as Record<string,string>)[priority.key] : null
  const quote = PROOFS[proof || examples[chapter].proof]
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

export function FirstMonth({ pay, paying, error, handle, ask, inline, demo }: PreviewOfferProps) {
  const data = usePlan()
  const focus = data?.plan.primary
  const [chosen, select] = useState<number | null>(null)
  const project = chosen ?? focus?.chapter ?? 0
  const plan = focus && offerById(focus.offer)
  const link = focus ? '#tarif-'+focus.offer : '#comparatif'
  const base = offerById('idees')
  // Le même texte que TrialGate une fois les 48 heures passées. Les profils fictifs (demo) gardent l'offre ouverte.
  const trial = useTrialState()
  const gone = !demo && trial !== 'ouverte'
  const season = useSeasonName()
  return (
    <div data-offer-preview className="grid gap-2 max-[380px]:-mx-2 max-[380px]:-mt-1 sm:gap-4 md:grid-cols-[1.14fr_1fr] md:gap-7">
      <div className="min-w-0">
        {handle && <p className="mb-1 hidden truncate pr-6 text-xs font-semibold text-empire md:block">@{handle}</p>}
        <h2 className="pr-5 text-[21px] font-semibold leading-[1.14] tracking-[-0.04em] sm:text-[28px] lg:text-[31px]">Exemples d’utilisation</h2>
        <PricingExamples project={project} select={select} focus={focus?.key} />
        <div className="mt-4 hidden min-h-[135px] border-t border-white/10 pt-4 md:block"><Testimonial chapter={project} /></div>
      </div>
      <div className="min-w-0 border-t border-white/10 pt-3 md:border-l md:border-t-0 md:pl-7 md:pt-1">
        <div className="flex flex-row-reverse items-center justify-between gap-2 md:flex-col md:items-start">
          <p className="text-right text-[11px] font-semibold uppercase tracking-widest text-empire md:text-left md:text-xs">{gone ? base.name : season}</p>
          <div className="flex shrink-0 items-baseline gap-1.5">
            <strong className="text-3xl font-semibold leading-none tracking-[-0.055em] md:text-5xl">{base.price} €</strong><span className="text-sm text-neutral-300 md:text-base">/ mois</span>
          </div>
        </div>
        {gone && trial === 'finie' && <p className="mt-2 text-[13px] leading-snug text-neutral-400">{TRIAL_OVER}</p>}
        {ask?.label && <p className="mt-2 text-sm text-empire">Pour {ask.label}</p>}
        <dl className="my-3 space-y-2 text-[13px] leading-snug max-[360px]:my-2 max-[360px]:leading-tight md:my-6 md:space-y-5 md:text-[15px]">
          <div>
            <dt className="flex items-center gap-2 font-semibold"><Check size={16} className="text-empire"/>Aujourd’hui · {base.price}&nbsp;€ pour le premier mois</dt>
            <dd className="ml-6 mt-0.5 text-neutral-300">{gone ? base.name+' s’ouvre dès le paiement.' : focus ? <>Tout Empire pendant 7 jours. <b className="text-empire">{focus.feature}.</b></> : 'Toutes les fonctions pendant 7 jours, y compris les 7 réseaux et les messages automatiques.'}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-2 font-semibold"><Check size={16} className="text-empire"/>{gone ? 'Ensuite · '+base.price+'\u00a0€/mois si tu continues' : 'Jour 8 · aucun nouveau débit'}</dt>
            <dd className="ml-6 mt-0.5 text-neutral-300">{plan && plan.id!=='idees' ? gone ? <>« {focus.feature} » est inclus dans {plan.name}, à {plan.firstMonth ? plan.firstMonth+'\u00a0€ le premier mois, puis ' : ''}{plan.price}&nbsp;€/mois.</> : <>Tu gardes {base.name} sur 1 réseau. Pour continuer avec cette fonction, {plan.name} coûte {plan.firstMonth ? plan.firstMonth+'\u00a0€ le premier mois, puis ' : ''}{plan.price}&nbsp;€/mois.</> : gone ? <>Tu crées tes Reels et tu publies sur 1 réseau.</> : <>Tu gardes {base.name} pour créer tes Reels et publier sur 1 réseau.</>}</dd>
          </div>
        </dl>
        <button type="button" disabled={paying} onClick={pay}
          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-empire px-2 text-base font-bold text-black transition hover:brightness-110 disabled:opacity-70">
          {paying ? <Loader2 className="size-4 animate-spin"/> : null} {demo ? 'Revenir au diagnostic' : 'Débloquer pour '+base.price+'\u00a0€'} <ArrowRight size={17} />
        </button>
        {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
        <p className="mt-2 text-center text-xs leading-snug text-neutral-300 md:mt-3 md:text-[13px]">Renouvellement à {base.price}&nbsp;€/mois. <br className="hidden md:block"/>Résiliable à tout moment.</p>
        {!demo && <a href={inline ? link : "/tarifs"+link} className="mt-1 flex min-h-11 items-center justify-center gap-1 text-[13px] text-neutral-400 underline underline-offset-4 hover:text-white">{plan ? 'Voir l’offre '+plan.name : 'Comparer les trois offres'}</a>}
        <div className="mt-3 min-h-[145px] border-t border-white/10 pt-4 md:hidden"><Testimonial chapter={project} /></div>
      </div>
    </div>
  )
}

const proposal = { FirstIdea, Testimonial, FirstMonth, ProfileScope, Diagnostic, ExitOpportunity }

export function PreviewProvider({ children }: { children: ReactNode }) {
  return <ConversionPreview.Provider value={proposal}>{children}</ConversionPreview.Provider>
}
