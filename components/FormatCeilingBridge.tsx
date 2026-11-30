'use client'

import { ArrowDown, Check, Eye } from 'lucide-react'

export default function FormatCeilingBridge() {
  return (
    <section
      id="formula-ceiling"
      data-format-bridge
      aria-labelledby="format-ceiling-title"
      className="relative w-full border-t border-white/[0.07] bg-[#090909] px-4 pt-16 pb-12 sm:px-6 sm:pt-24 sm:pb-16"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-56"
        style={{
          background:
            'radial-gradient(560px 200px at 50% 0%, rgba(218, 252, 104, 0.055), transparent 75%)',
        }}
      />

      <div className="relative mx-auto max-w-4xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-empire">
            Pourquoi vos vues plafonnent
          </p>
          <h2
            id="format-ceiling-title"
            className="text-[28px] min-[390px]:text-[31px] sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.035em] leading-[1.09] text-white text-balance"
          >
            Vous êtes bloqué à 1 000 vues{' '}
            <span className="text-empire">parce que vous n’utilisez pas les formats.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-[15px] sm:text-[17px] leading-relaxed text-neutral-400 text-balance">
            Ce ne sont pas vos idées le problème. Parler seul face caméra ne retient plus personne au-delà de 2 secondes : sans mécanique visuelle à l’écran, le spectateur scrolle avant d’entendre votre argument.
          </p>
        </div>

        {/* Visual Same-Idea Contrast: Raw Talking Head vs Empire Format */}
        <div className="mx-auto mt-9 sm:mt-11 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          {/* Left: Without Format */}
          <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111114] p-4 sm:p-5">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                Sans format
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-neutral-400">
                <Eye className="h-3 w-3 text-neutral-500" aria-hidden />
                Plafonne sous 1 000 vues
              </span>
            </div>

            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="relative h-[120px] w-[72px] shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-neutral-900">
                <img
                  src="/demo/kevin-speaking-v11.jpg"
                  alt="Face caméra classique sans habillage visuel"
                  className="h-full w-full object-cover opacity-70 grayscale-[30%]"
                  loading="lazy"
                />
                <div className="absolute inset-x-1.5 bottom-1.5">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                    <div className="h-full w-[16%] rounded-full bg-neutral-400" />
                  </div>
                </div>
              </div>

              <div className="min-w-0">
                <h3 className="text-[15px] sm:text-base font-semibold tracking-[-0.015em] text-neutral-200">
                  Face caméra classique
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-neutral-400">
                  Même plan fixe du début à la fin. Rien n’accroche l’œil dans le flux : l’audience zappe dès 2 secondes.
                </p>
              </div>
            </div>
          </article>

          {/* Right: Same Idea in an Empire Format */}
          <article className="flex flex-col justify-between rounded-2xl border border-empire/35 bg-[#12150e] p-4 sm:p-5 shadow-[0_0_40px_-16px_rgba(218,252,104,0.22)]">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-empire">
                Même idée · Au bon format
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-empire/15 px-2.5 py-0.5 text-[11px] font-semibold text-empire">
                <Check className="h-3 w-3" aria-hidden />
                Retient jusqu’au bout
              </span>
            </div>

            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="relative h-[120px] w-[72px] shrink-0 overflow-hidden rounded-xl border border-empire/40 bg-neutral-900">
                <img
                  src="/formats/tierlist.webp"
                  alt="La même idée habillée en format Tier list Empire"
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-x-1.5 bottom-1.5">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-black/50">
                    <div className="h-full w-[88%] rounded-full bg-empire" />
                  </div>
                </div>
              </div>

              <div className="min-w-0">
                <h3 className="text-[15px] sm:text-base font-semibold tracking-[-0.015em] text-white">
                  Habillage visuel prouvé
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-neutral-300">
                  Tier list, Réaction, FAQ, Flou → Net : le format stoppe le scroll pendant que vous déroulez votre expertise.
                </p>
              </div>
            </div>
          </article>
        </div>

        {/* Subtle visual connector leading straight into UnifiedFormatJourney's H2 right below */}
        <div aria-hidden className="mt-8 sm:mt-10 flex flex-col items-center">
          <span className="h-8 w-px bg-gradient-to-b from-empire/60 to-transparent" />
          <ArrowDown className="mt-1 h-4 w-4 text-empire/80" />
        </div>
      </div>
    </section>
  )
}
