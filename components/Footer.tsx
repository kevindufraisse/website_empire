'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAutopilot } from '@/contexts/AutopilotContext'
import { Mail } from 'lucide-react'
import OnboardingLink from '@/components/OnboardingLink'
import { partnerPayHref } from '@/lib/partner-festival-pricing'
import JoinPartnersLabel from '@/components/JoinPartnersLabel'
import { openCookiePreferences } from '@/lib/marketingConsent'
import { trackAmplitude } from '@/lib/amplitude'
import { CTA_PRIMARY, CTA_SECONDARY, TrialReassurance } from '@/components/ui/cta'

export default function Footer() {
  const { t, lang } = useLanguage()
  const { autopilot } = useAutopilot()
  const pathname = usePathname()
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    setSignedIn(document.cookie.split('; ').some((part) => part === 'empire_app=1'))
  }, [])
  
  const isPartnersPage = pathname === '/partners'
  const isAcademyPage = pathname === '/academy' || pathname?.startsWith('/academy/')
  const isVslPage = pathname === '/vsl'
  const isCandidaturePage = pathname === '/candidature' || pathname === '/decouverte' || pathname === '/join-us' || pathname === '/postuler' || pathname?.startsWith('/hire-our-team')

  if (pathname === '/live' || pathname === '/tarifs' || pathname === '/legende') return null

  if (isCandidaturePage || pathname === '/academy/merci' || pathname === '/thank-you' || pathname === '/webinar' || pathname === '/webinar/merci' || pathname === '/live') return null

  // Page vidéo (pub Meta) : rien que la mention, pas de liens qui détournent du bouton.
  if (pathname === '/partenaire') {
    return (
      <footer className="w-full bg-black px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6">
        <MetaDisclaimer fr={lang === 'fr'} />
      </footer>
    )
  }

  // /demo et /academy : un pied de page court. Les liens légaux et les cookies restent, les
  // autres liens feraient quitter la vidéo. Ils passent à la ligne proprement
  // sur un petit téléphone.
  if (pathname === '/demo' || pathname === '/academy') {
    const legalLink = 'inline-flex min-h-[44px] items-center px-2 hover:text-empire transition-colors'
    return (
      <footer className="w-full border-t border-white/10 bg-black px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-6 text-center text-sm text-neutral-400">
        <nav className="flex flex-col items-center sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-2">
          <a href="/terms" className={legalLink}>{t.footer.termsOfUse}</a>
          <a href="/privacy" className={legalLink}>{t.footer.privacyPolicy}</a>
          <a href="/data-deletion" className={legalLink}>{lang === 'fr' ? 'Suppression des données' : 'Data deletion'}</a>
          {!signedIn && (
            <button type="button" onClick={openCookiePreferences} className={`${legalLink} cursor-pointer appearance-none border-0 bg-transparent py-0 font-inherit text-inherit`}>
              Cookies
            </button>
          )}
        </nav>
        <p className="mt-2 text-xs text-neutral-400">© {new Date().getFullYear()} Empire Internet. {lang === 'fr' ? 'Tous droits réservés.' : 'All rights reserved.'}</p>
      </footer>
    )
  }

  return (
    <footer className="relative w-full border-t border-white/10 bg-black pb-[env(safe-area-inset-bottom)]">
      <div className="container py-8 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {/* Brand */}
          <div className="flex flex-col items-center md:items-start">
            <span className="text-lg font-bold text-white mb-2">Empire Internet</span>
            <p className="text-sm text-neutral-400 mb-3 text-center md:text-left">
              {t.footer.tagline}
            </p>
            <div className="flex items-center gap-2 text-sm text-neutral-400">
              <Mail size={14} />
              <a href="mailto:kevin@empire-internet.com" className="hover:text-empire transition-colors">
                kevin@empire-internet.com
              </a>
            </div>
          </div>

          {/* Site */}
          <div className="flex flex-col items-center md:items-start">
            <p className="text-sm font-bold text-white mb-3">{lang === 'fr' ? 'Site' : 'Site'}</p>
            <div className="flex flex-col gap-2 items-center md:items-start">
              <a href="/" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                Empire Internet
              </a>
              <a href="/formats" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                Formats
              </a>
              <a href="/messages" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                Messages
              </a>
              <a href="/diffusion" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                Diffusion
              </a>
              <a href="/vente" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                {lang === 'fr' ? 'Vente' : 'Sales'}
              </a>
              <a href="/communaute" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                {lang === 'fr' ? 'Communauté' : 'Community'}
              </a>
              <a href="/mcp" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                MCP
              </a>
              <a href="/legende" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                {lang === 'fr' ? 'Travailler en 1-to-1' : 'Work 1-to-1'}
              </a>
              <a
                href="https://app.empire-internet.com/affiliate/join/434a8db1"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-neutral-400 hover:text-empire transition-colors"
              >
                {lang === 'fr' ? 'Devenir affilié' : 'Become an affiliate'}
              </a>
              <a href="/join-us" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                {lang === 'fr' ? 'Réserver une démo' : 'Book a demo'}
              </a>
              <a href="/academy" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                {lang === 'fr' ? 'Programme partenaire' : 'Partner program'}
              </a>
              <a href="/mission" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                {lang === 'fr' ? 'Ma mission' : 'My mission'}
              </a>
              <a href="/comparatif" className="text-sm text-neutral-400 hover:text-empire transition-colors">
                {lang === 'fr' ? 'Comparatifs' : 'Comparisons'}
              </a>
            </div>
          </div>

          {/* CTA */}
          <div className="flex flex-col items-center md:items-end">
            {!isPartnersPage && !isVslPage && !autopilot && isAcademyPage && (
              <OnboardingLink
                href={partnerPayHref()}
                className="inline-flex flex-col items-start rounded-xl bg-academy px-6 py-3.5 text-left font-bold text-black transition hover:brightness-110"
              >
                <span><JoinPartnersLabel fr={lang === 'fr'} /></span>
                <span className="mt-1 text-[10px] font-semibold opacity-70">{lang === 'fr' ? 'Paiement unique · Accès immédiat' : 'One-time payment · Instant access'}</span>
              </OnboardingLink>
            )}
            {/* Démo d'abord, essai ensuite (choix de Kevin, 25 novembre 2026). */}
            {!isPartnersPage && !isVslPage && !autopilot && !isAcademyPage && (
              <div className="flex w-full max-w-[280px] flex-col gap-3">
                <a href="/join-us" onClick={() => trackAmplitude('empire_call_clicked', { source: 'footer' })} className={`${CTA_PRIMARY} !px-4 !text-[15px]`}>
                  {lang === 'fr' ? 'Réserver ma démo' : 'Book my demo'}
                </a>
                <OnboardingLink className={`${CTA_SECONDARY} !px-4 !text-[15px]`}>
                  {lang === 'fr' ? 'Tester 7 jours gratuitement' : 'Start my 7-day free trial'}
                </OnboardingLink>
                <TrialReassurance fr={lang === 'fr'} stacked className="-mt-1 !text-xs" />
              </div>
            )}
          </div>
        </div>

        {/* Bottom */}
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-center gap-3 sm:gap-4 text-sm text-neutral-400">
            <p>© {new Date().getFullYear()} Empire Internet. {lang === 'fr' ? 'Tous droits réservés.' : 'All rights reserved.'}</p>
            <span className="hidden sm:inline text-neutral-400" aria-hidden>
              ·
            </span>
            <nav className="flex items-center gap-4 text-neutral-400">
              <a href="/terms" className="hover:text-empire transition-colors">
                {t.footer.termsOfUse}
              </a>
              <a href="/privacy" className="hover:text-empire transition-colors">
                {t.footer.privacyPolicy}
              </a>
              <a href="/data-deletion" className="hover:text-empire transition-colors">
                {lang === 'fr' ? 'Suppression des données' : 'Data deletion'}
              </a>
              {/* Seule entrée vers le panneau de choix : la mesure est active par défaut. */}
              {!signedIn && (
                <button type="button" onClick={openCookiePreferences} className="cursor-pointer appearance-none border-0 bg-transparent p-0 font-inherit text-inherit hover:text-empire transition-colors">
                  Cookies
                </button>
              )}
            </nav>
          </div>
        </div>

        {isAcademyPage && <MetaDisclaimer fr={lang === 'fr'} />}
      </div>
    </footer>
  )
}

// Mention exigée sur les pages de destination des publicités Meta.
function MetaDisclaimer({ fr }: { fr: boolean }) {
  return (
    <div className="mx-auto mt-6 max-w-3xl space-y-2 text-center text-[11px] leading-relaxed text-neutral-500">
      <p>
        {fr
          ? "Ce site ne fait pas partie du site Web de Facebook ou de Facebook Inc. De plus, ce site n'est en aucun cas approuvé par Facebook. FACEBOOK est une marque commerciale de Meta Platforms, Inc."
          : 'This site is not a part of the Facebook website or Facebook Inc. Additionally, this site is NOT endorsed by Facebook in any way. FACEBOOK is a trademark of Meta Platforms, Inc.'}
      </p>
      <p>
        {fr
          ? 'Tes résultats peuvent varier. Les témoignages et exemples présentés ne garantissent pas que tu obtiendras des résultats identiques ou similaires.'
          : 'Your results may vary. The testimonials and examples shown do not guarantee that you will get the same or similar results.'}
      </p>
    </div>
  )
}
