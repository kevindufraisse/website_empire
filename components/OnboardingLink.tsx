'use client'

import { SITE_CTA_URL } from '@/lib/startTrial'
import { ReactNode } from 'react'
import posthog from 'posthog-js'
import { trackAmplitude, withAmplitudeDeviceId } from '@/lib/amplitude'

/** Inscription Empire. */
export const ONBOARDING_URL = 'https://app.empire-internet.com/onboarding'

/** CTA principal Empire : l'analyse du compte (l'essai gratuit est fini, voir `TRIAL_ENDED`). */
export const APPLY_URL = SITE_CTA_URL

// CTA principal : l'analyse du compte. Capture le clic dans PostHog avant la navigation.
export default function OnboardingLink({
  className,
  children,
  href = APPLY_URL,
}: {
  className?: string
  children: ReactNode
  /** Override destination. Default = account analysis on the home page. */
  href?: string
}) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const ctaText = (e.currentTarget.textContent || '').trim().slice(0, 80)
    if (posthog.__loaded) {
      posthog.capture(
        'cta_click',
        {
          cta_text: ctaText,
          path: window.location.pathname,
          href,
        },
        { transport: 'sendBeacon' }
      )
    }
    trackAmplitude('cta_click', { cta_text: ctaText, path: window.location.pathname, href })
    if (href.startsWith('http')) {
      e.currentTarget.href = withAmplitudeDeviceId(href)
    }
  }

  return (
    <a href={href} onClick={handleClick} className={className}>
      {children}
    </a>
  )
}
