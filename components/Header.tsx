'use client'
import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'
import { Menu, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { partnerPayHref } from '@/lib/partner-festival-pricing'
import JoinPartnersLabel from '@/components/JoinPartnersLabel'
import { trackAmplitude } from '@/lib/amplitude'
import { startFreeTrial, TRIAL_URL } from '@/lib/startTrial'
import SeasonalPromoPill from '@/components/SeasonalPromoPill'

// Programme d'affiliation : un second compte Instagram qui publie les reels
// d'Empire, 15 % du premier paiement de chaque client venu du lien en bio.
const AFFILIATE_URL = 'https://app.empire-internet.com/affiliate/join/434a8db1'

type NavLink = { key: string; href: string; label: string; external?: boolean }

const FEATURE_LINKS: NavLink[] = [
  { key: 'formats', href: '/formats', label: 'Formats' },
  { key: 'messages', href: '/messages', label: 'Messages' },
  { key: 'diffusion', href: '/diffusion', label: 'Diffusion' },
  { key: 'vente', href: '/vente', label: 'Vente' },
  { key: 'communaute', href: '/communaute', label: 'Communauté' },
  { key: 'mcp', href: '/mcp', label: 'MCP' },
]

const SECONDARY_LINKS_FR: NavLink[] = [
  { key: 'one-to-one', href: '/legende', label: 'Travailler en 1-to-1' },
  { key: 'affiliate', href: AFFILIATE_URL, label: 'Devenir affilié', external: true },
]

const SECONDARY_LINKS_EN: NavLink[] = [
  { key: 'one-to-one', href: '/legende', label: 'Work 1-to-1' },
  { key: 'affiliate', href: AFFILIATE_URL, label: 'Become an affiliate', external: true },
]

function isFeatureActive(pathname: string | null, href: string) {
  if (!pathname) return false
  if (pathname === href) return true
  return pathname.startsWith(`${href}/`)
}

export default function Header() {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const pathname = usePathname()

  const isCandidaturePage =
    pathname === '/candidature' ||
    pathname === '/decouverte' ||
    pathname === '/join-us' ||
    pathname === '/legende' ||
    pathname === '/postuler' ||
    pathname?.startsWith('/hire-our-team')
  const isPartnersPage = pathname === '/partners'
  const isAcademyPage = pathname === '/academy' || pathname?.startsWith('/academy/')

  if (isCandidaturePage) return null
  if (pathname === '/live' || pathname === '/tarifs') return null

  if (pathname === '/academy/merci' || pathname === '/thank-you' || pathname === '/webinar' || pathname === '/webinar/merci' || pathname === '/final-offer' || pathname === '/vsl' || pathname === '/partenaire') {
    return (
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/20 bg-black/95 backdrop-blur-md">
        <nav className="max-w-7xl mx-auto px-4 py-3.5">
          <a href="/" className="group flex w-fit shrink-0 items-center gap-2" aria-label="Empire">
            <span className="text-lg font-bold tracking-tight text-white md:text-xl">Empire</span>
          </a>
        </nav>
      </header>
    )
  }

  // Header Features style Gump : les 6 briques au centre.
  // Academy / partenaires gardent leur nav secondaire (pas le catalogue produit).
  const links: NavLink[] = isAcademyPage || isPartnersPage
    ? (fr ? SECONDARY_LINKS_FR : SECONDARY_LINKS_EN)
    : FEATURE_LINKS

  const mobileExtraLinks: NavLink[] = isAcademyPage || isPartnersPage
    ? []
    : (fr ? SECONDARY_LINKS_FR : SECONDARY_LINKS_EN)

  const onLink = (link: NavLink) => {
    trackAmplitude('header_menu_clicked', { menu: link.key, item: link.label, path: pathname })
    setIsMenuOpen(false)
  }

  const navWidth = 'max-w-7xl px-4 sm:px-6'

  const loginHref = `https://app.empire-internet.com/login${fr ? '?lang=fr' : ''}`
  const onLogin = () => {
    trackAmplitude('header_login_clicked', { path: pathname })
    setIsMenuOpen(false)
  }

  const cta = isPartnersPage ? (
    <button
      type="button"
      className="systeme-show-popup-5606340 cursor-pointer rounded-lg bg-empire px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110"
    >
      {fr ? 'Obtenir mon lien' : 'Get my sharable link'}
    </button>
  ) : pathname === '/academy' ? (
    <a href="#candidature" onClick={() => setIsMenuOpen(false)} className="rounded-lg bg-empire px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110">
      {fr ? 'Candidater' : 'Apply'}
    </a>
  ) : pathname === '/academy/ancienne' ? (
    <a
      href="#porte"
      onClick={() => setIsMenuOpen(false)}
      className="rounded-lg bg-academy px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110"
    >
      {fr ? 'Rejoindre Empire Partners' : 'Join Empire Partners'}
    </a>
  ) : isAcademyPage ? (
    <a
      href={partnerPayHref()}
      onClick={() => setIsMenuOpen(false)}
      className="rounded-lg bg-academy px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110"
    >
      <JoinPartnersLabel fr={fr} />
    </a>
  ) : (
    <a
      href={TRIAL_URL}
      onClick={(e) => {
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
          e.preventDefault()
          try { sessionStorage.setItem('empire_onboarding_started_v1', '1') } catch {}
          trackAmplitude('empire_trial_clicked', { source: 'header', path: pathname })
          setIsMenuOpen(false)
          void startFreeTrial()
        }
      }}
      className="inline-flex whitespace-nowrap items-center justify-center cursor-pointer rounded-lg bg-empire px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110"
    >
      {fr ? 'Commencer gratuitement' : 'Start for free'}
    </a>
  )

  const linkClass = (href: string) =>
    `whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-medium transition xl:px-3 xl:text-sm ${
      isFeatureActive(pathname, href)
        ? 'text-white'
        : 'text-neutral-400 hover:text-white'
    }`

  return (
    <header className="fixed left-0 right-0 top-0 z-50 border-b border-white/10 bg-black/90 backdrop-blur-md">
      <nav className={`mx-auto py-3 ${navWidth}`} aria-label={fr ? 'Navigation principale' : 'Main navigation'}>
        <div className="relative flex min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <a href="/" className="group flex shrink-0 items-center gap-2" aria-label="Empire">
              <span className="text-lg font-bold tracking-tight text-white md:text-xl">Empire</span>
            </a>
            {!isAcademyPage && !isPartnersPage && <SeasonalPromoPill />}
          </div>

          {/* Nav Features centrée style Gump */}
          <div className="pointer-events-none absolute inset-x-0 hidden items-center justify-center lg:flex">
            <div className="pointer-events-auto flex items-center gap-0.5 xl:gap-1">
              {links.map((l) => (
                <a
                  key={l.key}
                  href={l.href}
                  aria-current={isFeatureActive(pathname, l.href) ? 'page' : undefined}
                  {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  onClick={() => onLink(l)}
                  className={linkClass(l.href)}
                >
                  {l.label}
                </a>
              ))}
            </div>
          </div>

          <div className="flex min-w-0 items-center justify-end gap-2">
            <a
              href={loginHref}
              onClick={onLogin}
              className="hidden whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-neutral-300 transition hover:bg-white/[0.04] hover:text-white sm:block"
            >
              {fr ? 'Se connecter' : 'Log in'}
            </a>
            <div className="hidden sm:block">{cta}</div>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 text-white transition-colors hover:text-empire lg:hidden"
              aria-label="Menu"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-white/10 bg-black/98 lg:hidden"
          >
            <div className="max-h-[calc(100svh-64px)] space-y-1 overflow-y-auto px-4 py-5">
              {links.map((l) => (
                <a
                  key={l.key}
                  href={l.href}
                  {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  onClick={() => onLink(l)}
                  className={`block rounded-lg px-3 py-3 text-base font-semibold ${
                    isFeatureActive(pathname, l.href) ? 'bg-white/[0.06] text-white' : 'text-white'
                  }`}
                >
                  {l.label}
                </a>
              ))}
              {mobileExtraLinks.length > 0 && (
                <div className="mt-3 border-t border-white/10 pt-3 space-y-1">
                  {mobileExtraLinks.map((l) => (
                    <a
                      key={l.key}
                      href={l.href}
                      {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      onClick={() => onLink(l)}
                      className="block rounded-lg px-3 py-3 text-base font-medium text-neutral-300"
                    >
                      {l.label}
                    </a>
                  ))}
                </div>
              )}
              <a
                href={loginHref}
                onClick={onLogin}
                className="mt-3 block rounded-lg border border-white/15 px-3 py-3 text-center text-base font-semibold text-white"
              >
                {fr ? 'Se connecter' : 'Log in'}
              </a>
              <div className="pt-4 [&>*]:block [&>*]:w-full [&>*]:py-3.5 [&>*]:text-center [&>*]:text-base">{cta}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
