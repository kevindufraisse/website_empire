'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, Check, Globe, Loader2 } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAutopilot } from '@/contexts/AutopilotContext'
import HeroBeforeAfter from '@/components/sections/HeroBeforeAfter'
import { trackAmplitude, withAmplitudeDeviceId } from '@/lib/amplitude'
import { startFreeTrial, SITE_CTA_URL, TRIAL_ENDED, TRIAL_URL } from '@/lib/startTrial'
import { CTA_PRIMARY, CtaPair } from '@/components/ui/cta'

const HERO_CREATORS = [
  { name: 'Alex Hormozi', img: '/creators/hormozi.jpg' },
  { name: 'Matt Gray', img: '/creators/gray.jpg' },
  { name: 'Ali Abdaal', img: '/creators/abdaal.webp' },
  { name: 'Justin Welsh', img: '/creators/welsh.webp' },
  { name: 'Dan Koe', img: '/creators/koe.webp' },
  { name: 'Chris Williamson', img: '/creators/williamson.webp' },
]

export const ONBOARDING_STARTED_KEY = 'empire_onboarding_started_v1'

function parseUserUrl(raw: string): { valid: boolean; fullUrl: string; cleanDest: string } | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const u = new URL(withProto)
    const host = u.hostname.replace(/^www\./i, '').toLowerCase()
    if (!host.includes('.') || host.endsWith('.') || host.startsWith('.') || /\s/.test(trimmed)) {
      return { valid: false, fullUrl: '', cleanDest: '' }
    }
    const cleanPath = u.pathname.replace(/\/+$/, '')
    const cleanDest = `${host}${cleanPath}`.slice(0, 42)
    return { valid: true, fullUrl: u.toString(), cleanDest }
  } catch {
    return { valid: false, fullUrl: '', cleanDest: '' }
  }
}

