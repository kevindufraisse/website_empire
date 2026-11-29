'use client'

/**
 * FeaturedInSection - bandeau "Vu dans / Featured in" avec les logos des
 * médias/entreprises qui ont relayé Kevin.
 *
 * `variant="monochrome"` (utilisé sous le Hero sombre) :
 * harmonise optiquement la taille et le contraste des 12 marques sur fond noir,
 * sans tuiles blanches agressives ni vignettes PNG minuscules/floues.
 */

import { useState, type ReactNode } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'

type Outlet = {
  slug: string
  name: string
  ext: 'png' | 'svg' | null
}

const OUTLETS: Outlet[] = [
  { slug: 'bfm-business', name: 'BFM Business', ext: 'png' },
  { slug: 'business-insider', name: 'Business Insider', ext: 'png' },
  { slug: 'nouvel-obs', name: 'L’Obs', ext: 'png' },
  { slug: 'entrepreneurs-com', name: 'Entrepreneurs.com', ext: 'png' },
  { slug: 'big-media', name: 'BiG media', ext: 'svg' },
  { slug: 'scalezia', name: 'Scalezia', ext: 'svg' },
  { slug: 'lempire', name: 'lempire', ext: 'svg' },
  { slug: 'the-family', name: 'The Family', ext: 'png' },
  { slug: 'waalaxy', name: 'Waalaxy', ext: null },
  { slug: 'iconoclass', name: 'ICONOCLASS', ext: 'png' },
  { slug: 'le-declic', name: 'Le Déclic', ext: 'png' },
  { slug: 'little-big-things', name: 'Little Big Things', ext: 'png' },
]

function MonochromeBrandMark({ slug, name }: { slug: string; name: string }): ReactNode {
  switch (slug) {
    case 'bfm-business':
      return (
        <span className="inline-flex items-center gap-2 select-none" aria-label={name}>
          <span className="inline-flex flex-col items-center justify-center rounded-[5px] border border-white/80 bg-white/[0.08] px-2 py-0.5 leading-none">
            <span className="text-[14px] font-black tracking-[-0.04em] text-white">BFM</span>
            <span className="mt-[2px] text-[6.5px] font-extrabold tracking-[0.08em] text-white/90 uppercase">
              BUSINESS
            </span>
          </span>
          <span className="hidden sm:inline text-xs font-bold tracking-tight text-white/85">
            BFM Business
          </span>
        </span>
      )

    case 'business-insider':
      return (
        <span
          className="inline-flex flex-col items-start leading-[0.94] font-extrabold uppercase tracking-[-0.02em] text-[12px] sm:text-[13px] text-white/85 select-none"
          aria-label={name}
        >
          <span>BUSINESS</span>
          <span>INSIDER</span>
        </span>
      )

    case 'nouvel-obs':
      return (
        <span
          className="font-serif text-[18px] sm:text-[20px] font-bold tracking-[-0.03em] text-white/90 select-none"
          aria-label={name}
        >
          L’OBS
        </span>
      )

    case 'entrepreneurs-com':
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/press/entrepreneurs-com.png"
          alt={name}
          loading="lazy"
          className="h-5 sm:h-6 w-auto max-w-[148px] object-contain brightness-0 invert opacity-85 transition-opacity group-hover:opacity-100"
        />
      )

    case 'big-media':
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/press/big-media.svg"
          alt={name}
          loading="lazy"
          className="h-7 sm:h-8 w-auto object-contain brightness-0 invert opacity-85 transition-opacity group-hover:opacity-100"
        />
      )

    case 'scalezia':
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/press/scalezia.svg"
          alt={name}
          loading="lazy"
          className="h-5 sm:h-6 w-auto max-w-[132px] object-contain brightness-0 invert opacity-85 transition-opacity group-hover:opacity-100"
        />
      )

    case 'lempire':
      return (
        <span className="inline-flex items-center gap-1.5 text-white/85 group-hover:text-white transition-colors select-none" aria-label={name}>
          <svg
            width="22"
            height="22"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="1" y="1" width="30" height="30" rx="6" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.5" />
            <path d="M23.055 20.259H7.79c-.436 0-.79.354-.79.79v1.108c0 .436.354.79.79.79h15.265c.436 0 .79-.354.79-.79v-1.108c0-.436-.354-.79-.79-.79Z" fill="currentColor" />
            <path d="m25.459 11.353-1.737 5.971-.087.299c-.273.94-1.466 1.226-2.136.512l-5.496-5.854a.796.796 0 0 0-1.162 0l-5.497 5.853c-.67.713-1.863.427-2.136-.512l-1.825-6.269a.794.794 0 0 1 .528-.976l1.22-.373a.795.795 0 0 1 .986.526l.848 2.79c.107.35.55.453.8.188l3.3-3.518a3.227 3.227 0 0 1 4.719.004l3.295 3.512c.249.266.693.162.799-.187l.847-2.788a.795.795 0 0 1 .986-.526l1.22.373c.414.126.649.561.528.976Z" fill="currentColor" />
          </svg>
          <span className="text-[16px] sm:text-[17px] font-bold tracking-[-0.03em] lowercase">
            lempire
          </span>
        </span>
      )

    case 'the-family':
      return (
        <span
          className="text-[12px] sm:text-[13px] font-semibold tracking-[0.18em] uppercase text-white/85 select-none"
          aria-label={name}
        >
          THE FΛMILY
        </span>
      )

    case 'waalaxy':
      return (
        <span
          className="text-[16px] sm:text-[17px] font-bold tracking-[-0.025em] text-white/85 select-none"
          aria-label={name}
        >
          Waalaxy
        </span>
      )

    case 'iconoclass':
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/press/iconoclass.png"
          alt={name}
          loading="lazy"
          className="h-8 sm:h-9 w-auto object-contain mix-blend-screen opacity-90 transition-opacity group-hover:opacity-100"
        />
      )

    case 'le-declic':
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/press/le-declic.png"
          alt={name}
          loading="lazy"
          className="h-8 sm:h-9 w-auto object-contain mix-blend-screen opacity-90 transition-opacity group-hover:opacity-100"
        />
      )

    case 'little-big-things':
      return (
        <span
          className="inline-flex flex-col items-center leading-[0.98] font-extrabold uppercase tracking-[0.04em] text-[10.5px] sm:text-[11px] text-white/85 select-none"
          aria-label={name}
        >
          <span>LITTLE BIG</span>
          <span>THINGS</span>
        </span>
      )

    default:
      return (
        <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
          {name}
        </span>
      )
  }
}

