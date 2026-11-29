'use client'

import { useEffect, useState } from 'react'
import YtLeadForm from '@/components/YtLeadForm'
import { useAutopilot } from '@/contexts/AutopilotContext'
import { useLanguage } from '@/contexts/LanguageContext'

const platforms = [
  { name: 'Instagram', svg: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z' },
  { name: 'LinkedIn', svg: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' },
  { name: 'TikTok', svg: 'M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.31 6.31 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.01-.06z' },
  { name: 'YouTube', svg: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z' },
  { name: 'X', svg: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' },
  { name: 'Threads', svg: 'M141.537 88.988c-.893-.452-1.804-.875-2.732-1.27-1.56-27.306-16.398-42.94-41.457-43.1h-.165c-14.985 0-27.449 6.396-35.12 18.036l13.779 9.452c5.73-8.695 14.724-10.548 21.348-10.548h.077c8.25.053 14.474 2.452 18.503 7.129 2.933 3.405 4.893 8.11 5.865 14.05-7.314-1.243-15.224-1.625-23.68-1.14-23.82 1.372-39.134 15.264-38.105 34.568.519 9.792 5.397 18.216 13.733 23.719 7.047 4.652 16.123 6.927 25.557 6.412 12.457-.683 22.23-5.437 29.048-14.127 5.178-6.601 8.452-15.153 9.899-25.93 5.937 3.583 10.337 8.298 12.767 13.966 4.132 9.635 4.373 25.468-8.547 38.375-11.318 11.309-24.924 16.2-45.587 16.352-22.81-.17-40.06-7.484-51.275-21.742C20.168 139.965 14.74 120.681 14.537 96c.203-24.681 5.631-43.965 16.136-57.314C41.929 24.425 59.179 17.11 81.988 16.94c22.975.17 40.526 7.521 52.171 21.847 5.71 7.025 10.016 15.861 12.853 26.162l17.147-4.308c-3.44-12.7-8.853-23.626-16.22-32.687C133.036 9.641 111.202.196 82.07 0H81.942C52.867.19 31.277 9.642 16.773 28.08 3.867 44.487-2.79 67.316-3.007 95.932L-3 96l-0.007.068c.217 28.616 6.874 51.445 19.78 67.852C31.277 182.358 52.867 191.81 81.942 192h1.112c26.96-.173 44.555-6.708 59.05-21.19C161.08 151.866 160.51 128.12 154.26 113.54c-4.484-10.454-13.033-18.945-24.724-24.553zM98.44 129.507c-10.44.588-21.286-4.098-21.821-14.135-.464-7.441 5.229-15.745 22.394-16.735 1.966-.113 3.895-.168 5.79-.168 6.235 0 12.068.606 17.371 1.766-1.978 24.702-13.58 28.713-23.734 29.272z', viewBox: '0 0 192 192' },
]

const KEVIN_IMG = '/founders/kevin.jpg'

const AVATARS = [
  '/case-studies/marguerite-demoures.png',
  '/case-studies/olivier-sarezinski.jpg',
  '/case-studies/sophie-guibaud.jpg',
  '/case-studies/evelyne-guitard.jpg',
  '/case-studies/caroline-blivet.jpg',
]

type Accent = { text: string; bg: string; bgSoft10: string }

/**
 * Les deux étapes, comme les pages de réservation des SaaS (iClose, Calendly) :
 * on voit avant de remplir que le calendrier vient juste après.
 */
function BookingSteps({ fr, accent }: { fr: boolean; accent: Accent }) {
  const steps = [
    { n: 1, label: fr ? 'Tes infos' : 'Your details', hint: fr ? '30 secondes' : '30 seconds', active: true },
    { n: 2, label: fr ? 'Ton créneau' : 'Your slot', hint: fr ? 'dans le calendrier' : 'in the calendar', active: false },
  ]
  return (
    <ol className="mb-5 flex items-center gap-2" aria-label={fr ? 'Étapes' : 'Steps'}>
      {steps.map((s, i) => (
        <li key={s.n} className="flex flex-1 items-center gap-2 min-w-0">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.active ? `${accent.bg} text-black` : 'border border-white/25 text-neutral-400'}`}
            aria-current={s.active ? 'step' : undefined}
          >
            {s.n}
          </span>
          <span className="min-w-0 leading-tight">
            <span className={`block text-[13px] font-semibold ${s.active ? 'text-white' : 'text-neutral-400'}`}>{s.label}</span>
            <span className="block text-[11px] text-neutral-500 truncate">{s.hint}</span>
          </span>
          {i < steps.length - 1 && <span aria-hidden className="ml-auto h-px flex-1 min-w-4 bg-white/15" />}
        </li>
      ))}
    </ol>
  )
}

/**
 * Aperçu flouté du calendrier (étape 2). Aucun créneau réel n'est affiché :
 * les vrais créneaux viennent de Cal.com une fois les infos envoyées.
 */
function CalendarPreview({ fr, accent }: { fr: boolean; accent: Accent }) {
  const [days, setDays] = useState<{ dow: string; day: number }[]>([])
  useEffect(() => {
    const out: { dow: string; day: number }[] = []
    const d = new Date()
    while (out.length < 5) {
      d.setDate(d.getDate() + 1)
      if (d.getDay() === 0 || d.getDay() === 6) continue
      out.push({ dow: d.toLocaleDateString(fr ? 'fr-FR' : 'en-US', { weekday: 'short' }).replace('.', ''), day: d.getDate() })
    }
    setDays(out)
  }, [fr])
  if (days.length === 0) return null
  return (
    <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4" aria-hidden>
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-neutral-500">
        {fr ? 'Étape 2 · Ton créneau' : 'Step 2 · Your slot'}
      </p>
      <div className="grid grid-cols-5 gap-2 select-none blur-[2px]">
        {days.map((d) => (
          <div key={`${d.dow}-${d.day}`} className="flex flex-col items-center gap-1.5">
            <span className="text-[10px] uppercase text-neutral-500">{d.dow}</span>
            <span className="text-sm font-bold text-neutral-300">{d.day}</span>
            {[0, 1, 2].map((k) => (
              <span key={k} className={`h-6 w-full rounded-md border border-white/10 ${k === 1 ? accent.bgSoft10 : 'bg-white/[0.04]'}`} />
            ))}
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 top-9 flex items-center justify-center">
        <span className="rounded-full border border-white/15 bg-black/80 px-3 py-1.5 text-xs font-semibold text-white">
          {fr ? 'S’ouvre après tes infos' : 'Opens after your details'}
        </span>
      </div>
    </div>
  )
}

export default function JoinUsClient() {
  const { autopilot } = useAutopilot()
  const { lang } = useLanguage()
  const fr = lang === 'fr'

  const accent = {
    text: autopilot ? 'text-autopilot' : 'text-empire',
    bg: autopilot ? 'bg-autopilot' : 'bg-empire',
    bgSoft10: autopilot ? 'bg-autopilot/10' : 'bg-empire/10',
    hoverText: autopilot ? 'hover:text-autopilot' : 'hover:text-empire',
    hoverTextSoft: autopilot ? 'hover:text-autopilot/90' : 'hover:text-empire/90',
    hoverBorderSoft: autopilot ? 'hover:border-autopilot/30' : 'hover:border-empire/30',
    glowRadial: autopilot
      ? 'bg-[radial-gradient(ellipse_100%_50%_at_50%_-10%,rgba(212,165,116,0.10),transparent)]'
      : 'bg-[radial-gradient(ellipse_100%_50%_at_50%_-10%,rgb(var(--empire-rgb)_/_0.08),transparent)]',
    heroSpan: autopilot ? 'text-autopilot' : 'text-empire',
    formBorder: autopilot ? 'border-autopilot/30' : 'border-empire/30',
    formShadow: autopilot
      ? 'shadow-[0_0_60px_-20px_rgba(212,165,116,0.35)]'
      : 'shadow-[0_0_60px_-20px_rgb(var(--empire-rgb)_/_0.30)]',
    formBar: autopilot ? 'bg-autopilot' : 'bg-empire',
  }

  const headline = autopilot
    ? (fr ? 'Kevin Dufraisse ou un expert en viralité' : 'Kevin Dufraisse or a virality expert')
    : (fr ? 'On installe Empire avec toi :' : 'We set up Empire with you:')
  const headlineAccent = autopilot
    ? (fr ? 'crée ta marque de A à Z.' : 'builds your brand from A to Z.')
    : (fr ? '30 minutes, en visio.' : '30 minutes, on video.')
  const subtitle = autopilot
    ? (fr ? 'Tu ne t\'occupes de rien. On trouve tes sujets, on écrit dans ta voix, on produit et on publie. 10 places disponibles.' : 'You don\'t lift a finger. We find your topics, write in your voice, produce and publish. 10 spots available.')
    : (fr ? 'On regarde ton activité, on règle ton compte et tes réseaux, et tu repars en sachant quoi filmer cette semaine.' : 'We look at your business, set up your account and networks, and you leave knowing what to film this week.')

  return (
    <main className="min-h-screen bg-black text-white overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className={`absolute inset-0 ${accent.glowRadial}`} />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        <div className="border-b border-white/5">
          <div className="flex items-center justify-between max-w-5xl mx-auto w-full px-4 sm:px-6 py-4 gap-3">
            <a href="/" className={`text-white font-bold text-base tracking-tight ${accent.hoverText} transition-colors shrink-0`}>
              Empire Internet
            </a>
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <a
                href="#reserve-form"
                className={`lg:hidden shrink-0 text-xs font-bold ${accent.text} ${accent.hoverTextSoft} underline-offset-2 hover:underline`}
              >
                {fr ? 'Réserver →' : 'Book →'}
              </a>
              {/* Sous 380 px, le texte serait coupé (« Appel gratuit dispon… ») : le lien Réserver suffit. */}
              <div className="hidden min-[380px]:flex items-center gap-1.5 text-[11px] sm:text-xs text-neutral-400 min-w-0">
                <span className={`w-1.5 h-1.5 rounded-full ${accent.bg} animate-pulse shrink-0`} />
                <span className="truncate">{fr ? 'Appel gratuit disponible' : 'Free call available'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pt-8 md:py-14 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">

          <div className="lg:sticky lg:top-8 order-2 lg:order-1">
            <h1 className="text-[27px] min-[380px]:text-3xl sm:text-4xl font-extrabold leading-tight mb-4">
              {headline}{' '}
              <span className={accent.heroSpan}>{headlineAccent}</span>
            </h1>

            <p className="text-neutral-400 text-base mb-3">
              {subtitle}
            </p>

            <div className="flex items-center gap-2 flex-wrap mb-6">
              <span className="text-[11px] text-neutral-400">{fr ? 'Publié sur' : 'Published on'}</span>
              {platforms.map((p) => (
                <div
                  key={p.name}
                  title={p.name}
                  className={`w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center ${accent.hoverBorderSoft} transition-all`}
                >
                  <svg viewBox={p.viewBox ?? '0 0 24 24'} fill="currentColor" className="w-4 h-4 text-neutral-400">
                    <path d={p.svg} />
                  </svg>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              <img src={KEVIN_IMG} alt="Kevin Dufraisse" width={32} height={32} className="w-8 h-8 rounded-full border border-white/15 object-cover" />
              <p className="text-neutral-400 text-xs">
                {fr ? 'Créé par' : 'Built by'} <span className="text-white font-semibold">Kevin Dufraisse</span> · Top 55 LinkedIn France
              </p>
            </div>
          </div>

          <div id="reserve-form" className="order-1 lg:order-2 scroll-mt-6">
            <div className={`relative rounded-2xl border ${accent.formBorder} bg-gradient-to-b from-white/[0.08] to-white/[0.04] p-5 sm:p-7 ${accent.formShadow} overflow-hidden`}>
              <div className={`absolute top-0 left-0 right-0 h-0.5 ${accent.formBar}`} />
              <div className="mb-5">
                <h2 className="text-lg font-bold text-white">
                  {autopilot
                    ? (fr ? 'Vérifie ton éligibilité' : 'Check your eligibility')
                    : (fr ? 'Réserve ta démo' : 'Book your demo')}
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  {autopilot
                    ? (fr ? '30 secondes - on revient vers toi sous 24h.' : '30 seconds - we get back to you within 24h.')
                    : (fr ? '30 min en visio avec Kevin ou un expert. On installe Empire ensemble.' : '30 min video call with Kevin or an expert. We set up Empire together.')}
                </p>
              </div>
              {!autopilot && <BookingSteps fr={fr} accent={accent} />}
              <YtLeadForm eventName="organic_lead_form" />
            </div>
            {!autopilot && <CalendarPreview fr={fr} accent={accent} />}

            <div className="flex items-center justify-center gap-3 mt-3">
              <div className="flex -space-x-2">
                {AVATARS.map((url, i) => (
                  <img key={i} src={url} alt="" width={24} height={24} className="w-6 h-6 rounded-full border-2 border-black object-cover" />
                ))}
              </div>
              <p className="text-xs text-neutral-400">{fr ? '+100 entrepreneurs accompagnés' : '+100 entrepreneurs served'}</p>
            </div>
          </div>
        </div>

        {autopilot ? (
          <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 pb-12 text-center">
            <p className="text-4xl md:text-5xl font-black text-autopilot leading-none">
              {fr ? '1 à 100M€' : '€1M to €100M'}
            </p>
            <p className="mt-3 text-sm text-neutral-400">
              {fr
                ? 'de chiffre d\'affaires par an en moyenne chez nos clients.'
                : 'in annual revenue on average across our clients.'}
            </p>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 pb-12">
            <p className="text-xs text-neutral-400 uppercase tracking-widest font-bold text-center mb-6">
              {fr ? "Ce qu'en disent ceux qui sont passés par là" : 'What people who joined have to say'}
            </p>
            <div
              className="senja-embed"
              data-id="a7bf7e4a-0f3b-4751-8190-849f83d16306"
              data-mode="shadow"
              data-lazyload="false"
              style={{ display: 'block', width: '100%' }}
            />
          </div>
        )}

        <div className="border-t border-white/5 py-5 text-center">
          <p className="text-xs text-neutral-400">
            © 2026 Empire Internet ·{' '}
            <a href="/" className="hover:text-neutral-400 transition-colors">{fr ? 'Retour au site' : 'Back to site'}</a>
          </p>
        </div>
      </div>
    </main>
  )
}
