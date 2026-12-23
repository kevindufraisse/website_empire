'use client'

import { useState, useEffect, useRef } from 'react'

declare global {
  interface Window {
    dataLayer: Record<string, unknown>[]
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    gtag: (...args: any[]) => void
  }
}
import { createPortal } from 'react-dom'
import Cal, { getCalApi } from '@calcom/embed-react'
import { ChevronDown, Loader2, X } from 'lucide-react'
import { getEmpParam } from '@/hooks/useCalLink'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAutopilot } from '@/contexts/AutopilotContext'
import { CtaReassurance } from '@/components/ui/cta-reassurance'

const CAL_LINK = 'team/empire-internet/audit-empire'

export const COUNTRIES = [
  { code: '+33', flag: '🇫🇷', name: 'France' },
  { code: '+32', flag: '🇧🇪', name: 'Belgique' },
  { code: '+41', flag: '🇨🇭', name: 'Suisse' },
  { code: '+352', flag: '🇱🇺', name: 'Luxembourg' },
  { code: '+1',  flag: '🇺🇸', name: 'USA / Canada' },
  { code: '+44', flag: '🇬🇧', name: 'UK' },
  { code: '+49', flag: '🇩🇪', name: 'Deutschland' },
  { code: '+212', flag: '🇲🇦', name: 'Maroc' },
  { code: '+216', flag: '🇹🇳', name: 'Tunisie' },
  { code: '+213', flag: '🇩🇿', name: 'Algérie' },
  { code: '+225', flag: '🇨🇮', name: "Côte d'Ivoire" },
  { code: '+221', flag: '🇸🇳', name: 'Sénégal' },
  { code: '+971', flag: '🇦🇪', name: 'UAE' },
]

interface Lead {
  firstName: string
  email: string
  phone: string
}

// ── Cal.com full-screen modal ─────────────────────────────────────────────────
// `informal` : tutoiement et langue de la page (/demo). Sans lui, rien ne change
// pour /join-us et /decouverte.
export function CalModal({ lead, countryCode, informal = false, onClose }: { lead: Lead; countryCode: string; informal?: boolean; onClose: () => void }) {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const calInitialized = useRef(false)
  const fullPhone = `${countryCode}${lead.phone}`

  const emp = getEmpParam()
  const calLink = emp
    ? `${CAL_LINK}?emp=${encodeURIComponent(emp)}`
    : CAL_LINK

  useEffect(() => {
    if (calInitialized.current) return
    calInitialized.current = true
    ;(async () => {
      const cal = await getCalApi({})
      cal('ui', {
        theme: 'dark',
        hideEventTypeDetails: false,
        layout: 'month_view',
        cssVarsPerTheme: {
          light: { 'cal-brand': '#dafc68' },
          dark: { 'cal-brand': '#dafc68' },
        },
      })
    })()
  }, [])

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  return createPortal(
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] bg-[#0d0d0d] border border-white/10 rounded-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
          <div>
            <p className="text-sm font-semibold text-white">
              {informal
                ? (fr ? `C’est noté, ${lead.firstName}.` : `Got it, ${lead.firstName}.`)
                : <>{fr ? 'C’est noté' : 'Got it'}, {lead.firstName} 👋</>}
            </p>
            <p className="text-xs text-neutral-400">
              {informal
                ? (fr ? 'Choisis ton créneau. Tes infos sont déjà remplies.' : 'Pick a time. Your details are already filled in.')
                : (fr ? 'Étape 2 sur 2 · Choisis ton créneau, tes infos sont pré-remplies.' : 'Step 2 of 2 · Pick a time, your details are pre-filled.')}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label={fr ? 'Fermer' : 'Close'}
            className={`${informal ? 'h-11 w-11 shrink-0' : 'w-8 h-8'} rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-neutral-400 hover:text-white hover:border-white/20 transition-all`}
          >
            <X size={16} />
          </button>
        </div>

        {/* Cal.com */}
        <div className="flex-1 overflow-auto">
          <Cal
            calLink={calLink}
            style={{ width: '100%', height: '100%', minHeight: '600px' }}
            config={{
              layout: 'month_view',
              theme: 'dark',
              name: lead.firstName,
              email: lead.email,
              smsReminderNumber: fullPhone,
            }}
          />
        </div>
      </div>
    </div>,
    document.body
  )
}

