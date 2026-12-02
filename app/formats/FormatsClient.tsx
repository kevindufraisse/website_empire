'use client'

import { useMemo, useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import {
  FORMATS,
  FormatScreen,
  NetworkRow,
  type Format,
} from '@/components/sections/FormatsShowcaseSection'
import FeatureLPShell, { FeatureGateButton } from '@/components/FeatureLPShell'

/** Formats mis en avant pour l’essai interactif (plan Kevin). */
const TRY_IDS = ['reaction', 'faq', 'tierlist', 'blur-reveal'] as const

export default function FormatsClient() {
  const { lang } = useLanguage()
  const fr = lang === 'fr'

  const tryFormats = useMemo(
    () => TRY_IDS.map((id) => FORMATS.find((f) => f.id === id)).filter(Boolean) as Format[],
    [],
  )

  const [activeId, setActiveId] = useState<string>('reaction')
  const active = tryFormats.find((f) => f.id === activeId) ?? tryFormats[0]

  return (
    <FeatureLPShell
      source="formats"
      eyebrowFr="Formats"
      eyebrowEn="Formats"
      titleFr="Réaction, FAQ, Tier list, Flou → Net : le format fait les vues."
      titleEn="Reaction, FAQ, Tier list, Blur → Net: the format makes the views."
      subtitleFr="Cliquez un format, voyez le rendu réel Empire. Pour le tourner avec vos idées ou cloner un Reel qui marche : inscrivez-vous."
      subtitleEn="Click a format, see the real Empire render. To shoot it with your ideas or clone a Reel that works: sign up."
      gateTitleFr="Créer ce format avec mes idées"
      gateTitleEn="Create this format with my ideas"
      gateBodyFr="L’aperçu est libre. Pour filmer, cloner un Reel viral, ou publier sur vos 7 réseaux : compte Empire."
      gateBodyEn="Preview is free. To film, clone a viral Reel, or publish on your 7 networks: Empire account."
      gateCtaFr="S’inscrire pour créer ce format"
      gateCtaEn="Sign up to create this format"
    >
      <div className="rounded-2xl border border-white/10 bg-[#0c0c0e] p-4 sm:p-6">
        <p className="mb-3 text-center text-xs font-medium uppercase tracking-[0.14em] text-neutral-500">
          {fr ? '1. Choisissez un format (sans compte)' : '1. Pick a format (no account)'}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {tryFormats.map((f) => {
            const selected = f.id === activeId
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveId(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                  selected
                    ? 'bg-empire text-black'
                    : 'border border-white/15 bg-white/[0.03] text-neutral-300 hover:border-white/30 hover:text-white'
                }`}
              >
                {fr ? f.titleFr : f.titleEn}
              </button>
            )
          })}
        </div>

        {active && (
          <div className="mt-6 grid items-center gap-6 md:grid-cols-[minmax(0,280px)_1fr] md:gap-8">
            <div className="mx-auto w-full max-w-[260px]">
              <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[1.8rem] border border-white/10 bg-[#0b0b0b] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/5">
                <FormatScreen f={active} fr={fr} eager />
                <div className="absolute left-1/2 top-2.5 h-5 w-24 -translate-x-1/2 rounded-full bg-black/90" />
              </div>
            </div>

            <div className="text-center md:text-left">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-empire">
                {fr ? active.tagFr : active.tagEn}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
                {fr ? active.titleFr : active.titleEn}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-400 md:text-base">
                {fr ? active.descFr : active.descEn}
              </p>
              {active.id === 'reaction' && (
                <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-neutral-300">
                  {fr
                    ? 'Copiez un Reel qui marche → Empire le monte en réaction avec votre visage et votre avis.'
                    : 'Copy a Reel that works → Empire edits it as a reaction with your face and take.'}
                </p>
              )}
              <div className="mt-4 flex items-center justify-center gap-2 md:justify-start">
                <span className="text-[11px] text-neutral-500">
                  {fr ? 'Publié sur' : 'Published to'}
                </span>
                <NetworkRow networks={active.networks} />
              </div>
              <p className="mt-5 text-xs font-medium uppercase tracking-[0.14em] text-neutral-500">
                {fr ? '2. Pour le créer pour de vrai' : '2. To create it for real'}
              </p>
              <div className="mt-3 flex justify-center md:justify-start">
                <FeatureGateButton
                  source="formats"
                  labelFr="S’inscrire pour créer ce format"
                  labelEn="Sign up to create this format"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-12">
        <h3 className="text-center text-lg font-semibold text-neutral-200">
          {fr ? 'Tous les formats Empire' : 'All Empire formats'}
        </h3>
        <div className="mx-auto mt-6 grid max-w-5xl gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {FORMATS.map((f) => (
            <article key={f.id} className="mx-auto w-full max-w-[280px]">
              <button
                type="button"
                onClick={() => {
                  if (TRY_IDS.includes(f.id as (typeof TRY_IDS)[number])) {
                    setActiveId(f.id)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }
                }}
                className="group block w-full text-left"
              >
                <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[1.8rem] border border-white/10 bg-[#0b0b0b] transition group-hover:border-empire/40">
                  <FormatScreen f={f} fr={fr} />
                  <div className="absolute left-1/2 top-2.5 h-5 w-24 -translate-x-1/2 rounded-full bg-black/90" />
                </div>
                <p className="mt-4 text-base font-bold">{fr ? f.titleFr : f.titleEn}</p>
                <p className="mt-1 text-sm leading-relaxed text-neutral-400">
                  {fr ? f.descFr : f.descEn}
                </p>
              </button>
            </article>
          ))}
        </div>
      </div>
    </FeatureLPShell>
  )
}
