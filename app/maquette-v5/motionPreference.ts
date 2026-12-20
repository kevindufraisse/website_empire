'use client'

import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'
const current = () => window.matchMedia(query).matches
const server = () => false
function subscribe(changed: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', changed)
  return () => media.removeEventListener('change', changed)
}

// Même première image pendant l'hydratation, puis prise en compte du réglage système.
export function useMotionPreference() {
  return useSyncExternalStore(subscribe, current, server)
}
