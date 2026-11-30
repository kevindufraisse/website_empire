'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Cal, { getCalApi } from '@calcom/embed-react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import type { CountryCode } from 'libphonenumber-js/min'
import { useLanguage } from '@/contexts/LanguageContext'
import { getEmpParam } from '@/hooks/useCalLink'
import { TRIAL_URL } from '@/lib/startTrial'
import { revenueBands, timings } from '@/lib/legende'
import { type FlowOutcome, type PlanId } from '@/lib/legende-flow'
import { countryPhone } from '@/lib/legende-phone'
import { SocialIcons } from '@/components/ui/social-icons'
import LegendePhoneField from './LegendePhoneField'
import { INTRO_URL, PLACES_LEFT } from './LegendeMarketing'
import styles from './legende-form.module.css'

const CAL_LINK = 'team/empire-internet/audit-empire'

const EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  'gmil.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.fr': 'gmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'outlok.com': 'outlook.com',
}

function suggestEmailCorrection(raw: string): string | null {
  const trimmed = raw.trim()
  const at = trimmed.lastIndexOf('@')
  if (at <= 0) return null
  const local = trimmed.slice(0, at)
  const domain = trimmed.slice(at + 1).toLowerCase()
  const fixed = EMAIL_DOMAIN_TYPOS[domain]
  return fixed ? `${local}@${fixed}` : null
}

export function buildCalPrefill({
  firstName,
  lastName,
  email,
  phoneNumber,
  revenueBand,
  timing,
  company,
  emp,
}: {
  firstName: string
  lastName: string
  email: string
  phoneNumber: string
  revenueBand: string
  timing: string
  company: string
  emp: string | null
}) {
  const fullName = `${firstName.trim()} ${lastName.trim()}`.trim()
  const cleanEmail = email.trim().toLowerCase()
  const price =
    revenueBand === '0'
      ? '1k-5K€/mois'
      : revenueBand === '100000'
        ? '5k-10k€/mois'
        : '+10K/mois'
  const urgency =
    timing === 'now'
      ? 'Dès que possible'
      : timing === 'quarter'
        ? 'Dans 1 mois'
        : 'Plus tard'

  const params = new URLSearchParams()
  if (emp) params.set('emp', emp)
  if (fullName) params.set('name', fullName)
  if (cleanEmail) params.set('email', cleanEmail)
  if (phoneNumber) {
    params.set('attendeePhoneNumber', phoneNumber)
    params.set('smsReminderNumber', phoneNumber)
  }
  params.set('price', price)
  params.set('urgency', urgency)
  params.set('confirmation', 'Oui')
  if (company.trim()) params.set('notes', company.trim())

  return {
    calLink: `${CAL_LINK}?${params.toString()}`,
    config: {
      layout: 'month_view' as const,
      theme: 'dark' as const,
      name: fullName,
      email: cleanEmail,
      attendeePhoneNumber: phoneNumber,
      smsReminderNumber: phoneNumber,
      price,
      urgency,
      confirmation: 'Oui',
      ...(company.trim() ? { notes: company.trim() } : {}),
    },
  }
}

const REAL_CLIENT_AVATARS = [
  { name: 'Marguerite Demoures', src: '/case-studies/marguerite-demoures.png' },
  { name: 'Olivier Sarezinski', src: '/case-studies/olivier-sarezinski.jpg' },
  { name: 'Sophie Guibaud', src: '/case-studies/sophie-guibaud.jpg' },
  { name: 'Evelyne Guitard', src: '/case-studies/evelyne-guitard.jpg' },
  { name: 'Caroline Blivet', src: '/case-studies/caroline-blivet.jpg' },
]

