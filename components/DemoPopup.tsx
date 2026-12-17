'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePathname } from 'next/navigation'
import { ArrowRight, X } from 'lucide-react'
import YtLeadForm from '@/components/YtLeadForm'
import { useLanguage } from '@/contexts/LanguageContext'
import { startFreeTrial, SITE_CTA_URL } from '@/lib/startTrial'
import { trackAmplitude } from '@/lib/amplitude'

const FORM_PAGES = ['/join-us', '/decouverte', '/candidature', '/postuler', '/legende', '/tarifs', '/academy']
const EXIT_SHOWN_KEY = 'empire_exit_demo_shown_v1'
const ONBOARDING_STARTED_KEY = 'empire_onboarding_started_v1'

/**
 * Fenêtre RDV / démo :
 * 1) S'ouvre en exit-intent (curseur vers la barre d'onglets après >= 8 s sur la page,
 *    une seule fois par session, jamais si l'utilisateur a déjà lancé son onboarding).
 * 2) S'ouvre aussi au clic explicite sur un lien vers /join-us (sans paramètres).
 */
export default function DemoPopup() {
  const { lang } = useLanguage()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'click' | 'exit'>('click')
  const fr = lang === 'fr'

  useEffect(() => {
    if (FORM_PAGES.includes(pathname || '')) return
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a')
      if (!a || a.target === '_blank') return
      let url: URL
      try { url = new URL(a.href, window.location.href) } catch { return }
      if (url.origin !== window.location.origin || url.pathname !== '/join-us' || url.search || url.hash) return
      e.preventDefault()
      setMode('click')
      setOpen(true)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [pathname])

  // Exit-intent sur le site principal (desktop uniquement, 1 fois par session)
  useEffect(() => {
    if (pathname !== '/') return
    if (typeof window === 'undefined' || navigator.webdriver) return
    if (!window.matchMedia('(pointer: fine)').matches) return

    let armed = false
    const armTimer = window.setTimeout(() => {
      armed = true
    }, 8000)

    const onMouseOut = (e: MouseEvent) => {
      if (!armed) return
      if (e.clientY > 8 || e.relatedTarget !== null) return
      if (document.querySelector('[role="dialog"]')) return
      try {
        if (sessionStorage.getItem(EXIT_SHOWN_KEY) === '1') return
        if (sessionStorage.getItem(ONBOARDING_STARTED_KEY) === '1') return
        sessionStorage.setItem(EXIT_SHOWN_KEY, '1')
      } catch {
        return
      }
      trackAmplitude('exit_intent_demo_shown', { path: pathname })
      setMode('exit')
      setOpen(true)
    }

    document.addEventListener('mouseout', onMouseOut)
    return () => {
      window.clearTimeout(armTimer)
      document.removeEventListener('mouseout', onMouseOut)
    }
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!open) return null
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false) }}
    >
      <div role="dialog" aria-modal="true" className="relative max-h-[92svh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-white/12 bg-[#0d0d10] p-5 sm:p-6 sm:rounded-2xl shadow-2xl">
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={fr ? 'Fermer' : 'Close'}
          className="absolute right-3.5 top-3.5 rounded-full p-1.5 text-neutral-400 transition-colors hover:text-white"
        >
          <X size={18} />
        </button>
        <div className="mb-5 pr-8">
          {mode === 'exit' && (
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-empire/30 bg-empire/10 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-empire">
              {fr ? 'Avant de partir' : 'Before you go'}
            </span>
          )}
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            {mode === 'exit'
              ? fr
                ? 'Préférez-vous qu’on configure Empire avec vous ?'
                : 'Prefer we set up Empire together?'
              : fr
                ? 'Réserve ton appel gratuit'
                : 'Book your free call'}
          </h2>
          <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-neutral-400">
            {mode === 'exit'
              ? fr
                ? '30 minutes offertes en visio : on branche vos réseaux, votre lien traqué et votre 1er post ensemble.'
                : 'Free 30-min video call: we connect your networks, tracked link, and first post together.'
              : fr
                ? '30 secondes - choisis ensuite ton créneau.'
                : '30 seconds - then pick your slot.'}
          </p>
        </div>

        <YtLeadForm eventName={mode === 'exit' ? 'exit_intent_demo_lead_form' : 'demo_popup_lead_form'} />

        {mode === 'exit' && (
          <div className="mt-4 border-t border-white/[0.07] pt-3.5 text-center">
            <a
              href={SITE_CTA_URL}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault()
                  try { sessionStorage.setItem(ONBOARDING_STARTED_KEY, '1') } catch {}
                  setOpen(false)
                  trackAmplitude('exit_intent_self_serve_clicked')
                  void startFreeTrial()
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 transition-colors hover:text-empire"
            >
              <span>{fr ? 'Ou configurer mon espace en autonomie (2 min)' : 'Or set up my workspace myself (2 min)'}</span>
              <ArrowRight size={13} />
            </a>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
