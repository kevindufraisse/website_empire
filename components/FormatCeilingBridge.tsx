'use client'

import { ArrowDown, Check, Clock } from 'lucide-react'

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
            Parler seul face caméra, ça marche, mais ça prend des années avant d’être bon. Sans cette maîtrise du rythme et du storytelling, même une très bonne idée reste bloquée sous les 1 000 vues.
          </p>
        </div>

        {/* Visual Same-Idea Contrast: Pure Front-Cam Mastery vs Empire Format Shortcut */}
        <div className="mx-auto mt-9 sm:mt-11 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          {/* Left: Pure Front Cam */}
          <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111114] p-4 sm:p-5">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                Face caméra seul
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-neutral-400">
                <Clock className="h-3 w-3 text-neutral-500" aria-hidden />
                Des années de pratique
              </span>
            </div>

            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="relative h-[120px] w-[72px] shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-neutral-900">
                <img
                  src="/demo/kevin-speaking-v11.jpg"
                  alt="Face caméra seul demandant des années de pratique"
                  className="h-full w-full object-cover opacity-75 grayscale-[25%]"
                  loading="lazy"
                />
                <div className="absolute inset-x-1.5 bottom-1.5">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                    <div className="h-full w-[18%] rounded-full bg-neutral-400" />
                  </div>
                </div>
              </div>

              <div className="min-w-0">
                <h3 className="text-[15px] sm:text-base font-semibold tracking-[-0.015em] text-neutral-200">
                  Tout repose sur votre jeu
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-neutral-400">
                  Intonation, rythme, relances : tant que vous n’avez pas le niveau d’un créateur aguerri, vos vidéos plafonnent.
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
                Marche dès le jour 1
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
                  Le format porte la rétention
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-neutral-300">
                  Tier list, Réaction, FAQ, Flou → Net : la mécanique visuelle retient l’audience à votre place, sans être un pro face caméra.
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