function LogoTile({ outlet, monochrome }: { outlet: Outlet; monochrome: boolean }) {
  const [imgFailed, setImgFailed] = useState(false)
  const hasImage = outlet.ext !== null && !imgFailed

  if (monochrome) {
    return (
      <div className="group flex h-[52px] sm:h-14 items-center justify-center rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 transition-colors hover:border-white/[0.14] hover:bg-white/[0.04]">
        <MonochromeBrandMark slug={outlet.slug} name={outlet.name} />
      </div>
    )
  }

  const content = hasImage ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/press/${outlet.slug}.${outlet.ext}`}
      alt={outlet.name}
      loading="lazy"
      onError={() => setImgFailed(true)}
      className="max-h-8 max-w-full object-contain opacity-90 transition-all duration-200 group-hover:opacity-100"
    />
  ) : (
    <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
      {outlet.name}
    </span>
  )

  return (
    <div className="group flex h-16 w-full items-center justify-center rounded-md bg-white px-3 py-2 shadow-sm ring-1 ring-black/5">
      {content}
    </div>
  )
}

type Props = {
  title?: string
  className?: string
  accent?: 'neutral' | 'academy'
  variant?: 'compact' | 'full' | 'monochrome'
}

export default function FeaturedInSection({
  title,
  className = '',
  accent = 'neutral',
  variant = 'full',
}: Props) {
  const compact = variant === 'compact'
  const monochrome = variant === 'monochrome'
  const { lang } = useLanguage()
  const resolvedTitle = title ?? (lang === 'fr' ? 'Vu dans' : 'Featured in')
  const labelClass = accent === 'academy' ? 'text-academy' : 'text-neutral-400'

  return (
    <section aria-label={resolvedTitle} className={`w-full ${className}`}>
      <p
        className={`text-center font-semibold uppercase tracking-[0.18em] ${
          compact ? 'text-xs text-neutral-300' : `text-[11px] ${labelClass}`
        }`}
      >
        {resolvedTitle}
      </p>
      <div
        className={`mt-4 grid gap-2.5 sm:gap-3 ${
          compact || monochrome
            ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-6'
            : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3'
        }`}
      >
        {OUTLETS.map((outlet) => (
          <LogoTile key={outlet.slug} outlet={outlet} monochrome={monochrome} />
        ))}
      </div>
    </section>
  )
}