// ── Main form ─────────────────────────────────────────────────────────────────
export default function YtLeadForm({ eventName = 'ads_conversion_book_appointment', prefilledLead }: {
  eventName?: string
  prefilledLead?: Pick<Lead, 'firstName' | 'email'>
}) {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const { autopilot } = useAutopilot()
  const accent = autopilot
    ? {
        ring: 'focus:ring-autopilot/40',
        border: 'focus:border-autopilot/60',
        focusWithin: 'focus-within:border-autopilot/60 focus-within:ring-autopilot/40',
        dropdownActive: 'bg-autopilot/10 text-autopilot',
        submit: 'bg-autopilot text-black shadow-[0_0_20px_-4px_rgba(212,165,116,0.35)] hover:shadow-[0_0_28px_-4px_rgba(212,165,116,0.5)]',
      }
    : {
        ring: 'focus:ring-empire/40',
        border: 'focus:border-empire/60',
        focusWithin: 'focus-within:border-empire/60 focus-within:ring-empire/40',
        dropdownActive: 'bg-empire/10 text-empire',
        submit: 'bg-empire text-black shadow-[0_0_20px_-4px_rgb(var(--empire-rgb)_/_0.35)] hover:shadow-[0_0_28px_-4px_rgb(var(--empire-rgb)_/_0.5)]',
      }
  const [loading, setLoading] = useState(false)
  const [showCal, setShowCal] = useState(false)
  const [form, setForm] = useState<Lead>({ firstName: prefilledLead?.firstName || '', email: prefilledLead?.email || '', phone: '' })
  const [countryIdx, setCountryIdx] = useState(0)
  const [countryOpen, setCountryOpen] = useState(false)
  const [errors, setErrors] = useState<Record<string, boolean>>({})
  const dropdownRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)
  const [siteParam, setSiteParam] = useState('')
  useEffect(() => {
    setMounted(true)
    try {
      const p = new URLSearchParams(window.location.search)
      const s = p.get('site')?.trim()
      if (s) setSiteParam(s)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCountryOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function validate() {
    const e: Record<string, boolean> = {}
    if (!form.firstName.trim()) e.firstName = true
    if (!form.email.trim() || !form.email.includes('@')) e.email = true
    if (!form.phone.trim()) e.phone = true
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    if (!validate()) return

    setLoading(true)
    const fullPhone = `${COUNTRIES[countryIdx].code}${form.phone}`
    try {
      await fetch('/api/callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: form.firstName,
          email: form.email,
          phone: fullPhone,
          emp: getEmpParam() || undefined,
          offer: autopilot ? 'legende' : 'empire',
          budget: 'call',
          site: siteParam || undefined,
          page: window.location.pathname,
        }),
      })
    } catch { /* best-effort */ }
    setLoading(false)

    // Fire GA4 conversion event via GTM dataLayer
    if (typeof window !== 'undefined') {
      const payload = { value: 1000, currency: 'EUR' }
      window.dataLayer = window.dataLayer || []
      window.dataLayer.push({ event: eventName, ...payload })
    }

    setShowCal(true)
  }

  return (
    <>
      {/* ── Form ── */}
      <form onSubmit={handleSubmit} className="space-y-3">
        {siteParam && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-empire/30 bg-empire/[0.07] px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-2 text-neutral-200 truncate">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-empire" />
              <span>
                {lang === 'fr' ? 'Tracking préparé pour ' : 'Tracking prepared for '}
                <strong className="font-mono font-semibold text-empire">{siteParam}</strong>
              </span>
            </span>
          </div>
        )}
        {!prefilledLead && <>
        <input
          type="text"
          placeholder={fr ? 'Ton prénom *' : 'Your first name *'}
          value={form.firstName}
          onChange={(e) => { setForm({ ...form, firstName: e.target.value }); setErrors({ ...errors, firstName: false }) }}
          className={`w-full px-4 py-3.5 rounded-xl bg-white/[0.06] border text-white placeholder:text-neutral-400 focus:outline-none focus:ring-1 ${accent.ring} transition-all text-sm ${errors.firstName ? 'border-red-500' : `border-white/40 ${accent.border}`}`}
        />

        <input
          type="email"
          placeholder={fr ? 'Ton email *' : 'Your email *'}
          value={form.email}
          onChange={(e) => { setForm({ ...form, email: e.target.value }); setErrors({ ...errors, email: false }) }}
          autoComplete="email"
          inputMode="email"
          className={`w-full px-4 py-3.5 rounded-xl bg-white/[0.06] border text-white placeholder:text-neutral-400 focus:outline-none focus:ring-1 ${accent.ring} transition-all text-sm ${errors.email ? 'border-red-500' : `border-white/40 ${accent.border}`}`}
        />
        </>}

        <div className={`flex rounded-xl bg-white/[0.06] border overflow-hidden transition-all ${errors.phone ? 'border-red-500' : `border-white/40 ${accent.focusWithin} focus-within:ring-1`}`}>
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setCountryOpen(!countryOpen)}
              className="flex items-center gap-1.5 px-3 py-3.5 text-white hover:bg-white/5 transition-colors border-r border-white/25 whitespace-nowrap"
            >
              <span className="text-base">{COUNTRIES[countryIdx].flag}</span>
              <span className="text-sm text-neutral-300">{COUNTRIES[countryIdx].code}</span>
              <ChevronDown size={12} className="text-neutral-400" />
            </button>
            {countryOpen && (
              <div className="absolute top-full left-0 mt-1 w-56 max-h-52 overflow-y-auto bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl z-20">
                {COUNTRIES.map((c, i) => (
                  <button
                    key={`${c.code}-${c.name}`}
                    type="button"
                    onClick={() => { setCountryIdx(i); setCountryOpen(false) }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-white/10 transition-colors ${i === countryIdx ? accent.dropdownActive : 'text-white'}`}
                  >
                    <span>{c.flag}</span>
                    <span className="text-sm flex-1">{c.name}</span>
                    <span className="text-xs text-neutral-400">{c.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <input
            type="tel"
            placeholder={fr ? 'Ton téléphone *' : 'Your phone *'}
            value={form.phone}
            onChange={(e) => { setForm({ ...form, phone: e.target.value }); setErrors({ ...errors, phone: false }) }}
            autoComplete="tel"
            inputMode="tel"
            className="flex-1 px-3 py-3.5 bg-transparent text-white placeholder:text-neutral-400 focus:outline-none min-w-0 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-4 rounded-xl ${accent.submit} font-bold text-base hover:brightness-110 transition-all flex items-center justify-center gap-2 disabled:opacity-70 mt-2`}
        >
          {loading
            ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                {lang === 'fr' ? 'Envoi en cours...' : 'Sending...'}
              </>
            )
            : autopilot
              ? (lang === 'fr' ? 'Vérifier mon éligibilité →' : 'Check my eligibility →')
              : (lang === 'fr' ? 'Continuer : choisir mon créneau →' : 'Continue: pick my slot →')
          }
        </button>

        {autopilot ? (
          <p className="mt-3 text-xs text-neutral-400 text-center">
            {lang === 'fr'
              ? '10 places disponibles · On revient vers toi en moins de 24 heures'
              : '10 spots available · We get back to you within 24h'}
          </p>
        ) : (
          <CtaReassurance className="mt-3" />
        )}
      </form>

      {/* ── Cal.com modal portal ── */}
      {showCal && mounted && (
        <CalModal
          lead={form}
          countryCode={COUNTRIES[countryIdx].code}
          onClose={() => setShowCal(false)}
        />
      )}
    </>
  )
}