const copy = {
  fr: {
    topStatus: `${PLACES_LEFT} places disponibles sur 10 · Appel 1-to-1`,
    eyebrow: 'Accompagnement 1-to-1 · Done-for-you',
    headline: 'Travaille en 1-to-1 avec Kevin',
    headlineAccent: 'ou son équipe.',
    subtitle:
      'Tu parles 1 heure par semaine depuis ton iPhone avec tes écouteurs. On prépare tes sujets, on écrit dans ta voix, on monte et on publie chaque jour sur tes 7 réseaux.',
    mobileSubtitle:
      'Tu parles 1 h par semaine depuis ton iPhone. On produit et publie tout chaque jour sur tes 7 réseaux.',
    bullets: [
      '1 interview par semaine (1 h max) avec Kevin ou un Head of Content formé par lui',
      'Production intégrale : posts quotidiens sur 7 réseaux + vidéos YouTube longues',
      'Offre, pricing et liens suivis retravaillés pour convertir tes vues en clients',
    ],
    publishedOn: 'Publié chaque jour sur',
    founderNote: '700M+ vues générées · #1 Growth & Lead Gen France',
    clientsProof: '+100 dirigeants et fondateurs accompagnés',
    notReady: 'Tu préfères garder la main en autonomie ?',
    solo: 'Essayer l’app Empire 7 jours →',
    steps: ['Tes coordonnées', 'Ton activité', 'Ton créneau'],
    contactTitle: 'Réserver mon appel 1-to-1',
    contactText: '30 secondes pour tes coordonnées, 2 questions sur ton activité, puis tu choisis ton créneau directement.',
    firstName: 'Prénom',
    lastName: 'Nom',
    email: 'E-mail professionnel',
    emailTypo: (s: string) => `Tu voulais écrire ${s} ?`,
    emailFix: 'Corriger',
    projectTitle: 'Ton activité',
    revenue: 'Chiffre d’affaires HT de ton entreprise (12 derniers mois)',
    unknown: 'Je ne connais pas ce chiffre',
    timing: 'Quand souhaites-tu démarrer ?',
    company: 'Ton entreprise et ce que tu vends (facultatif)',
    companyHint: 'Ex. : cabinet de conseil RH, 12 salariés, audits à 15 000 €',
    next: 'Continuer',
    back: 'Retour',
    send: 'Voir les créneaux disponibles',
    busy: 'Vérification…',
    required: 'Remplis ce champ pour continuer.',
    error: 'L’envoi a échoué. Tes réponses sont conservées, réessaie.',
    limit: 'Trop de tentatives. Réessaie dans 15 minutes.',
    bookTitle: (n: string) => `C’est bon, ${n}. Choisis ton créneau.`,
    bookText: 'Un appel de 45 minutes avec l’équipe. Tes réponses sont déjà pré-remplies.',
    reviewTitle: 'Candidature bien reçue.',
    reviewText: (p: string) =>
      `Kevin et l’équipe lisent ta candidature et te rappellent au ${p} si un échange a du sens.`,
    altTitle: (n: string) => `Merci, ${n}. Choisis ton créneau.`,
    altText:
      'Un appel de 45 minutes avec l’équipe pour voir si le 1-to-1 a du sens à ton stade, et sinon par où commencer.',
    altMore: 'Tu préfères avancer tout de suite, sans appel ?',
    altIntro: 'Réserver une session de conseil avec Kevin sur Intro',
    privacy: 'En continuant, tu acceptes que l’équipe Empire te recontacte au sujet de ton projet.',
    terms: 'Conditions générales',
    privacyLink: 'Confidentialité',
  },
  en: {
    topStatus: `${PLACES_LEFT} spots left out of 10 · 1-to-1 Call`,
    eyebrow: '1-to-1 Done-for-you Program',
    headline: 'Work 1-to-1 with Kevin',
    headlineAccent: 'or his team.',
    subtitle:
      'You talk for 1 hour a week from your iPhone with earbuds. We prepare your topics, write in your voice, edit and publish daily across all 7 networks.',
    mobileSubtitle:
      'You talk 1 hr a week from your iPhone. We write, edit and publish daily across all 7 channels.',
    bullets: [
      '1 weekly interview (1 hr max) with Kevin or a Head of Content trained by him',
      'Full daily production across 7 social channels + long-form YouTube videos',
      'Offer, pricing and tracked links refined to convert views into clients',
    ],
    publishedOn: 'Published daily on',
    founderNote: '700M+ views generated · #1 Growth & Lead Gen France',
    clientsProof: '+100 founders and executives served',
    notReady: 'Prefer to stay hands-on?',
    solo: 'Try the Empire app free for 7 days →',
    steps: ['Your details', 'Your business', 'Your slot'],
    contactTitle: 'Book my 1-to-1 call',
    contactText: '30 seconds for your details, 2 quick questions about your company, then pick your slot directly.',
    firstName: 'First name',
    lastName: 'Last name',
    email: 'Work email',
    emailTypo: (s: string) => `Did you mean ${s}?`,
    emailFix: 'Fix',
    projectTitle: 'Your business',
    revenue: 'Company revenue, excl. tax, over the last 12 months',
    unknown: 'I don’t know this figure',
    timing: 'When would you like to start?',
    company: 'Your company and what you sell (optional)',
    companyHint: 'E.g. HR consulting firm, 12 staff, €15,000 audits',
    next: 'Continue',
    back: 'Back',
    send: 'See available slots',
    busy: 'Checking…',
    required: 'Fill in this field to continue.',
    error: 'Sending failed. Your answers are kept, please try again.',
    limit: 'Too many attempts. Try again in 15 minutes.',
    bookTitle: (n: string) => `You’re in, ${n}. Pick your slot.`,
    bookText: 'A 45-minute call with the team. Your answers are already pre-filled.',
    reviewTitle: 'Application received.',
    reviewText: (p: string) =>
      `Kevin and the team will review your application and call you on ${p} if a conversation makes sense.`,
    altTitle: (n: string) => `Thank you, ${n}. Pick your slot.`,
    altText:
      'A 45-minute call with the team to see whether 1-to-1 makes sense at your stage, and if not, where to start.',
    altMore: 'Prefer to move forward right away, without a call?',
    altIntro: 'Book an advisory session with Kevin on Intro',
    privacy: 'By continuing, you agree that the Empire team may contact you about your project.',
    terms: 'Terms',
    privacyLink: 'Privacy',
  },
}

