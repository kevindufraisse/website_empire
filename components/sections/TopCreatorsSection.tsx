'use client'

/**
 * TopCreatorsSection - mur de témoignages des plus gros créateurs.
 *
 * Widget Senja distinct de `TestimonialsSection` (clients Empire) : ici,
 * ce sont les créateurs à forte audience qui utilisent Empire. C'est le
 * même widget que sur `/pricing` et `/join/empire` côté app, pour qu'un
 * prospect qui traverse les deux funnels voie les mêmes noms des deux
 * côtés (cohérence de preuve).
 *
 * Le SDK Senja ne part qu'à l'approche de la section : le charger au
 * premier paint concurrence le hero.
 */

import { useEffect, useRef } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { loadSenjaWhenNear } from '@/lib/loadSenja'
import EmpireSalesCta from '@/components/EmpireSalesCta'

const SENJA_TOP_CREATORS_ID = '68885202-c416-4672-bd27-6b130d60d1a7'

export default function TopCreatorsSection({
  compact = false,
  accent = 'empire',
}: {
  compact?: boolean
  /** Sur /academy : rose partenaire. */
  accent?: 'empire' | 'academy'
}) {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const sectionRef = useRef<HTMLElement | null>(null)
  const accentClass = accent === 'academy' ? 'text-academy' : 'text-empire'

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    return loadSenjaWhenNear(el, SENJA_TOP_CREATORS_ID)
  }, [])

  return (
    <section
      ref={sectionRef}
      className={`relative w-full overflow-hidden border-b border-white/[0.06] bg-[#090909] ${compact ? 'py-10 md:py-14' : 'py-16 md:py-22'}`}
    >
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        <div className={`mx-auto max-w-3xl text-center ${compact ? 'mb-8' : 'mb-10'}`}>
          <p className={`mb-2.5 text-xs font-semibold uppercase tracking-[0.16em] ${accentClass}`}>
            {fr ? 'Ils recommandent Empire' : 'They recommend Empire'}
          </p>
          <h2 className="text-2xl sm:text-3xl md:text-[2.15rem] font-semibold tracking-[-0.03em] text-white">
            {fr
              ? "Ce qu'en disent les plus gros créateurs"
              : 'What top creators say'}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-neutral-400 max-w-2xl mx-auto">
            {fr
              ? "Des créateurs qui utilisent Empire au quotidien, aucun n'a été payé pour en parler."
              : 'Creators who use Empire every day, none of them paid to say so.'}
          </p>
        </div>

        <div
          className="senja-embed"
          data-id={SENJA_TOP_CREATORS_ID}
          data-mode="shadow"
          data-lazyload="true"
          style={{ display: 'block', width: '100%' }}
        />

        {compact && (
          <div className="mt-10">
            <EmpireSalesCta source="home-top-creators" />
          </div>
        )}
      </div>
    </section>
  )
}
