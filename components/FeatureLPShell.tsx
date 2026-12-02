'use client'

import { useState, type ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { startFreeTrial, TRIAL_CREDITS } from '@/lib/startTrial'
import { TrialReassurance } from '@/components/ui/cta'
import { trackAmplitude } from '@/lib/amplitude'

type FeatureLPShellProps = {
  /** Amplitude source key, e.g. "formats" */
  source: string
  eyebrowFr: string
  eyebrowEn: string
  titleFr: string
  titleEn: string
  subtitleFr: string
  subtitleEn: string
  /** Interactive try zone (no account needed) */
  children: ReactNode
  /** Gate CTA headline when user wants the real action */
  gateTitleFr: string
  gateTitleEn: string
  gateBodyFr?: string
  gateBodyEn?: string
  gateCtaFr?: string
  gateCtaEn?: string
}

/**
 * Shell commun des LPs Features (style Gump) :
 * hero → zone d’essai jouable → porte d’inscription pour l’action réelle.
 */
export default function FeatureLPShell({
  source,
  eyebrowFr,
  eyebrowEn,
  titleFr,
  titleEn,
  subtitleFr,
  subtitleEn,
  children,
  gateTitleFr,
  gateTitleEn,
  gateBodyFr,
  gateBodyEn,
  gateCtaFr,
  gateCtaEn,
}: FeatureLPShellProps) {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const [opening, setOpening] = useState(false)

  const startTrial = async (location: string) => {
    if (opening) return
    setOpening(true)
    trackAmplitude('feature_lp_trial_clicked', { source, location })
    await startFreeTrial()
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-black pb-24 pt-28 text-white md:pt-32">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-64"
        style={{
          background:
            'radial-gradient(620px 220px at 50% 0%, rgba(218, 252, 104, 0.07), transparent 72%)',
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-empire">
            {fr ? eyebrowFr : eyebrowEn}
          </p>
          <h1 className="mt-3 text-4xl font-bold leading-[1.08] tracking-tight md:text-5xl lg:text-6xl text-balance">
            {fr ? titleFr : titleEn}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-neutral-400 md:text-lg text-balance">
            {fr ? subtitleFr : subtitleEn}
          </p>
        </header>

        {/* Zone d’essai : on joue sans compte */}
        <section className="mx-auto mt-10 max-w-4xl md:mt-12" aria-label={fr ? 'Essai' : 'Try it'}>
          {children}
        </section>

        {/* Porte d’inscription : action réelle */}
        <section
          id="gate"
          className="mx-auto mt-16 max-w-2xl rounded-2xl border border-white/15 bg-gradient-to-b from-white/[0.07] to-white/[0.02] px-6 py-10 text-center md:mt-20"
        >
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl text-balance">
            {fr ? gateTitleFr : gateTitleEn}
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-neutral-400">
            {fr
              ? gateBodyFr ??
                `Pour le faire avec vos comptes : 7 jours ou ${TRIAL_CREDITS} crédits gratuits. Annulez avant : 0 €.`
              : gateBodyEn ??
                `To run it on your accounts: 7 days or ${TRIAL_CREDITS} free credits. Cancel before: €0.`}
          </p>
          <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={opening}
              onClick={() => void startTrial('gate')}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-empire px-6 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-70"
            >
              {fr
                ? gateCtaFr ?? 'Commencer gratuitement'
                : gateCtaEn ?? 'Start for free'}
              <ArrowRight className="h-4 w-4" />
            </button>
            <a
              href="/join-us"
              onClick={() => trackAmplitude('empire_call_clicked', { source: `${source}-gate` })}
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/25 px-6 text-sm font-semibold text-white transition hover:border-white/50"
            >
              {fr ? 'Réserver une démo' : 'Book a demo'}
            </a>
          </div>
          <div className="mt-4">
            <TrialReassurance fr={fr} />
          </div>
        </section>
      </div>
    </main>
  )
}

/** Bouton secondaire dans une démo qui ouvre la gate / lance l’essai. */
export function FeatureGateButton({
  source,
  labelFr,
  labelEn,
  className = '',
}: {
  source: string
  labelFr: string
  labelEn: string
  className?: string
}) {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const [opening, setOpening] = useState(false)

  return (
    <button
      type="button"
      disabled={opening}
      onClick={async () => {
        if (opening) return
        setOpening(true)
        trackAmplitude('feature_lp_trial_clicked', { source, location: 'demo' })
        await startFreeTrial()
      }}
      className={
        className ||
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-empire px-5 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-70'
      }
    >
      {fr ? labelFr : labelEn}
      <ArrowRight className="h-4 w-4" />
    </button>
  )
}
