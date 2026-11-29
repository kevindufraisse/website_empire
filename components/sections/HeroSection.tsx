'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, Globe } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAutopilot } from '@/contexts/AutopilotContext'
import { SocialIcons } from '@/components/ui/social-icons'
import { trackAmplitude, withAmplitudeDeviceId } from '@/lib/amplitude'
import { startFreeTrial, TRIAL_URL } from '@/lib/startTrial'
import { CTA_PRIMARY, CTA_SECONDARY, CtaPair } from '@/components/ui/cta'

const HERO_CREATORS = [
  { name: 'Alex Hormozi', img: '/creators/hormozi.jpg' },
  { name: 'Matt Gray', img: '/creators/gray.jpg' },
  { name: 'Ali Abdaal', img: '/creators/abdaal.webp' },
  { name: 'Justin Welsh', img: '/creators/welsh.webp' },
  { name: 'Dan Koe', img: '/creators/koe.webp' },
  { name: 'Chris Williamson', img: '/creators/williamson.webp' },
]

function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split(/[/?#]/)[0]
    .replace(/[^a-z0-9.-]/g, '')
}

function slugFromDomain(domain: string): string {
  if (!domain) return 'votre-offre'
  const base = domain.split('.')[0] || 'offre'
  return base.slice(0, 16)
}

export default function HeroSection() {
  const { t, lang } = useLanguage()
  const fr = lang === 'fr'
  const { autopilot } = useAutopilot()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [siteInput, setSiteInput] = useState('')
  const [tunnelStep, setTunnelStep] = useState<1 | 2>(1)
  const [inputError, setInputError] = useState(false)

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

  const liveDomain = normalizeDomain(siteInput)
  const displayDomain = liveDomain || (fr ? 'votre-site.fr' : 'your-site.com')
  const displaySlug = liveDomain ? slugFromDomain(liveDomain) : (fr ? 'votre-offre' : 'your-offer')

  const onTrial = async (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    trackAmplitude('home_hero_trial_clicked')
    await startFreeTrial()
  }

  const handleSiteSubmit = (event: FormEvent) => {
    event.preventDefault()
    const cleaned = normalizeDomain(siteInput)
    if (!cleaned || cleaned.length < 3) {
      setInputError(true)
      return
    }
    setInputError(false)
    trackAmplitude('home_hero_site_submitted', { site: cleaned })
    setTunnelStep(2)
  }

  const handleContinueDemo = () => {
    const cleaned = normalizeDomain(siteInput) || displayDomain
    trackAmplitude('empire_call_clicked', { source: 'home-hero-tunnel', site: cleaned })
    router.push(`/join-us?site=${encodeURIComponent(cleaned)}`)
  }

  const handleContinueTrialWithSite = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const cleaned = normalizeDomain(siteInput)
    trackAmplitude('home_hero_trial_clicked', { source: 'home-hero-tunnel', site: cleaned })
    const target = cleaned
      ? `${TRIAL_URL}&url=${encodeURIComponent(`https://${cleaned}`)}`
      : TRIAL_URL
    window.location.href = withAmplitudeDeviceId(target)
  }

  return (
    <section className="relative w-full overflow-hidden border-b border-white/[0.08] bg-[#090909] pt-24 pb-14 sm:pt-28 sm:pb-18 lg:pt-32 lg:pb-20">
      {/* Subtle neutral radial focus behind the input — zero moving background distractions */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(640px 280px at 50% 62%, rgba(218, 252, 104, 0.045), transparent 72%)',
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

        {/* Interactive Step 1 -> Step 2 Website Tunnel */}
        <motion.div
          id="hero-cta-block"
          initial={mounted ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.4 }}
          className="mt-8 flex w-full max-w-xl flex-col items-center gap-5"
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
              <AnimatePresence mode="wait" initial={false}>
                {tunnelStep === 1 ? (
                  <motion.div
                    key="tunnel-step-1"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="w-full"
                  >
                    <form
                      onSubmit={handleSiteSubmit}
                      className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl border bg-[#111114] p-2 transition-colors ${
                        inputError
                          ? 'border-red-500/70'
                          : 'border-white/[0.14] focus-within:border-empire/65'
                      }`}
                    >
                      <div className="flex flex-1 items-center gap-2.5 px-3.5 py-2 sm:py-1.5 min-w-0">
                        <Globe className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden />
                        <input
                          type="text"
                          value={siteInput}
                          onChange={(e) => {
                            setSiteInput(e.target.value)
                            if (inputError) setInputError(false)
                          }}
                          placeholder={
                            fr
                              ? 'Entrez votre site internet (ex : votre-site.fr)'
                              : 'Enter your website (e.g. your-site.com)'
                          }
                          aria-label={fr ? 'Votre site internet' : 'Your website'}
                          className="w-full bg-transparent text-sm sm:text-[15px] text-white placeholder:text-neutral-500 focus:outline-none min-w-0"
                        />
                      </div>
                      <button
                        type="submit"
                        className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-empire px-6 py-3.5 text-sm font-semibold text-black transition-all hover:brightness-105 active:scale-[0.99]"
                      >
                        <span>{fr ? 'Continuer' : 'Continue'}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </form>

                    <div className="my-3.5 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-500">
                      <span className="h-px flex-1 bg-white/[0.08]" aria-hidden />
                      <span>{fr ? 'ou directement' : 'or directly'}</span>
                      <span className="h-px flex-1 bg-white/[0.08]" aria-hidden />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <a
                        href="/join-us"
                        onClick={() => trackAmplitude('empire_call_clicked', { source: 'home-hero-direct' })}
                        className="group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-white/45 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:border-white hover:bg-white/[0.11]"
                      >
                        <span>{fr ? 'Réserver ma démo' : 'Book my demo'}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </a>
                      <a
                        href={TRIAL_URL}
                        onClick={onTrial}
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-[#111114] px-4 py-2.5 text-sm font-semibold text-neutral-200 transition-all hover:border-white/45 hover:bg-[#17171b] hover:text-white"
                      >
                        {fr ? 'Essai gratuit 7 jours' : '7-day free trial'}
                      </a>
                    </div>

                    <p className="mt-2.5 text-center text-xs text-neutral-400">
                      {fr
                        ? '30 min en visio · On installe Empire ensemble · Gratuit'
                        : '30 min video call · We set up Empire together · Free'}
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="tunnel-step-2"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    className="w-full rounded-2xl border border-empire/35 bg-[#111114] p-5 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 rounded-full border border-empire/30 bg-empire/10 px-2.5 py-0.5 text-[11px] font-medium text-empire">
                        <Check className="h-3 w-3" />
                        {displayDomain}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTunnelStep(1)}
                        className="text-xs text-neutral-400 hover:text-white transition-colors"
                      >
                        {fr ? 'Modifier' : 'Edit'}
                      </button>
                    </div>

                    <p className="mt-3 text-base sm:text-[17px] font-semibold tracking-tight text-white">
                      {fr
                        ? `On va traquer chaque clic et prospect vers ${displayDomain}`
                        : `We’ll track every click and lead to ${displayDomain}`}
                    </p>

                    <div className="mt-3 space-y-2 rounded-xl border border-white/[0.07] bg-[#0b0b0e] p-3 text-xs">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-neutral-400">
                          {fr ? 'Lien court sous vos posts & DM auto' : 'Short link in posts & auto-DMs'}
                        </span>
                        <span className="font-mono font-semibold text-empire shrink-0">
                          graab.me/{displaySlug}
                        </span>
                      </div>
                      <div className="h-px bg-white/[0.06]" />
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-neutral-400">
                          {fr ? 'Attribution des RDV & ventes' : 'Calls & sales attribution'}
                        </span>
                        <span className="font-medium text-neutral-200 shrink-0">
                          {fr ? 'Relié à chaque post' : 'Tied to every post'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        onClick={handleContinueDemo}
                        className={`${CTA_PRIMARY} flex-1 text-sm py-3.5 px-5`}
                      >
                        <span>{fr ? 'Activer en démo avec nous (30 min)' : 'Activate live on a 30-min demo'}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </button>
                      <a
                        href={`${TRIAL_URL}&url=${encodeURIComponent(`https://${displayDomain}`)}`}
                        onClick={handleContinueTrialWithSite}
                        className={`${CTA_SECONDARY} text-xs sm:text-sm py-3.5 px-4`}
                      >
                        {fr ? 'Essai 7j en autonomie' : 'Self-serve 7d trial'}
                      </a>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>

          {/* 7 channels row cleanly centered underneath */}
          {!autopilot && (
            <div className="flex items-center gap-3 text-neutral-500">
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
