'use client'

import { useCallback, useLayoutEffect, useRef } from 'react'
import { RotateCcw } from 'lucide-react'
import FeaturedInSection from '@/components/FeaturedInSection'

type NetKey = 'linkedin' | 'youtube' | 'instagram' | 'tiktok' | 'x' | 'threads' | 'newsletter'

const NET_KEYS: NetKey[] = [
  'linkedin',
  'youtube',
  'instagram',
  'tiktok',
  'x',
  'threads',
  'newsletter',
]

const NET_INDEX: Record<NetKey, number> = {
  linkedin: 0,
  youtube: 1,
  instagram: 2,
  tiktok: 3,
  x: 4,
  threads: 5,
  newsletter: 6,
}

type LeftCellData =
  | { type: 'tool'; logo: string; name: string; cost: number }
  | { type: 'post'; net: NetKey; views: number }
  | { type: 'empty' }

// Four weeks. The paid tools and the two posts stay sparse on purpose.
const LEFT_DAYS: LeftCellData[] = [
  { type: 'tool', logo: '/tools/chatgpt.png', name: 'ChatGPT', cost: 20 },
  { type: 'empty' },
  { type: 'post', net: 'linkedin', views: 142 },
  { type: 'empty' },
  { type: 'tool', logo: '/tools/taplio.png', name: 'Taplio', cost: 65 },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'tool', logo: '/tools/submagic.png', name: 'Submagic', cost: 49 },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'tool', logo: '/tools/claude.png', name: 'Claude', cost: 22 },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'post', net: 'instagram', views: 136 },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'tool', logo: '/tools/capcut.png', name: 'CapCut', cost: 28 },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
]

type AfterDayData =
  | { kind: 'video'; src: string; pos: string; nets: NetKey[] }
  | { kind: 'text'; av: string; nets: NetKey[] }

const AFTER_FORTNIGHT: AfterDayData[] = [
  { kind: 'video', src: '/formats/long-thumb.webp', pos: 'center 24%', nets: ['linkedin', 'instagram', 'youtube'] },
  { kind: 'text', av: '/demo/kevin-portrait-v13.webp', nets: ['linkedin', 'threads', 'x'] },
  { kind: 'video', src: '/demo/hormozi-reaction-v10.jpg', pos: 'center 24%', nets: ['instagram', 'tiktok', 'threads'] },
  { kind: 'video', src: '/formats/faq.webp', pos: 'center 20%', nets: ['linkedin', 'instagram', 'youtube'] },
  { kind: 'text', av: '/creators/gray.jpg', nets: ['linkedin', 'x', 'newsletter'] },
  { kind: 'video', src: '/formats/long-thumb-1.webp', pos: 'center center', nets: ['youtube', 'threads', 'x'] },
  { kind: 'text', av: '/creators/welsh.webp', nets: ['linkedin', 'instagram'] },

  { kind: 'video', src: '/formats/long-thumb-2.webp', pos: 'center center', nets: ['linkedin', 'instagram', 'tiktok'] },
  { kind: 'text', av: '/demo/kevin-portrait-v13.webp', nets: ['linkedin', 'x', 'threads'] },
  { kind: 'video', src: '/formats/earphones.webp', pos: 'center 25%', nets: ['instagram', 'tiktok', 'youtube'] },
  { kind: 'text', av: '/creators/welsh.webp', nets: ['linkedin', 'newsletter', 'threads'] },
  { kind: 'video', src: '/formats/captions.webp', pos: 'center 25%', nets: ['instagram', 'tiktok', 'x'] },
  { kind: 'video', src: '/formats/tierlist.webp', pos: 'center top', nets: ['youtube', 'linkedin', 'instagram'] },
  { kind: 'video', src: '/demo/kevin-speaking-v11.jpg', pos: 'center 22%', nets: ['linkedin', 'threads', 'x'] },
]

// Same two-week rhythm, played across the whole month.
const AFTER_DAYS: AfterDayData[] = [...AFTER_FORTNIGHT, ...AFTER_FORTNIGHT]

