'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, Check, Globe, Loader2 } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAutopilot } from '@/contexts/AutopilotContext'
import { SocialIcons } from '@/components/ui/social-icons'
import { trackAmplitude, withAmplitudeDeviceId } from '@/lib/amplitude'
import { startFreeTrial, TRIAL_URL } from '@/lib/startTrial'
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
      window.location.href = withAmplitudeDeviceId(TRIAL_URL)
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
    const target = `${TRIAL_URL}&url=${encodeURIComponent(parsed.fullUrl)}`
    window.location.href = withAmplitudeDeviceId(target)
  }

  return (
    <section className="relative w-full overflow-hidden border-b border-white/[0.08] bg-[#090909] pt-24 pb-14 sm:pt-28 sm:pb-18 lg:pt-32 lg:pb-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(680px 300px at 50% 64%, rgba(218, 252, 104, 0.055), transparent 72%)',
        }}
      />

      <div className="relative mx-auto flex w-full max-w-4xl flex-col items-center px-4 sm:px-6 text-center">
        {/* Top Eyebrow: Creator faces above the H1 (or Autopilot badge) */}
        {autopilot && heroBadge ? (
          <motion.div
            initial={mounted ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mb-5"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-autopilot/35 bg-autopilot/10 px-3.5 py-1 text-xs font-medium tracking-tight text-autopilot">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-autopilot" />
              {heroBadge}
            </span>
          </motion.div>
        ) : !autopilot ? (
          <motion.a
            href="#home-creators"
            initial={mounted ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="group mb-6 inline-flex max-w-full items-center gap-3 rounded-full border border-white/[0.1] bg-[#121215] py-1.5 pr-4 pl-2 transition-colors hover:border-white/[0.2] hover:bg-[#17171b]"
          >
            <div className="flex shrink-0 -space-x-2">
              {HERO_CREATORS.map((c) => (
                <img
                  key={c.name}
                  src={c.img}
                  alt={c.name}
                  title={c.name}
                  className="h-8 w-8 sm:h-9 sm:w-9 rounded-full border-2 border-[#121215] bg-neutral-800 object-cover"
                  loading="eager"
                  width={36}
                  height={36}
                />
              ))}
            </div>
            <span className="text-xs sm:text-[13px] text-neutral-200 text-left leading-snug">
              {fr ? (
                <>
                  Inspiré des plus grands créateurs ·{' '}
                  <span className="font-medium text-empire group-hover:underline underline-offset-4">
                    Voir qui recommande ↓
                  </span>
                </>
              ) : (
                <>
                  Inspired by top creators ·{' '}
                  <span className="font-medium text-empire group-hover:underline underline-offset-4">
                    See who recommends ↓
                  </span>
                </>
              )}
            </span>
          </motion.a>
        ) : null}

        <AnimatePresence mode="wait" initial={false}>
          <motion.h1
            key={heroTitle}
            initial={mounted ? { opacity: 0, y: 14 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="max-w-3xl text-[30px] min-[390px]:text-[33px] sm:text-5xl lg:text-[3.35rem] font-semibold tracking-[-0.035em] leading-[1.07] text-white text-balance"
            dangerouslySetInnerHTML={{ __html: heroTitle.replace(/<br\/>/g, '<br>') }}
          />
        </AnimatePresence>

        {!autopilot && heroTitleH2 && (
          <motion.h2
            initial={mounted ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="mt-5 max-w-2xl text-base sm:text-lg lg:text-[1.15rem] font-normal leading-relaxed text-neutral-400 text-balance"
            dangerouslySetInnerHTML={{ __html: heroTitleH2.replace(/<br\/>/g, '<br>') }}
          />
        )}

        {heroSubtitle && (
          <motion.p
            initial={mounted ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.14 }}
            className="mt-4 max-w-xl text-[15px] sm:text-base text-neutral-400 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: heroSubtitle }}
          />
        )}

        {/* Single-Action URL Input -> Direct Self-Serve Onboarding (Shopify / Clay / Semrush pattern) */}
        <motion.div
          id="hero-cta-block"
          initial={mounted ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.4 }}
          className="mt-8 flex w-full max-w-[620px] flex-col items-center gap-4"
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
                  <a href={TRIAL_URL} onClick={onTrial} className={CTA_PRIMARY}>
                    {fr ? 'Essai gratuit 7 jours' : '7-day free trial'}
                    <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">→</span>
                  </a>
                }
              />
            ) : (
              <div className="w-full">
                <form
                  onSubmit={handleOnboardingSubmit}
                  className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl border bg-[#131317] p-2 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.85)] transition-all ${
                    inputError
                      ? 'border-red-500/70'
                      : 'border-white/[0.18] hover:border-white/[0.28] focus-within:border-empire focus-within:shadow-[0_0_0_4px_rgba(218,252,104,0.10),0_24px_60px_-16px_rgba(0,0,0,0.85)]'
                  }`}
                >
                  <div className="flex flex-1 items-center gap-3 px-3.5 py-2.5 sm:py-2 min-w-0">
                    <Globe
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        parsed?.valid ? 'text-empire' : 'text-neutral-400'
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
                      className="w-full bg-transparent text-[15px] sm:text-base text-white placeholder:text-neutral-500 focus:outline-none min-w-0"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={launching}
                    className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-empire px-6 py-3.5 sm:py-4 text-sm sm:text-[15px] font-bold text-black shadow-[0_0_24px_rgba(218,252,104,0.22)] transition-all hover:brightness-105 active:scale-[0.99] disabled:opacity-75"
                  >
                    {launching ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{fr ? 'Configuration…' : 'Setting up…'}</span>
                      </>
                    ) : (
                      <>
                        <span>{fr ? 'Commencer gratuitement' : 'Start for free'}</span>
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
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs sm:text-[13px] text-neutral-300">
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
                ) : (
                  <p className="mt-3 text-center text-xs sm:text-[13px] text-neutral-400">
                    {fr ? (
                      <>
                        Essai gratuit 7 jours · Prêt en 2 min ·{' '}
                        <a
                          href={TRIAL_URL}
                          onClick={onTrial}
                          className="text-neutral-300 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60"
                        >
                          Continuer sans lien
                        </a>
                      </>
                    ) : (
                      <>
                        7-day free trial · Ready in 2 min ·{' '}
                        <a
                          href={TRIAL_URL}
                          onClick={onTrial}
                          className="text-neutral-300 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60"
                        >
                          Continue without a link
                        </a>
                      </>
                    )}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 7 channels row cleanly centered underneath */}
          {!autopilot && (
            <div className="mt-1 flex items-center gap-3 text-neutral-500">
              <span className="text-xs text-neutral-500">{fr ? 'Publie sur' : 'Publishes to'}</span>
              <div className="flex items-center gap-3 text-neutral-400 [&_svg]:h-4 [&_svg]:w-4 [&_path]:fill-current [&_circle]:fill-current">
                <SocialIcons.linkedin />
                <SocialIcons.youtube />
                <SocialIcons.instagram />
                <SocialIcons.newsletter />
                <SocialIcons.twitter />
                <SocialIcons.threads />
                <SocialIcons.facebook />
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  )
}
