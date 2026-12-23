'use client'

import { GlobalLumaCalendar } from '@/components/GlobalLumaCalendar'
import ViralPostsOverlay from '@/components/ViralPostsOverlay'
import DemoPopup from '@/components/DemoPopup'
import { OfferQuizGlobal } from '@/components/sections/OfferQuiz'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'

/** false : la fenêtre « Stats de nos clients » (touche L) affichait un taux d'ouverture et des envois calculés au hasard. */
const STATS_CLIENTS: boolean = false

export default function ClientWrappers() {
  const { lang } = useLanguage()
  const pathname = usePathname()
  // Free application flow: no paid-offer or workshop popups over the dossier.
  if (pathname === '/academy' || pathname === '/legende') return null
  return (
    <>
      <GlobalLumaCalendar />
      {STATS_CLIENTS && <ViralPostsOverlay />}
      <DemoPopup />
      <OfferQuizGlobal fr={lang === 'fr'} />
    </>
  )
}