function NetAppIcon({ net }: { net: NetKey }) {
  switch (net) {
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect width="24" height="24" rx="5" fill="#0A66C2" />
          <path
            d="M19.2 19.2h-3.3v-5.1c0-1.22-.02-2.8-1.7-2.8-1.7 0-1.97 1.33-1.97 2.7V19.2H9V8.6h3.15v1.45h.04c.44-.83 1.52-1.7 3.12-1.7 3.34 0 3.95 2.2 3.95 5.05v5.8zM6.35 7.15a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8zM8 19.2H4.7V8.6H8v10.6z"
            fill="#FFFFFF"
          />
        </svg>
      )
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect width="24" height="24" rx="5" fill="#FF0000" />
          <polygon points="9.2,16.8 9.2,7.2 17.4,12" fill="#FFFFFF" />
        </svg>
      )
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect width="24" height="24" rx="5.5" fill="url(#hero-ba-ig-fill)" />
          <rect x="3.5" y="3.5" width="17" height="17" rx="4.6" fill="none" stroke="#FFFFFF" strokeWidth="2.1" />
          <circle cx="12" cy="12" r="4.1" fill="none" stroke="#FFFFFF" strokeWidth="2.1" />
          <circle cx="17.3" cy="6.7" r="1.3" fill="#FFFFFF" />
        </svg>
      )
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect x="0.8" y="0.8" width="22.4" height="22.4" rx="4.6" fill="#09090C" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <path
            d="M16.9 7.3a3.8 3.8 0 0 1-2.9-3.3V3.5h-2.7v10.9a2.25 2.25 0 1 1-1.6-2.15V9.5a5 5 0 1 0 4.3 4.95V9.3a6.4 6.4 0 0 0 3.7 1.2V7.8c-.28 0-.55-.17-.8-.5z"
            fill="#FFFFFF"
          />
        </svg>
      )
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect x="0.8" y="0.8" width="22.4" height="22.4" rx="4.6" fill="#09090C" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <path
            d="M17.2 4.5h2.65l-5.8 6.62 6.82 9.03h-5.34l-4.18-5.47-4.78 5.47H3.9l6.2-7.09L3.56 4.5h5.48l3.78 5 4.38-5zm-.93 14.06h1.47L8.25 6h-1.58l9.6 12.56z"
            fill="#FFFFFF"
          />
        </svg>
      )
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect x="0.8" y="0.8" width="22.4" height="22.4" rx="4.6" fill="#09090C" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="5.2" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          <path
            d="M14.8 12c0 2-1.2 3.2-2.8 3.2-1.5 0-2.5-.9-2.5-2.2 0-1.4 1.1-2.2 2.7-2.2h2.6"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'newsletter':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect width="24" height="24" rx="5" fill="#F59E0B" />
          <rect x="4" y="6.5" width="16" height="11" rx="2" fill="#FFFFFF" />
          <path
            d="m4.5 7.5 7.5 5.2 7.5-5.2"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
  }
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3)
const clamp01 = (x: number) => Math.max(0, Math.min(1, x))