const uuid = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
        (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16)
      )

async function post(path: string, body: object) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return { ok: res.ok, status: res.status, data: res.ok ? await res.json().catch(() => ({})) : {} }
}

export default function LegendePageContent({ initialPlan }: { initialPlan?: PlanId }) {
  const { lang } = useLanguage()
  const t = copy[lang]

  const [step, setStep] = useState<0 | 1 | 2>(0)
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    plan: (initialPlan ?? 'unsure') as PlanId,
    revenueBand: '',
    timing: '',
    company: '',
    website: '',
  })
  const [country, setCountry] = useState<CountryCode>('FR')
  const [invalidPhone, setInvalidPhone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'error' | 'limit'>()
  const [outcome, setOutcome] = useState<FlowOutcome>()
  const ids = useRef({ contact: uuid(), application: uuid() })
  const cardRef = useRef<HTMLDivElement>(null)
  const phone = countryPhone(form.phone, country)
  const suggestedEmail = suggestEmailCorrection(form.email)

  useEffect(() => {
    if (outcome !== 'legende' && outcome !== 'alternative') return
    void getCalApi({}).then((cal) =>
      cal('ui', {
        theme: 'dark',
        layout: 'month_view',
        hideEventTypeDetails: true,
        cssVarsPerTheme: {
          light: { 'cal-brand': '#d4a574' },
          dark: { 'cal-brand': '#d4a574' },
        },
      })
    )
  }, [outcome])

  useEffect(() => {
    if (step === 0) return
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [step])

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    setError(undefined)
  }

  const person = () => ({
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim(),
    phone: phone?.number,
    phoneCountry: country,
    website: form.website,
  })

  function blankField(e: FormEvent<HTMLFormElement>) {
    const blank = Array.from(
      e.currentTarget.querySelectorAll<HTMLInputElement>('input[required]:not([type=radio])')
    ).find((f) => !f.value.trim())
    if (blank) {
      blank.setCustomValidity(t.required)
      blank.reportValidity()
      blank.addEventListener('input', () => blank.setCustomValidity(''), { once: true })
    }
    return !!blank
  }

  async function submitContact(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!phone) {
      setInvalidPhone(true)
      return
    }
    if (blankField(e) || !e.currentTarget.reportValidity()) return
    void post('/api/legende/contact', {
      ...person(),
      submissionId: ids.current.contact,
      plan: initialPlan || undefined,
    }).catch(() => {})
    setStep(1)
  }

  async function submitProject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!e.currentTarget.reportValidity() || busy) return
    setBusy(true)
    setError(undefined)
    try {
      const res = await post('/api/legende/apply', {
        version: 3,
        ...person(),
        submissionId: ids.current.application,
        plan: form.plan || 'unsure',
        timing: form.timing,
        company: form.company.trim(),
        revenueBand: form.revenueBand === 'unknown' ? 'unknown' : Number(form.revenueBand),
      })
      if (!res.ok) {
        setError(res.status === 429 ? 'limit' : 'error')
        return
      }
      const kind = (res.data as { kind?: FlowOutcome }).kind
      setOutcome(kind === 'legende' || kind === 'alternative' ? kind : 'review')
      setStep(2)
    } catch {
      setError('error')
    } finally {
      setBusy(false)
    }
  }

  const radios = (
    key: 'revenueBand' | 'timing',
    options: { value: string; label: string }[],
    compact = false
  ) => (
    <div className={styles.choices + (compact ? ' ' + styles.compact : '')}>
      {options.map((o) => (
        <label key={o.value} className={styles.option}>
          <input
            type="radio"
            name={key}
            value={o.value}
            required
            checked={form[key] === o.value}
            onChange={() => set(key)(o.value)}
          />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  )

  const emp = getEmpParam()
  const calBooking = buildCalPrefill({
    firstName: form.firstName,
    lastName: form.lastName,
    email: form.email,
    phoneNumber: phone?.number ?? '',
    revenueBand: form.revenueBand,
    timing: form.timing,
    company: form.company,
    emp,
  })
  const calendarExpanded = step === 2 && (outcome === 'legende' || outcome === 'alternative')

  return (
    <main lang={lang} className="min-h-svh bg-[#090909] text-white flex flex-col">
      {/* Minimal Top Bar */}
      <header className="border-b border-white/[0.07] bg-[#090909]/95 backdrop-blur-md shrink-0">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a
            href="/"
            className="text-lg font-bold tracking-tight text-white hover:text-[#f1c99c] transition-colors shrink-0"
          >
            Empire
          </a>
          <div className="flex items-center gap-2 text-xs text-neutral-400 min-w-0">
            <span className="h-1.5 w-1.5 rounded-full bg-autopilot shrink-0" />
            <span className="truncate">{t.topStatus}</span>
          </div>
        </div>
      </header>

      {/* Main 1-screen Split Booking Layout — fits cleanly above the fold on desktop/laptop & shows context first on mobile */}
      <div
        className={`mx-auto flex-1 w-full max-w-6xl px-4 sm:px-6 py-5 lg:py-6 grid grid-cols-1 gap-6 lg:gap-10 lg:items-center ${
          calendarExpanded ? 'lg:grid-cols-[0.78fr_1.42fr] lg:items-start' : 'lg:grid-cols-[1fr_1.04fr]'
        }`}
      >
        {/* Mobile-only compact intro above the form so headline + Step 1 both stay above the fold */}
        <div className="lg:hidden">
          <span className="inline-flex items-center gap-2 rounded-full border border-autopilot/35 bg-autopilot/10 px-3 py-0.5 text-[11px] font-medium text-[#f1c99c]">
            <span className="h-1.5 w-1.5 rounded-full bg-autopilot" aria-hidden />
            {t.eyebrow}
          </span>
          <h1 className="mt-2.5 text-[24px] sm:text-3xl font-semibold tracking-[-0.03em] leading-[1.1] text-white text-balance">
            {t.headline}{' '}
            <span className="text-autopilot">{t.headlineAccent}</span>
          </h1>
          <p className="mt-2 text-sm text-neutral-400 leading-snug">
            {t.mobileSubtitle}
          </p>
        </div>

        {/* Left Column — 1-to-1 Value Proposition & Real Client Proof */}
        <div className="order-3 lg:order-1">
          <div className="hidden lg:block">
            <span className="inline-flex items-center gap-2 rounded-full border border-autopilot/35 bg-autopilot/10 px-3.5 py-1 text-xs font-medium text-[#f1c99c]">
              <span className="h-1.5 w-1.5 rounded-full bg-autopilot" aria-hidden />
              {t.eyebrow}
            </span>

            <h1 className="mt-3.5 text-4xl xl:text-[2.4rem] font-semibold tracking-[-0.03em] leading-[1.08] text-white text-balance">
              {t.headline}{' '}
              <span className="text-autopilot">{t.headlineAccent}</span>
            </h1>

            <p className="mt-3 text-[15px] text-neutral-400 leading-relaxed max-w-xl">
              {t.subtitle}
            </p>
          </div>

          {/* 3 crisp bullets */}
          <ul className="lg:mt-5 space-y-2.5">
            {t.bullets.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm sm:text-[14.5px] text-neutral-200 leading-snug">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-autopilot/40 bg-autopilot/15 text-autopilot">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>

          {/* 7 Networks Strip */}
          <div className="mt-5 flex items-center gap-2.5 flex-wrap">
            <span className="text-xs text-neutral-500">{t.publishedOn}</span>
            <div className="flex items-center gap-1.5 text-neutral-300">
              {[
                { key: 'linkedin', Icon: SocialIcons.linkedin },
                { key: 'instagram', Icon: SocialIcons.instagram },
                { key: 'tiktok', Icon: SocialIcons.tiktok },
                { key: 'youtube', Icon: SocialIcons.youtube },
                { key: 'twitter', Icon: SocialIcons.twitter },
                { key: 'threads', Icon: SocialIcons.threads },
                { key: 'facebook', Icon: SocialIcons.facebook },
              ].map(({ key, Icon }) => (
                <span
                  key={key}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-neutral-300 [&_svg]:h-3.5 [&_svg]:w-3.5 [&_path]:fill-current [&_circle]:fill-current"
                >
                  <Icon />
                </span>
              ))}
            </div>
          </div>

          {/* Founder + Real Client Photos */}
          <div className="mt-5 space-y-3 border-t border-white/[0.08] pt-4">
            <div className="flex items-center gap-3">
              <img
                src="/founders/kevin.jpg"
                alt="Kevin Dufraisse"
                width={36}
                height={36}
                className="h-9 w-9 rounded-full border border-autopilot/40 object-cover"
              />
              <div>
                <p className="text-xs sm:text-sm font-semibold text-white">Kevin Dufraisse & l’équipe Empire</p>
                <p className="text-xs text-neutral-400">{t.founderNote}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                {REAL_CLIENT_AVATARS.map((c) => (
                  <img
                    key={c.name}
                    src={c.src}
                    alt={c.name}
                    title={c.name}
                    width={26}
                    height={26}
                    className="h-6 w-6 rounded-full border-2 border-[#090909] bg-neutral-800 object-cover"
                  />
                ))}
              </div>
              <p className="text-xs text-neutral-400">{t.clientsProof}</p>
            </div>
          </div>

          <p className="mt-4 text-xs text-neutral-500">
            {t.notReady}{' '}
            <a href={TRIAL_URL} className="font-medium text-neutral-300 underline underline-offset-4 hover:text-white">
              {t.solo}
            </a>
          </p>
        </div>

        {/* Right Column — Compact Qualification Form + Pre-filled Cal.com */}
        <div id="candidature-form" ref={cardRef} className="order-2 scroll-mt-4">
          <div className="relative overflow-hidden rounded-2xl border border-[#343230] bg-[#141312] text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <div className="h-0.5 w-full bg-autopilot" aria-hidden />

            {/* 3-Step Header */}
            <div className="border-b border-white/[0.08] bg-[#181614] px-4 py-3 sm:px-5">
              <ol className="flex items-center gap-2 text-xs font-semibold">
                {t.steps.map((label, i) => (
                  <li
                    key={label}
                    className={`flex items-center gap-1.5 ${
                      i === step ? 'text-[#f1c99c]' : i < step ? 'text-neutral-300' : 'text-neutral-500'
                    }`}
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-content-center rounded-full text-[11px] ${
                        i < step
                          ? 'bg-autopilot text-[#17110b]'
                          : i === step
                            ? 'border border-autopilot bg-autopilot/15 text-[#f1c99c]'
                            : 'border border-white/20 text-neutral-500'
                      }`}
                    >
                      {i < step ? <Check size={11} strokeWidth={3} /> : i + 1}
                    </span>
                    <span className={i === step ? '' : 'hidden sm:inline'}>{label}</span>
                    {i < t.steps.length - 1 && (
                      <span aria-hidden className="mx-1 hidden sm:block h-px w-4 bg-white/10" />
                    )}
                  </li>
                ))}
              </ol>
            </div>

            {/* Step Body */}
            <div className="p-4 sm:p-5">
              {step === 0 && (
                <form onSubmit={submitContact} noValidate className={styles.fieldsCompact}>
                  <div>
                    <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-white">{t.contactTitle}</h2>
                    <p className="mt-1 text-xs sm:text-sm text-neutral-400">{t.contactText}</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-sm">
                      {t.firstName}
                      <input
                        required
                        maxLength={60}
                        autoComplete="given-name"
                        className={styles.fieldCompact}
                        value={form.firstName}
                        onChange={(e) => set('firstName')(e.target.value)}
                      />
                    </label>
                    <label className="text-sm">
                      {t.lastName}
                      <input
                        required
                        maxLength={60}
                        autoComplete="family-name"
                        className={styles.fieldCompact}
                        value={form.lastName}
                        onChange={(e) => set('lastName')(e.target.value)}
                      />
                    </label>
                  </div>

                  <LegendePhoneField
                    lang={lang}
                    country={country}
                    value={form.phone}
                    invalid={invalidPhone}
                    onInvalid={() => setInvalidPhone(true)}
                    onChange={(iso, raw) => {
                      setCountry(iso)
                      setInvalidPhone(false)
                      set('phone')(raw)
                    }}
                  />

                  <label className="text-sm">
                    {t.email}
                    <input
                      required
                      type="email"
                      maxLength={254}
                      autoComplete="email"
                      className={styles.fieldCompact}
                      value={form.email}
                      onChange={(e) => set('email')(e.target.value)}
                    />
                    {suggestedEmail && (
                      <span className="mt-1.5 flex items-center gap-2 text-xs text-[#f1c99c]">
                        <span>{t.emailTypo(suggestedEmail)}</span>
                        <button
                          type="button"
                          onClick={() => set('email')(suggestedEmail)}
                          className="font-semibold underline underline-offset-2 hover:text-white"
                        >
                          {t.emailFix}
                        </button>
                      </span>
                    )}
                  </label>

                  <label aria-hidden="true" className={styles.trap}>
                    Website
                    <input
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={(e) => set('website')(e.target.value)}
                    />
                  </label>

                  <p className="text-[11px] leading-snug text-neutral-500">
                    {t.privacy}{' '}
                    <a className="underline hover:text-neutral-300" href="/privacy">
                      {t.privacyLink}
                    </a>
                  </p>

                  <div className={styles.actionsCompact}>
                    <button type="submit" className={styles.primary + ' w-full sm:w-auto'}>
                      {t.next}
                      <ArrowRight aria-hidden size={17} />
                    </button>
                  </div>
                </form>
              )}

              {step === 1 && (
                <form onSubmit={submitProject} className={styles.fieldsCompact}>
                  <div>
                    <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-white">{t.projectTitle}</h2>
                  </div>

                  <fieldset disabled={busy} className={styles.fieldsCompact}>
                    <fieldset>
                      <legend className="text-sm">{t.revenue}</legend>
                      {radios(
                        'revenueBand',
                        [
                          ...revenueBands.map((b) => ({
                            value: String(b.minimum),
                            label: b[lang].replace(/(\d) (?=\d|€|million)/g, '$1\u00a0'),
                          })),
                          { value: 'unknown', label: t.unknown },
                        ],
                        true
                      )}
                    </fieldset>

                    <fieldset>
                      <legend className="text-sm">{t.timing}</legend>
                      {radios(
                        'timing',
                        Object.entries(timings).map(([value, l]) => ({ value, label: l[lang] }))
                      )}
                    </fieldset>

                    <label className="text-sm">
                      {t.company}
                      <input
                        maxLength={200}
                        placeholder={t.companyHint}
                        className={styles.fieldCompact}
                        value={form.company}
                        onChange={(e) => set('company')(e.target.value)}
                      />
                    </label>
                  </fieldset>

                  {error && (
                    <p role="alert" className="text-sm text-red-300">
                      {t[error]}
                    </p>
                  )}

                  <div className={styles.actionsCompact}>
                    <button type="button" className={styles.back} onClick={() => setStep(0)}>
                      <ArrowLeft aria-hidden size={16} />
                      {t.back}
                    </button>
                    <button type="submit" disabled={busy} className={styles.primary}>
                      {busy ? t.busy : t.send}
                      <ArrowRight aria-hidden size={17} />
                    </button>
                  </div>
                </form>
              )}

              {step === 2 && (outcome === 'legende' || outcome === 'alternative') && (
                <div>
                  <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-white">
                    {(outcome === 'legende' ? t.bookTitle : t.altTitle)(form.firstName.trim())}
                  </h2>
                  <p className="mt-1 text-sm text-neutral-400">
                    {outcome === 'legende' ? t.bookText : t.altText}
                  </p>
                  <div className="mt-4 min-h-[540px]">
                    <Cal
                      calLink={calBooking.calLink}
                      style={{ width: '100%', height: '100%', minHeight: 540 }}
                      config={calBooking.config}
                    />
                  </div>
                  {outcome === 'alternative' && (
                    <div className="mt-5 border-t border-white/10 pt-4">
                      <p className="text-xs text-neutral-400">{t.altMore}</p>
                      <div className="mt-2">
                        <a
                          href={INTRO_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-white underline underline-offset-4 hover:text-[#f1c99c]"
                        >
                          {t.altIntro}
                          <ArrowRight aria-hidden size={14} />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {step === 2 && outcome === 'review' && (
                <div>
                  <span className={styles.successIcon}>
                    <Check aria-hidden size={22} strokeWidth={2.5} />
                  </span>
                  <h2 className="text-xl font-semibold tracking-tight text-white">{t.reviewTitle}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-300">
                    {t.reviewText(phone?.formatInternational() ?? form.phone)}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Minimal Footer */}
      <footer className="border-t border-white/[0.06] py-3.5 px-4 sm:px-6 shrink-0">
        <div className="mx-auto flex max-w-6xl items-center justify-between text-xs text-neutral-500">
          <span>© {new Date().getFullYear()} Empire Internet</span>
          <span className="flex gap-4">
            <a href="/terms" className="hover:text-neutral-300 transition-colors">
              {t.terms}
            </a>
            <a href="/privacy" className="hover:text-neutral-300 transition-colors">
              {t.privacyLink}
            </a>
          </span>
        </div>
      </footer>
    </main>
  )
}
