'use client'

import { ArrowDown, ArrowRight, Heart, MessageCircle, Play } from 'lucide-react'

const FOUNDER_PHOTO = '/legende/client-interview.jpg'

const TIER_ROWS = [
  { rank: 'S', bg: '#ff7f7f', photos: ['/webinar/anthony-bourbon.jpg'] },
  { rank: 'A', bg: '#ffbf7f', photos: ['/webinar/yomi-denzel.jpg'] },
  { rank: 'B', bg: '#ffdf7f', photos: ['/webinar/oussama-ammar.jpg'] },
  { rank: 'C', bg: '#bfff7f', photos: [] },
] as const

export default function FormatCeilingBridge() {
  return (
    <section
      id="formula-ceiling"
      data-format-bridge
      aria-labelledby="format-ceiling-title"
      className="relative w-full border-t border-white/[0.07] bg-[#090909] px-3.5 pt-11 pb-9 sm:px-6 sm:pt-16 sm:pb-12"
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
        {/* Compact, punchy header */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-empire">
            Même entrepreneur · Même idée
          </p>
          <h2
            id="format-ceiling-title"
            className="text-[25px] min-[390px]:text-[28px] sm:text-4xl lg:text-[2.55rem] font-semibold tracking-[-0.035em] leading-[1.09] text-white text-balance"
          >
            Vous êtes bloqué à 1 000 vues{' '}
            <span className="text-empire">parce que vous n’utilisez pas les formats.</span>
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-[13.5px] sm:text-[15.5px] leading-relaxed text-neutral-400 text-balance">
            Parler seul face caméra marche, mais prend des années avant d’être maîtrisé. Avec un format visuel, la structure retient l’audience à votre place dès votre première vidéo.
          </p>
        </div>

        {/* Side-by-Side 1v1 Reel Duel (fits cleanly in one viewport on desktop, laptop & mobile) */}
        <div className="relative mx-auto mt-6 sm:mt-8 grid max-w-[490px] grid-cols-2 items-start gap-3 sm:gap-6">
          {/* Center floating arrow badge on desktop/tablet */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-[43%] z-20 -translate-x-1/2 -translate-y-1/2 hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-empire/40 bg-[#11130d] text-empire shadow-[0_8px_24px_rgba(0,0,0,0.75)]"
          >
            <ArrowRight className="h-4 w-4" />
          </div>

          {/* LEFT REEL: Raw Front-Cam -> 840 views */}
          <figure className="flex flex-col">
            <div className="mb-1.5 flex items-center justify-between gap-1 px-0.5">
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.1em] text-neutral-500">
                Avant · Sans format
              </span>
            </div>

            <div className="relative aspect-[9/14.2] w-full overflow-hidden rounded-2xl sm:rounded-[20px] border border-white/[0.12] bg-[#141417] shadow-[0_18px_40px_-15px_rgba(0,0,0,0.8)]">
              <img
                src={FOUNDER_PHOTO}
                alt="Entrepreneur filmé seul face caméra dans son bureau"
                className="h-full w-full object-cover object-center brightness-[0.86]"
                loading="lazy"
              />

              {/* Subtle bottom gradient for native Reel UI legibility */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
              />

              {/* Standard plain talking-head subtitle (leaves space for right-hand icons) */}
              <div className="absolute left-2.5 right-8 sm:right-9 bottom-11 sm:bottom-12 text-left">
                <span className="inline-block rounded-md bg-black/75 px-2 py-1 text-[10px] sm:text-[11px] font-medium leading-tight text-neutral-200">
                  « Ça dépend de votre objectif… »
                </span>
              </div>

              {/* Right-side muted Reel engagement */}
              <div
                aria-hidden
                className="absolute right-2 sm:right-2.5 bottom-11 sm:bottom-12 flex flex-col items-center gap-1.5 text-white/60"
              >
                <span className="flex flex-col items-center text-[9px] sm:text-[10px] font-medium">
                  <Heart className="h-3.5 w-3.5" />
                  14
                </span>
                <span className="flex flex-col items-center text-[9px] sm:text-[10px] font-medium">
                  <MessageCircle className="h-3.5 w-3.5" />
                  1
                </span>
              </div>

              {/* Bottom-left Instagram/TikTok View Counter */}
              <div className="absolute inset-x-2.5 sm:inset-x-3 bottom-2.5 flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-black/70 px-2.5 py-1 backdrop-blur-sm border border-white/[0.12]">
                  <Play className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-neutral-300 text-neutral-300" aria-hidden />
                  <span className="text-sm sm:text-base font-bold tabular-nums tracking-tight text-neutral-200">
                    840
                  </span>
                  <span className="text-[10px] sm:text-xs font-medium text-neutral-400">vues</span>
                </div>
              </div>
            </div>

            <figcaption className="mt-2 sm:mt-2.5 px-0.5">
              <p className="text-xs sm:text-[13.5px] font-semibold text-neutral-300">
                Face caméra seul
              </p>
              <p className="mt-0.5 text-[11px] sm:text-xs leading-snug text-neutral-500">
                Demande des années de métier pour retenir l’attention.
              </p>
            </figcaption>
          </figure>

          {/* RIGHT REEL: Same Founder + Same Idea in Empire Tier List Format -> 150 K views */}
          <figure className="flex flex-col">
            <div className="mb-1.5 flex items-center justify-between gap-1 px-0.5">
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.1em] text-empire">
                Après · Format Empire
              </span>
            </div>

            <div className="relative aspect-[9/14.2] w-full overflow-hidden rounded-2xl sm:rounded-[20px] border-2 border-empire/55 bg-[#121410] shadow-[0_0_50px_-12px_rgba(218,252,104,0.28)] flex flex-col">
              {/* Top half: Live Empire Tier List visual mechanic */}
              <div className="relative z-10 flex h-[47%] flex-col justify-between bg-[#141519] p-2 sm:p-2.5 border-b border-white/10">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-[9.5px] sm:text-[11px] font-bold tracking-tight text-white">
                    Créateurs business
                  </span>
                  <span className="shrink-0 rounded bg-empire/20 px-1.5 py-0.5 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider text-empire">
                    Tier list
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  {TIER_ROWS.map((row) => (
                    <div
                      key={row.rank}
                      className="flex h-[18px] sm:h-[22px] items-center gap-1.5 rounded-[4px] bg-white/[0.05] pr-1.5 overflow-hidden"
                    >
                      <span
                        className="flex h-full w-4 sm:w-5 shrink-0 items-center justify-center text-[9.5px] sm:text-[10.5px] font-black text-neutral-950"
                        style={{ backgroundColor: row.bg }}
                      >
                        {row.rank}
                      </span>
                      <div className="flex items-center gap-1">
                        {row.photos.map((src) => (
                          <img
                            key={src}
                            src={src}
                            alt=""
                            className="h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-full object-cover ring-1 ring-white/30"
                            loading="lazy"
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom half: Exact same entrepreneur speaking */}
              <div className="relative h-[53%] w-full overflow-hidden">
                <img
                  src={FOUNDER_PHOTO}
                  alt="Le même entrepreneur dans le format Tier list Empire"
                  className="h-full w-full object-cover object-[50%_22%]"
                  loading="lazy"
                />

                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/90 via-black/40 to-transparent"
                />

                {/* Punchy format hook caption */}
                <div className="absolute left-2.5 right-8 sm:right-9 bottom-11 sm:bottom-12 text-left">
                  <span className="inline-block rounded bg-empire px-1.5 sm:px-2 py-0.5 text-[8.5px] sm:text-[10px] font-extrabold uppercase leading-tight tracking-tight text-black shadow">
                    Mon classement
                  </span>
                </div>

                {/* Right-side strong Reel engagement */}
                <div
                  aria-hidden
                  className="absolute right-2 sm:right-2.5 bottom-11 sm:bottom-12 flex flex-col items-center gap-1.5 text-white"
                >
                  <span className="flex flex-col items-center text-[9px] sm:text-[10px] font-semibold">
                    <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                    4,8 K
                  </span>
                  <span className="flex flex-col items-center text-[9px] sm:text-[10px] font-semibold">
                    <MessageCircle className="h-3.5 w-3.5" />
                    612
                  </span>
                </div>

                {/* Bottom-left Viral View Counter */}
                <div className="absolute inset-x-2.5 sm:inset-x-3 bottom-2.5 flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-empire px-2.5 py-1 shadow-[0_6px_20px_rgba(218,252,104,0.35)]">
                    <Play className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-black text-black" aria-hidden />
                    <span className="text-sm sm:text-base font-extrabold tabular-nums tracking-tight text-black">
                      150 K
                    </span>
                    <span className="text-[10px] sm:text-xs font-bold text-black/80">vues</span>
                  </div>
                </div>
              </div>
            </div>

            <figcaption className="mt-2 sm:mt-2.5 px-0.5">
              <p className="text-xs sm:text-[13.5px] font-semibold text-white">
                Même idée, au bon format
              </p>
              <p className="mt-0.5 text-[11px] sm:text-xs leading-snug text-neutral-300">
                Le format capte l’œil et fait débattre dès le jour 1.
              </p>
            </figcaption>
          </figure>
        </div>

        <p className="mt-4 text-center text-[10.5px] text-neutral-500">
          Comparaison illustrée sur un même sujet.
        </p>

        {/* Subtle visual connector leading straight into UnifiedFormatJourney's H2 right below */}
        <div aria-hidden className="mt-4 sm:mt-5 flex flex-col items-center">
          <span className="h-5 w-px bg-gradient-to-b from-empire/60 to-transparent" />
          <ArrowDown className="mt-0.5 h-3.5 w-3.5 text-empire/80" />
        </div>
      </div>
    </section>
  )
}
