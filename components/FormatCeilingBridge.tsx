'use client'

import { ArrowDown, ArrowRight, Heart, MessageCircle, Play } from 'lucide-react'

const KEVIN_FRAME = '/demo/kevin-speaking-v11.jpg'

const PRODUCTIVITY_BOOKS = [
  {
    rank: 1,
    shortTitle: 'ATOMIC\nHABITS',
    bg: '#f7f3e8',
    fg: '#18181b',
    accent: '#d97706',
    featured: true,
  },
  {
    rank: 2,
    shortTitle: 'DEEP\nWORK',
    bg: '#facc15',
    fg: '#111827',
    accent: '#111827',
    featured: false,
  },
  {
    rank: 3,
    shortTitle: '$100M\nOFFERS',
    bg: '#111827',
    fg: '#f8fafc',
    accent: '#eab308',
    featured: false,
  },
  {
    rank: 4,
    shortTitle: 'ESSEN-\nTIALISM',
    bg: '#ffffff',
    fg: '#111827',
    accent: '#ef4444',
    featured: false,
  },
  {
    rank: 5,
    shortTitle: '4-HOUR\nWEEK',
    bg: '#ea580c',
    fg: '#ffffff',
    accent: '#fed7aa',
    featured: false,
  },
] as const

export default function FormatCeilingBridge() {
  return (
    <section
      id="formula-ceiling"
      data-format-bridge
      aria-labelledby="format-ceiling-title"
      className="relative w-full border-t border-white/[0.07] bg-[#090909] px-3.5 pt-10 pb-8 sm:px-6 sm:pt-12 sm:pb-10"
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
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-empire">
            Pourquoi vos vues plafonnent
          </p>
          <h2
            id="format-ceiling-title"
            className="text-[24px] min-[390px]:text-[27px] sm:text-[2.15rem] lg:text-[2.45rem] font-semibold tracking-[-0.035em] leading-[1.09] text-white text-balance"
          >
            Vous êtes bloqué à 1 000 vues{' '}
            <span className="text-empire">parce que vous n’utilisez pas les formats.</span>
          </h2>
          <p className="mx-auto mt-2.5 max-w-2xl text-[13.5px] sm:text-[15px] leading-relaxed text-neutral-400 text-balance">
            Parler seul face caméra marche, mais demande des années avant d’être maîtrisé. Le bon format transforme la même idée brute en une vidéo qui retient l’audience dès la première seconde.
          </p>
        </div>

        {/* Shared Starting Idea Connector -> Proves both Reels start from the exact same idea */}
        <div className="mx-auto mt-4 sm:mt-5 flex max-w-[465px] flex-col items-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-[#141418] px-3.5 py-1 text-[11px] sm:text-xs shadow-sm">
            <span className="font-semibold uppercase tracking-[0.1em] text-empire">
              Même idée
            </span>
            <span aria-hidden className="text-white/25">·</span>
            <span className="font-medium text-neutral-200">
              Parler du livre <strong className="font-semibold text-white">Atomic Habits</strong>
            </span>
          </div>
          {/* Visual fork splitting into Before (left) and After (right) */}
          <div aria-hidden className="relative h-3 w-[54%] border-x border-t border-white/[0.14] rounded-t-lg mt-1">
            <span className="absolute -top-1 left-1/2 h-1 w-px -translate-x-1/2 bg-white/[0.14]" />
          </div>
        </div>

        {/* Side-by-Side 1v1 Reel Duel */}
        <div className="relative mx-auto mt-0.5 grid max-w-[465px] grid-cols-2 items-start gap-3 sm:gap-6">
          {/* Center floating arrow badge on desktop/tablet */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-[43%] z-20 -translate-x-1/2 -translate-y-1/2 hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-empire/40 bg-[#11130d] text-empire shadow-[0_8px_24px_rgba(0,0,0,0.75)]"
          >
            <ArrowRight className="h-4 w-4" />
          </div>

          {/* LEFT REEL: Raw Idea Front-Cam ("Mon livre préféré c'est Atomic Habits") -> 840 views */}
          <figure className="flex flex-col">
            <div className="mb-1.5 flex items-center justify-center sm:justify-between gap-1 px-0.5">
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.1em] text-neutral-500">
                Avant · Sans format
              </span>
            </div>

            <div className="relative aspect-[9/13.5] w-full overflow-hidden rounded-2xl sm:rounded-[20px] border border-white/[0.12] bg-[#141417] shadow-[0_18px_40px_-15px_rgba(0,0,0,0.8)]">
              <img
                src={KEVIN_FRAME}
                alt="Kevin seul face caméra parlant de son livre préféré"
                className="h-full w-full object-cover object-[50%_28%] brightness-[0.88]"
                loading="lazy"
              />

              {/* Bottom gradient for native Reel UI legibility */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 via-black/45 to-transparent"
              />

              {/* Plain raw spoken hook */}
              <div className="absolute left-2.5 right-8 sm:right-9 bottom-11 sm:bottom-12 text-left">
                <span className="inline-block rounded-md bg-black/80 px-2 py-1 text-[10px] sm:text-[11.5px] font-semibold leading-snug text-neutral-100 border border-white/10">
                  « Mon livre préféré, c’est Atomic Habits »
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
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-black/75 px-2.5 py-1 backdrop-blur-sm border border-white/[0.12]">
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
                « Mon livre préféré, c’est… »
              </p>
              <p className="mt-0.5 text-[11px] sm:text-xs leading-snug text-neutral-500">
                Face cam brut : demande des années de métier pour retenir.
              </p>
            </figcaption>
          </figure>

          {/* RIGHT REEL: Same Idea in Empire Top-5 Visual Format -> 150 K views */}
          <figure className="flex flex-col">
            <div className="mb-1.5 flex items-center justify-center sm:justify-between gap-1 px-0.5">
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.1em] text-empire">
                Après · Format Empire
              </span>
            </div>

            <div className="relative aspect-[9/13.5] w-full overflow-hidden rounded-2xl sm:rounded-[20px] border-2 border-empire/55 bg-[#121410] shadow-[0_0_50px_-12px_rgba(218,252,104,0.28)] flex flex-col">
              {/* Top half: Viral "5 Books for Productivity" Visual Format */}
              <div className="relative z-10 flex h-[48%] flex-col justify-between bg-[#14161b] px-2 pt-2 pb-2.5 sm:px-2.5 sm:pt-2.5 sm:pb-3 border-b border-white/10">
                {/* Viral Hook Banner */}
                <div className="rounded-lg bg-white px-2 py-1 sm:py-1.5 text-center shadow-sm">
                  <p className="text-[9px] sm:text-[10.5px] font-extrabold leading-[1.18] tracking-[-0.02em] text-neutral-950">
                    Voici mes 5 livres préférés pour gagner en productivité
                  </p>
                </div>

                {/* 5 Visual Book Covers Row (Atomic Habits highlighted as #1) */}
                <div className="grid grid-cols-5 gap-1 sm:gap-1.5 items-end pt-1">
                  {PRODUCTIVITY_BOOKS.map((book) => (
                    <div key={book.rank} className="flex flex-col items-center gap-0.5">
                      <span
                        className={`text-[8px] sm:text-[9px] font-black leading-none ${
                          book.featured ? 'text-empire' : 'text-neutral-400'
                        }`}
                      >
                        #{book.rank}
                      </span>
                      <div
                        className={`relative flex aspect-[2/3] w-full flex-col items-center justify-center rounded-[3px] p-0.5 text-center shadow-md ${
                          book.featured
                            ? 'ring-2 ring-empire shadow-[0_0_12px_rgba(218,252,104,0.45)]'
                            : 'opacity-90 ring-1 ring-white/15'
                        }`}
                        style={{ backgroundColor: book.bg, color: book.fg }}
                      >
                        {/* Book spine subtle highlight */}
                        <span
                          aria-hidden
                          className="pointer-events-none absolute inset-y-0 left-0 w-[2px] bg-black/15"
                        />
                        <span
                          aria-hidden
                          className="mb-0.5 h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: book.accent }}
                        />
                        <span className="whitespace-pre-line text-[5.5px] sm:text-[6.5px] font-black leading-[1.05] tracking-tight">
                          {book.shortTitle}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom half: Real Kevin speaking on the exact same book */}
              <div className="relative h-[52%] w-full overflow-hidden">
                <img
                  src={KEVIN_FRAME}
                  alt="Kevin présentant ses 5 livres de productivité avec Atomic Habits en numéro 1"
                  className="h-full w-full object-cover object-[50%_24%]"
                  loading="lazy"
                />

                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/90 via-black/45 to-transparent"
                />

                {/* Subtitle tying back to Atomic Habits */}
                <div className="absolute left-2.5 right-8 sm:right-9 bottom-11 sm:bottom-12 text-left">
                  <span className="inline-block rounded bg-empire px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10.5px] font-extrabold leading-tight tracking-tight text-black shadow">
                    N°1 : Atomic Habits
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
                « Voici mes 5 livres préférés… »
              </p>
              <p className="mt-0.5 text-[11px] sm:text-xs leading-snug text-neutral-300">
                Même idée, mise en format : retient jusqu’au livre n°5.
              </p>
            </figcaption>
          </figure>
        </div>

        <p className="mt-4 text-center text-[10.5px] text-neutral-500">
          Comparaison illustrée sur une même idée.
        </p>

        {/* Subtle visual connector leading straight into UnifiedFormatJourney's H2 right below */}
        <div aria-hidden className="mt-3.5 sm:mt-4 flex flex-col items-center">
          <span className="h-5 w-px bg-gradient-to-b from-empire/60 to-transparent" />
          <ArrowDown className="mt-0.5 h-3.5 w-3.5 text-empire/80" />
        </div>
      </div>
    </section>
  )
}
