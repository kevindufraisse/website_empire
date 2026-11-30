'use client'

import { ArrowDown, ArrowRight, Heart, MessageCircle, Play } from 'lucide-react'
import styles from './FormatCeilingBridge.module.css'

const KEVIN_FRAME = '/demo/kevin-speaking-v11.jpg'

type BlurBookItem = {
  id: string
  name: string
  cover: string
  state: 'revealed' | 'animating' | 'blurred'
}

const ROW_ONE_BOOKS: readonly BlurBookItem[] = [
  {
    id: 'atomic-habits',
    name: 'Atomic Habits',
    cover: '/demo/books/atomic-habits.jpg',
    state: 'revealed',
  },
  {
    id: 'deep-work',
    name: 'Deep Work',
    cover: '/demo/books/deep-work.jpg',
    state: 'animating',
  },
  {
    id: '100m-offers',
    name: '$100M Offers',
    cover: '/demo/books/100m-offers.jpg',
    state: 'blurred',
  },
]

const ROW_TWO_BOOKS: readonly BlurBookItem[] = [
  {
    id: 'essentialism',
    name: 'Essentialism',
    cover: '/demo/books/essentialism.jpg',
    state: 'blurred',
  },
  {
    id: '4hour-workweek',
    name: 'Semaine de 4h',
    cover: '/demo/books/4hour-workweek.jpg',
    state: 'blurred',
  },
]

const APP_TEXT_SHADOW = '0 2px 10px rgba(0, 0, 0, 0.9)'

function BlurRevealTile({ item }: { item: BlurBookItem }) {
  const isAlwaysSharp = item.state === 'revealed'
  const isAnimating = item.state === 'animating'

  return (
    <div className="flex w-[24%] sm:w-[24.5%] flex-col items-center">
      <div
        className={`relative aspect-square w-full overflow-hidden rounded-[22%] bg-[#141416] ${
          isAlwaysSharp
            ? styles.ringFirst
            : isAnimating
              ? styles.ringSecond
              : 'shadow-[0_6px_16px_rgba(0,0,0,0.85)]'
        }`}
      >
        <img
          src={item.cover}
          alt=""
          draggable={false}
          loading="lazy"
          className={`h-full w-full object-cover object-center ${
            isAnimating ? styles.coverSecond : ''
          }`}
          style={
            isAlwaysSharp
              ? undefined
              : isAnimating
                ? undefined
                : { filter: 'blur(6px) saturate(0.8)', transform: 'scale(1.25)' }
          }
        />
      </div>

      <div
        className="relative mt-0.5 sm:mt-1 h-3 sm:h-3.5 w-[132%] text-center text-[6.8px] sm:text-[8px] font-semibold leading-tight tracking-[-0.02em]"
        style={{ textShadow: APP_TEXT_SHADOW }}
      >
        {isAlwaysSharp ? (
          <span className="block whitespace-nowrap text-white">{item.name}</span>
        ) : isAnimating ? (
          <>
            <span
              className={`absolute inset-0 whitespace-nowrap text-white ${styles.nameRevealedSecond}`}
            >
              {item.name}
            </span>
            <span
              className={`absolute inset-0 whitespace-nowrap text-white/55 ${styles.nameHiddenSecond}`}
            >
              ???
            </span>
          </>
        ) : (
          <span className="block whitespace-nowrap text-white/55">???</span>
        )}
      </div>
    </div>
  )
}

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
                <span className="inline-block rounded-md bg-black/80 px-2 py-1 text-[10px] sm:text-[11px] font-semibold leading-snug text-neutral-100 border border-white/10">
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

          {/* RIGHT REEL: Authentic Empire App "Flou -> Net" (BlurRevealPane) -> 150 K views */}
          <figure className="flex flex-col">
            <div className="mb-1.5 flex items-center justify-center sm:justify-between gap-1 px-0.5">
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.1em] text-empire">
                Après · Format Flou → Net
              </span>
            </div>

            <div className="relative aspect-[9/13.5] w-full overflow-hidden rounded-2xl sm:rounded-[20px] border-2 border-empire/55 bg-[#0f1014] shadow-[0_0_50px_-12px_rgba(218,252,104,0.28)]">
              {/* Full-bleed camera background with natural headroom for the floating BlurReveal overlay */}
              <img
                src={KEVIN_FRAME}
                alt=""
                aria-hidden
                className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover object-top blur-xl brightness-[0.45]"
                loading="lazy"
              />
              <img
                src={KEVIN_FRAME}
                alt="Kevin présentant ses 5 livres de productivité avec le format Flou vers Net d’Empire"
                className="absolute inset-x-0 bottom-0 h-[72%] w-full object-cover object-[50%_18%]"
                style={{
                  WebkitMaskImage:
                    'linear-gradient(to bottom, transparent 0%, black 18%, black 100%)',
                  maskImage:
                    'linear-gradient(to bottom, transparent 0%, black 18%, black 100%)',
                }}
                loading="lazy"
              />

              {/* Subtle top vignette so floating white title & rounded tiles pop just like in TierListStage */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-[50%] bg-gradient-to-b from-black/70 via-black/30 to-transparent"
              />

              {/* EXACT Empire App BlurRevealPane overlay (floating directly on full-bleed camera, NO box) */}
              <div className="pointer-events-none absolute inset-x-1.5 sm:inset-x-2 top-2 sm:top-2.5 z-10 flex flex-col items-center">
                <p
                  className="px-1 text-center text-[9px] sm:text-[10.5px] font-semibold leading-[1.16] tracking-[-0.015em] text-white"
                  style={{ textShadow: APP_TEXT_SHADOW }}
                >
                  5 livres pour gagner en productivité
                </p>

                {/* Row 1: 3 rounded-square tiles */}
                <div className="mt-1 sm:mt-1.5 flex w-full items-start justify-center gap-2.5 sm:gap-3">
                  {ROW_ONE_BOOKS.map((book) => (
                    <BlurRevealTile key={book.id} item={book} />
                  ))}
                </div>

                {/* Row 2: 2 centered rounded-square tiles (exact blurRevealCell centering) */}
                <div className="mt-0.5 sm:mt-1 flex w-full items-start justify-center gap-2.5 sm:gap-3">
                  {ROW_TWO_BOOKS.map((book) => (
                    <BlurRevealTile key={book.id} item={book} />
                  ))}
                </div>
              </div>

              {/* Bottom gradient for native Reel UI legibility */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/90 via-black/45 to-transparent"
              />

              {/* Spoken hook caption synced with active revealed book */}
              <div className="absolute left-2.5 right-8 sm:right-9 bottom-11 sm:bottom-12 text-left">
                <span className="relative inline-grid rounded-md bg-black/80 px-2 py-1 text-[10px] sm:text-[11px] font-semibold leading-snug text-white border border-white/15">
                  <span className={`col-start-1 row-start-1 ${styles.nameHiddenSecond}`}>
                    « N°1 : Atomic Habits… »
                  </span>
                  <span className={`col-start-1 row-start-1 ${styles.nameRevealedSecond}`}>
                    « N°2 : Deep Work… »
                  </span>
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

            <figcaption className="mt-2 sm:mt-2.5 px-0.5">
              <p className="text-xs sm:text-[13.5px] font-semibold text-white">
                « 5 livres pour gagner en productivité »
              </p>
              <p className="mt-0.5 text-[11px] sm:text-xs leading-snug text-neutral-300">
                Format Flou → Net : tant que les 5 ne sont pas dévoilés, on reste.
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