function formatCount(n: number, fr: boolean): string {
  const s = Math.round(n).toString()
  return fr ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export default function HeroBeforeAfter({ fr }: { fr: boolean }) {
  const leftViewsRef = useRef<HTMLSpanElement | null>(null)
  const rightViewsRef = useRef<HTMLSpanElement | null>(null)
  const rightRdvRef = useRef<HTMLSpanElement | null>(null)

  const leftChanWrapRefs = useRef<(HTMLDivElement | null)[]>([])
  const leftChanValRefs = useRef<(HTMLSpanElement | null)[]>([])
  const rightChanWrapRefs = useRef<(HTMLDivElement | null)[]>([])
  const rightChanValRefs = useRef<(HTMLSpanElement | null)[]>([])

  const leftCellRefs = useRef<(HTMLDivElement | null)[]>([])
  const rightCardRefs = useRef<(HTMLDivElement | null)[]>([])
  const rightCardNetRefs = useRef<(HTMLSpanElement | null)[][]>(AFTER_DAYS.map(() => []))

  const rafRef = useRef<number | null>(null)
  const replayingRef = useRef(false)
  const progressRef = useRef(0)
  const frRef = useRef(fr)
  frRef.current = fr

  const trackRef = useRef<HTMLDivElement | null>(null)
  const stickyRef = useRef<HTMLDivElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)

  const paintAvant = useCallback(() => {
    const isFr = frRef.current
    let views = 0
    const counts = new Array<number>(7).fill(0)
    for (let i = 0; i < LEFT_DAYS.length; i++) {
      const cell = leftCellRefs.current[i]
      if (cell) cell.dataset.revealed = '1'
      const item = LEFT_DAYS[i]
      if (item.type === 'post') {
        views += item.views
        counts[NET_INDEX[item.net]] += 1
      }
    }
    if (leftViewsRef.current) {
      leftViewsRef.current.textContent = isFr
        ? `${formatCount(views, true)} vues`
        : `${formatCount(views, false)} views`
    }
    counts.forEach((n, idx) => {
      const lw = leftChanWrapRefs.current[idx]
      const lv = leftChanValRefs.current[idx]
      if (lv) lv.textContent = String(n)
      if (lw) lw.style.opacity = n > 0 ? '0.68' : '0.35'
    })
  }, [])

  // « Avant » stays painted. Only « Après » follows the scroll.
  const applyApres = useCallback((u: number) => {
    const isFr = frRef.current
    const daysCount = AFTER_DAYS.length
    const counts = new Array<number>(7).fill(0)
    const slot = 1 / daysCount

    for (let i = 0; i < daysCount; i++) {
      const p = clamp01((u - i * slot) / (slot * 0.72))
      const ep = easeOutCubic(p)

      const card = rightCardRefs.current[i]
      if (card) {
        card.style.opacity = String(ep)
        card.style.transform = `translateY(${(1 - ep) * 6}px)`
      }
      const day = AFTER_DAYS[i]
      const netSpans = rightCardNetRefs.current[i] || []
      for (let nIdx = 0; nIdx < day.nets.length; nIdx++) {
        const np = clamp01((p - 0.28 - nIdx * 0.16) / 0.45)
        const enp = easeOutCubic(np)
        const el = netSpans[nIdx]
        if (el) {
          el.style.opacity = String(enp)
          el.style.transform = `scale(${0.55 + 0.45 * enp})`
        }
        if (np >= 0.98) counts[NET_INDEX[day.nets[nIdx]]] += 1
      }
    }

    counts.forEach((n, idx) => {
      const rw = rightChanWrapRefs.current[idx]
      const rv = rightChanValRefs.current[idx]
      if (rw) rw.style.opacity = n > 0 ? '1' : '0.35'
      if (rv) {
        rv.textContent = String(n)
        rv.style.color = n > 0 ? '#fafafa' : '#a1a1aa'
      }
    })

    const kpi = clamp01(u)
    const views = Math.round(1_140_000 * kpi)
    if (rightViewsRef.current) {
      rightViewsRef.current.textContent = isFr
        ? `${formatCount(views, true)} ${views <= 1 ? 'vue' : 'vues'}`
        : `${formatCount(views, false)} views`
    }
    const rdv = Math.round(52 * kpi)
    if (rightRdvRef.current) {
      rightRdvRef.current.textContent = isFr
        ? `${rdv > 0 ? '+' : ''}${rdv} ${rdv <= 1 ? 'RDV généré' : 'RDV générés'}`
        : `${rdv > 0 ? '+' : ''}${rdv} calls booked`
    }

    const board = boardRef.current
    if (board) {
      const scale = 0.92 + 0.08 * kpi
      board.style.transform = `scale(${scale})`
    }
  }, [])

  const readProgress = useCallback(() => {
    const track = trackRef.current
    const sticky = stickyRef.current
    if (!track || !sticky) return 0
    const stickyTop = Number.parseFloat(sticky.style.top) || 76
    const pinDistance = Math.max(1, track.offsetHeight - window.innerHeight)
    const hold = Math.min(180, pinDistance * 0.16)
    const animDistance = Math.max(1, pinDistance - hold)
    const passed = stickyTop - track.getBoundingClientRect().top
    return clamp01(passed / animDistance)
  }, [])

  const placeSticky = useCallback(() => {
    const sticky = stickyRef.current
    if (!sticky) return
    const header = 64
    const margin = 16
    const cardH = sticky.offsetHeight || 420
    const top = Math.max(margin, Math.min(header + 12, window.innerHeight - cardH - margin))
    sticky.style.top = `${top}px`
  }, [])

  const replay = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    replayingRef.current = true
    const start = performance.now()
    const duration = 2800
    const tick = (now: number) => {
      const u = clamp01((now - start) / duration)
      progressRef.current = u
      applyApres(u)
      if (u < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        rafRef.current = null
        replayingRef.current = false
        const live = readProgress()
        progressRef.current = live
        applyApres(live)
      }
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [applyApres, readProgress])

  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const track = trackRef.current
    if (track) track.style.height = reduced ? 'auto' : ''

    paintAvant()
    placeSticky()

    const sync = () => {
      if (replayingRef.current) return
      const u = reduced ? 1 : readProgress()
      progressRef.current = u
      applyApres(u)
    }

    sync()
    if (reduced) return

    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        placeSticky()
        sync()
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [applyApres, paintAvant, placeSticky, readProgress, fr])

  const weekdaysDesktop = fr
    ? ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  return (
    <div
      ref={trackRef}
      className="relative hidden w-full border-b border-white/[0.08] bg-[#09090b] md:block md:h-[calc(100svh+1100px)]"
    >
    <div
      ref={stickyRef}
      className="sticky mx-auto w-full max-w-[880px] px-6 pb-10 pt-1 text-left"
      style={{ top: 76 }}
    >
      {/* Shared SVG defs without any 'gradient' CSS class name (respects home-flat.css) */}
      <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden>
        <defs>
          <linearGradient id="hero-ba-ig-fill" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FD5949" />
            <stop offset="50%" stopColor="#D6249F" />
            <stop offset="100%" stopColor="#285AEB" />
          </linearGradient>
        </defs>
      </svg>

      <div
        ref={boardRef}
        className="origin-top will-change-transform"
        style={{ transform: 'scale(0.92)' }}
      >
      <div className="grid w-full grid-cols-2 overflow-hidden rounded-2xl border border-white/[0.11] bg-[#0e0e11]">
        {/* LEFT PANEL: AVANT */}
        <div className="flex min-w-0 flex-col bg-[#0b0b0e] px-2.5 py-2 sm:p-4 md:px-5 md:py-4">
          <div className="mb-1.5 sm:mb-3 flex items-baseline justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-600" />
              <span className="text-[13px] sm:text-[14px] font-medium text-zinc-400 truncate">
                {fr ? 'Avant' : 'Before'}
              </span>
            </div>
            <span className="text-[11px] sm:text-[13px] tabular-nums text-zinc-500 shrink-0">
              <span className="md:hidden">{fr ? '10 h/sem' : '10h/wk'}</span>
              <span className="hidden md:inline">
                {fr ? '10 h / semaine · 5 outils payants' : '10 hrs / week · 5 paid tools'}
              </span>
            </span>
          </div>

          <div className="mb-2 sm:mb-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 border-b border-white/[0.07] pb-2 sm:pb-3 tabular-nums">
            <span
              ref={leftViewsRef}
              className="text-[15px] min-[380px]:text-[17px] sm:text-[22px] font-semibold leading-[1.15] tracking-[-0.025em] text-zinc-400"
            >
              {fr ? '278 vues' : '278 views'}
            </span>
            <span className="text-[11px] sm:text-[13px] font-medium text-zinc-500">
              {fr ? '0 RDV généré' : '0 calls booked'}
            </span>
          </div>

          <div className="mb-2 sm:mb-3 grid grid-cols-7 gap-0.5 md:flex md:items-center md:justify-between md:px-0.5">
            {NET_KEYS.map((net, idx) => (
              <div
                key={net}
                ref={(el) => {
                  leftChanWrapRefs.current[idx] = el
                }}
                className="flex flex-col md:flex-row items-center gap-0.5 md:gap-1.5 transition-opacity duration-200"
                style={{ opacity: 0.35 }}
              >
                <span className="inline-flex h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 overflow-hidden rounded-[3px] sm:rounded-[3.5px]">
                  <NetAppIcon net={net} />
                </span>
                <span
                  ref={(el) => {
                    leftChanValRefs.current[idx] = el
                  }}
                  className="text-[11px] sm:text-[12px] font-medium leading-none tabular-nums text-zinc-400"
                >
                  0
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#09090b] p-2 sm:p-3">
            <div className="mb-2 hidden grid-cols-7 gap-1.5 text-center md:grid">
              {weekdaysDesktop.map((day) => (
                <span key={day} className="text-[11px] font-medium text-zinc-600">
                  {day}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 grid-rows-[repeat(2,46px)] gap-1 md:grid-cols-7 md:grid-rows-[repeat(4,40px)]">
              {LEFT_DAYS.map((item, idx) => {
                const hideOnMobile = idx >= 4 ? 'hidden md:flex' : 'flex'
                if (item.type === 'tool') {
                  return (
                    <div
                      key={idx}
                      ref={(el) => {
                        leftCellRefs.current[idx] = el
                      }}
                      data-revealed="1"
                      className={`group/cell relative ${hideOnMobile} flex-col items-center justify-center gap-1 overflow-hidden rounded-md border border-dashed border-white/[0.06] bg-white/[0.01] p-1 transition-colors data-[revealed=1]:border-solid data-[revealed=1]:border-red-400/[0.18] data-[revealed=1]:bg-red-400/[0.04]`}
                    >
                      <img
                        src={item.logo}
                        alt={item.name}
                        width={18}
                        height={18}
                        loading="eager"
                        className="h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-[4px] object-cover opacity-0 transition-opacity duration-200 group-data-[revealed=1]/cell:opacity-100"
                      />
                      <span className="text-[11px] font-medium leading-none tabular-nums text-[#d4847c] opacity-0 transition-opacity duration-200 group-data-[revealed=1]/cell:opacity-100">
                        {fr ? `−${item.cost} €` : `−€${item.cost}`}
                      </span>
                    </div>
                  )
                }

                if (item.type === 'post') {
                  return (
                    <div
                      key={idx}
                      ref={(el) => {
                        leftCellRefs.current[idx] = el
                      }}
                      data-revealed="1"
                      className={`group/cell relative ${hideOnMobile} flex-col items-center justify-center gap-1 overflow-hidden rounded-md border border-dashed border-white/[0.06] bg-white/[0.01] p-1 transition-colors data-[revealed=1]:border-solid data-[revealed=1]:border-white/[0.11] data-[revealed=1]:bg-white/[0.03]`}
                    >
                      <span className="h-4 w-4 overflow-hidden rounded-[4px] opacity-0 transition-opacity duration-200 group-data-[revealed=1]/cell:opacity-100">
                        <NetAppIcon net={item.net} />
                      </span>
                      <span className="whitespace-nowrap text-[11px] font-medium leading-none tabular-nums text-zinc-400 opacity-0 transition-opacity duration-200 group-data-[revealed=1]/cell:opacity-100">
                        {item.views} v.
                      </span>
                    </div>
                  )
                }

                return (
                  <div
                    key={idx}
                    ref={(el) => {
                      leftCellRefs.current[idx] = el
                    }}
                    data-revealed="1"
                    className={`group/cell relative ${hideOnMobile} flex-col items-center justify-center overflow-hidden rounded-md border border-dashed border-white/[0.06] bg-white/[0.01] p-1`}
                  >
                    <span className="text-[12px] text-zinc-800 opacity-0 transition-opacity duration-200 group-data-[revealed=1]/cell:opacity-100">
                      –
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="mt-2 sm:mt-2.5 flex items-center justify-between text-[11px] sm:text-[12px] text-zinc-500">
            <span className="md:hidden truncate">
              {fr ? '−184 €/mois d’outils' : '−€184/mo in tools'}
            </span>
            <span className="hidden md:inline">
              {fr
                ? '−184 € / mois d’abonnements dispersés'
                : '−€184 / mo in scattered subscriptions'}
            </span>
          </div>
        </div>

        {/* RIGHT PANEL: APRÈS, AVEC EMPIRE */}
        <div className="flex min-w-0 flex-col border-l border-white/[0.07] bg-[#121216] px-2.5 py-2 sm:p-4 md:px-5 md:py-4">
          <div className="mb-1.5 sm:mb-3 flex items-baseline justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-empire" />
              <span className="text-[13px] sm:text-[14px] font-semibold text-zinc-50 truncate">
                <span className="md:hidden">{fr ? 'Après' : 'After'}</span>
                <span className="hidden md:inline">
                  {fr ? 'Après, avec Empire' : 'After, with Empire'}
                </span>
              </span>
            </div>
            <span className="text-[11px] sm:text-[13px] tabular-nums text-zinc-300 shrink-0">
              <span className="md:hidden">{fr ? '1 h/sem' : '1h/wk'}</span>
              <span className="hidden md:inline">
                {fr ? '1 h / semaine · Tout-en-un' : '1 hr / week · All-in-one'}
              </span>
            </span>
          </div>

          <div className="mb-2 sm:mb-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 border-b border-white/[0.07] pb-2 sm:pb-3 tabular-nums">
            <span
              ref={rightViewsRef}
              className="text-[15px] min-[380px]:text-[17px] sm:text-[22px] font-semibold leading-[1.15] tracking-[-0.025em] text-zinc-50 whitespace-nowrap"
            >
              {fr ? '0 vue' : '0 views'}
            </span>
            <span ref={rightRdvRef} className="text-[11px] sm:text-[13px] font-medium text-zinc-100">
              {fr ? '0 RDV généré' : '0 calls booked'}
            </span>
          </div>

          <div className="mb-2 sm:mb-3 grid grid-cols-7 gap-0.5 md:flex md:items-center md:justify-between md:px-0.5">
            {NET_KEYS.map((net, idx) => (
              <div
                key={net}
                ref={(el) => {
                  rightChanWrapRefs.current[idx] = el
                }}
                className="flex flex-col md:flex-row items-center gap-0.5 md:gap-1.5 transition-opacity duration-200"
              >
                <span className="inline-flex h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 overflow-hidden rounded-[3px] sm:rounded-[3.5px]">
                  <NetAppIcon net={net} />
                </span>
                <span
                  ref={(el) => {
                    rightChanValRefs.current[idx] = el
                  }}
                  className="text-[11px] sm:text-[12px] font-medium leading-none tabular-nums text-zinc-50"
                >
                  0
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#09090b] p-2 sm:p-3">
            <div className="mb-2 hidden grid-cols-7 gap-1.5 text-center md:grid">
              {weekdaysDesktop.map((day) => (
                <span key={day} className="text-[11px] font-medium text-zinc-600">
                  {day}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 grid-rows-[repeat(2,46px)] gap-1 md:grid-cols-7 md:grid-rows-[repeat(4,40px)]">
              {AFTER_DAYS.map((day, idx) => {
                const hideOnMobile = idx >= 4 ? 'hidden md:block' : 'block'
                return (
                  <div
                    key={idx}
                    className={`relative ${hideOnMobile} overflow-hidden rounded-md border border-white/[0.04] bg-white/[0.01]`}
                  >
                    <div
                      ref={(el) => {
                        rightCardRefs.current[idx] = el
                      }}
                      className="absolute inset-0 flex flex-col overflow-hidden rounded-md border border-white/[0.14] bg-[#16161b] opacity-0 will-change-[transform,opacity]"
                    >
                      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#141419]">
                        {day.kind === 'video' ? (
                          <img
                            src={day.src}
                            alt=""
                            loading="eager"
                            className="block h-full w-full object-cover saturate-[0.85] contrast-[1.03]"
                            style={{ objectPosition: day.pos }}
                          />
                        ) : (
                          <div className="flex h-full items-center gap-1.5 p-1.5">
                            <img
                              src={day.av}
                              alt=""
                              loading="eager"
                              className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 rounded-full object-cover"
                            />
                            <div className="flex flex-1 flex-col gap-[3px]">
                              <span className="block h-[2.5px] w-[90%] rounded-sm bg-white/80" />
                              <span className="block h-[2.5px] w-[62%] rounded-sm bg-white/30" />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex h-[16px] sm:h-[18px] shrink-0 items-center justify-center gap-[2.5px] sm:gap-[3px] border-t border-white/[0.08] bg-[#0b0b0e]">
                        {day.nets.map((nKey, nIdx) => (
                          <span
                            key={nKey}
                            ref={(el) => {
                              if (!rightCardNetRefs.current[idx]) {
                                rightCardNetRefs.current[idx] = []
                              }
                              rightCardNetRefs.current[idx][nIdx] = el
                            }}
                            className="inline-flex h-[11px] w-[11px] sm:h-3 sm:w-3 overflow-hidden rounded-[2.5px] sm:rounded-[3px] will-change-[transform,opacity]"
                          >
                            <NetAppIcon net={nKey} />
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="mt-2 sm:mt-2.5 flex items-center justify-between gap-2 text-[11px] sm:text-[12px] text-zinc-500">
            <span className="md:hidden truncate">
              {fr ? '7 réseaux en auto' : '7 channels on autopilot'}
            </span>
            <span className="hidden md:inline truncate">
              {fr
                ? '1 interview déclinée chaque jour sur vos réseaux'
                : '1 interview repurposed daily across your channels'}
            </span>
            <button
              type="button"
              onClick={replay}
              aria-label={fr ? 'Rejouer l’animation' : 'Replay animation'}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 py-0.5 text-[11px] sm:text-[12px] font-medium text-zinc-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-empire/60 rounded"
            >
              <RotateCcw className="h-3 w-3" aria-hidden />
              <span className="hidden sm:inline">{fr ? 'Rejouer' : 'Replay'}</span>
            </button>
          </div>
        </div>
      </div>
      </div>

      <div className="mt-5">
        <FeaturedInSection variant="monochrome" />
      </div>
    </div>
    </div>
  )
}