export default function HeroSection() {
  const { t, lang } = useLanguage()
  const fr = lang === 'fr'
  const { autopilot } = useAutopilot()
  const [mounted, setMounted] = useState(false)
  const [siteInput, setSiteInput] = useState('')
  const [inputError, setInputError] = useState('')
  const [launching, setLaunching] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const heroBadge = autopilot ? t.autopilot.hero.targetAudience : ''
  const heroTitle = autopilot
    ? t.autopilot.hero.title
    : fr
      ? 'L’avantage injuste pour développer sa marque personnelle.'
      : 'The unfair advantage for growing your personal brand.'
  const heroTitleH2 = autopilot
    ? null
    : fr
      ? 'Créez du contenu qui fait des vues, attire des prospects et les fait acheter, en 1 h par semaine.'
      : 'Create content that gets views, attracts prospects and makes them buy, in one hour a week.'
  const heroSubtitle = autopilot ? t.autopilot.hero.subtitle : null
  const heroCta = autopilot ? t.autopilot.hero.cta1 : t.hero.cta1

  const [warm, setWarm] = useState(false)
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search)
      setWarm(Boolean(p.get('ref') || p.get('wa_ref')))
    } catch {
      setWarm(false)
    }
  }, [])

  const parsed = parseUserUrl(siteInput)

  const markOnboardingStarted = () => {
    try {
      sessionStorage.setItem(ONBOARDING_STARTED_KEY, '1')
    } catch {
      /* navigation privée */
    }
  }

  const onTrial = async (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    markOnboardingStarted()
    trackAmplitude('home_hero_trial_clicked')
    await startFreeTrial()
  }

  const handleOnboardingSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (launching) return

    // Empty submit -> start guided onboarding directly without friction
    if (!siteInput.trim()) {
      setInputError('')
      setLaunching(true)
      markOnboardingStarted()
      trackAmplitude('home_hero_trial_clicked', { source: 'home-hero-empty-submit' })
      window.location.href = withAmplitudeDeviceId(SITE_CTA_URL)
      return
    }

    if (!parsed || !parsed.valid) {
      setInputError(
        fr
          ? 'Entrez une adresse valide (ex : votre-site.fr) ou laissez vide pour continuer.'
          : 'Enter a valid web address (e.g. your-site.com) or leave blank to continue.'
      )
      return
    }

    setInputError('')
    setLaunching(true)
    markOnboardingStarted()
    trackAmplitude('home_hero_site_submitted', { site: parsed.cleanDest })
    const target = TRIAL_ENDED ? SITE_CTA_URL : `${TRIAL_URL}&url=${encodeURIComponent(parsed.fullUrl)}`
    window.location.href = withAmplitudeDeviceId(target)
  }

  return (
    <>
    <section
      className={`relative w-full overflow-hidden bg-[#09090b] pt-[68px] sm:pt-24 lg:pt-[84px] ${
        autopilot
          ? 'border-b border-white/[0.08] pb-8 sm:pb-12 lg:pb-12'
          : 'pb-6 sm:pb-8 lg:pb-8'
      }`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(640px 260px at 50% 38%, rgba(218, 252, 104, 0.04), transparent 72%)',
        }}
      />

      <div className="relative mx-auto flex w-full max-w-5xl flex-col items-center px-4 sm:px-6 text-center">
        {/* Top Eyebrow: Creator faces above the H1 (or Autopilot badge) */}
        {autopilot && heroBadge ? (
          <motion.div
            initial={mounted ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mb-4"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-autopilot/35 bg-autopilot/10 px-3.5 py-1 text-xs font-medium tracking-tight text-autopilot">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-autopilot" />
              {heroBadge}
            </span>
          </motion.div>
        ) : !autopilot ? (
          <motion.div
            initial={mounted ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mb-4 inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/[0.11] bg-[#121216] py-1 pr-3.5 pl-1.5"
          >
            <div className="flex shrink-0 -space-x-2">
              {HERO_CREATORS.map((c) => (
                <img
                  key={c.name}
                  src={c.img}
                  alt={c.name}
                  title={c.name}
                  className="h-6 w-6 sm:h-7 sm:w-7 rounded-full border-2 border-[#121216] bg-neutral-800 object-cover"
                  loading="eager"
                  width={28}
                  height={28}
                />
              ))}
            </div>
            <span className="text-xs sm:text-[13px] text-neutral-300 text-left leading-snug">
              {fr ? 'Inspiré des plus grands créateurs' : 'Inspired by top creators'}
            </span>
          </motion.div>
        ) : null}

        <AnimatePresence mode="wait" initial={false}>
          <motion.h1
            key={heroTitle}
            initial={mounted ? { opacity: 0, y: 14 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="max-w-3xl text-[28px] min-[390px]:text-[30px] sm:text-5xl lg:text-[3.25rem] font-semibold tracking-[-0.035em] leading-[1.08] text-white text-balance"
            dangerouslySetInnerHTML={{ __html: heroTitle.replace(/<br\/>/g, '<br>') }}
          />
        </AnimatePresence>

        {!autopilot && heroTitleH2 && (
          <motion.h2
            initial={mounted ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="mt-3 sm:mt-4 max-w-xl text-[14px] min-[390px]:text-[15px] sm:text-lg font-normal leading-snug sm:leading-relaxed text-zinc-400 text-balance"
            dangerouslySetInnerHTML={{ __html: heroTitleH2.replace(/<br\/>/g, '<br>') }}
          />
        )}

        {heroSubtitle && (
          <motion.p
            initial={mounted ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.14 }}
            className="mt-3 sm:mt-4 max-w-xl text-[15px] sm:text-base text-zinc-400 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: heroSubtitle }}
          />
        )}

        {/* Single-Action URL Input -> Direct Self-Serve Onboarding */}
        <motion.div
          id="hero-cta-block"
          initial={mounted ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.4 }}
          className="mt-4 sm:mt-5 flex w-full max-w-[580px] flex-col items-center"
        >
          <div className="w-full">
            {autopilot ? (
              <a
                href="/legende"
                className="group inline-flex w-full sm:w-auto px-8 py-4 font-bold rounded-xl transition-all text-center flex-col items-center gap-1 bg-autopilot text-black hover:brightness-110"
              >
                <span className="flex items-center gap-2">
                  {heroCta}
                  <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                </span>
                <span className="text-[11px] font-semibold opacity-75">{t.autopilot.hero.ctaReassurance}</span>
              </a>
            ) : warm ? (
              <CtaPair
                fr={fr}
                primary={
                  <a href={SITE_CTA_URL} onClick={onTrial} className={CTA_PRIMARY}>
                    {fr ? 'Analyser mon compte' : 'Analyze my account'}
                    <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">→</span>
                  </a>
                }
              />
            ) : (
              <div className="relative w-full">
                {/* Desktop only: the handwritten arrow needs the left margin */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute right-[calc(100%+14px)] top-1/2 hidden -translate-y-[54%] select-none items-center gap-1.5 whitespace-nowrap min-[1060px]:flex"
                >
                  <span
                    className="-rotate-[5deg] -translate-y-1 text-[20px] font-semibold leading-none text-zinc-300"
                    style={{ fontFamily: 'var(--font-caveat), cursive' }}
                  >
                    {fr ? 'Entrez votre site ici' : 'Enter your site here'}
                  </span>
                  <svg
                    viewBox="0 0 54 36"
                    fill="none"
                    className="h-[30px] w-[46px] shrink-0 overflow-visible text-zinc-300"
                  >
                    <path
                      d="M3 10 C 18 2, 33 6, 48 19"
                      stroke="currentColor"
                      strokeWidth="1.85"
                      strokeLinecap="round"
                    />
                    <path
                      d="M40 22 L 49.5 20 L 45.5 11.5"
                      stroke="currentColor"
                      strokeWidth="1.85"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <form
                  onSubmit={handleOnboardingSubmit}
                  className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-[14px] border bg-[#121216] p-1.5 shadow-[0_20px_48px_-16px_rgba(0,0,0,0.85)] transition-colors ${
                    inputError
                      ? 'border-red-500/70'
                      : 'border-white/[0.18] hover:border-white/[0.28] focus-within:border-empire focus-within:shadow-[0_0_0_4px_rgba(218,252,104,0.10),0_20px_48px_-16px_rgba(0,0,0,0.85)]'
                  }`}
                >
                  <div className="flex flex-1 items-center gap-2.5 px-3 py-2 min-w-0">
                    <Globe
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        parsed?.valid ? 'text-empire' : 'text-zinc-400'
                      }`}
                      aria-hidden
                    />
                    <input
                      type="text"
                      inputMode="url"
                      autoComplete="url"
                      value={siteInput}
                      onChange={(e) => {
                        setSiteInput(e.target.value)
                        if (inputError) setInputError('')
                      }}
                      placeholder={
                        fr
                          ? 'votre-site.fr ou lien de votre offre'
                          : 'your-site.com or offer link'
                      }
                      aria-label={fr ? 'Lien de votre site ou offre' : 'Your website or offer link'}
                      className="w-full bg-transparent text-base sm:text-[15px] text-white placeholder:text-zinc-500 focus:outline-none min-w-0"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={launching}
                    className="group inline-flex h-12 sm:h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-empire px-5 text-[15px] sm:text-sm font-semibold text-[#09090b] transition-all hover:brightness-105 active:scale-[0.99] disabled:opacity-75"
                  >
                    {launching ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{fr ? 'Configuration…' : 'Setting up…'}</span>
                      </>
                    ) : (
                      <>
                        <span>{fr ? 'Analyser mon compte' : 'Analyze my account'}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>
                </form>

                {inputError ? (
                  <p role="alert" className="mt-2.5 text-xs text-red-400">
                    {inputError}
                  </p>
                ) : parsed?.valid ? (
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs sm:text-[13px] text-zinc-300">
                    <Check className="h-3.5 w-3.5 shrink-0 text-empire" />
                    {fr ? (
                      <>
                        Lance la configuration de votre espace avec{' '}
                        <span className="font-medium text-white">{parsed.cleanDest}</span>
                      </>
                    ) : (
                      <>
                        Starts your workspace setup with{' '}
                        <span className="font-medium text-white">{parsed.cleanDest}</span>
                      </>
                    )}
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </motion.div>

      </div>
    </section>
    {!autopilot && <HeroBeforeAfter fr={fr} />}
    </>
  )
}
