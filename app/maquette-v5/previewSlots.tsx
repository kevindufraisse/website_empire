'use client'

import { createContext, useContext, type ComponentType } from 'react'

export type PreviewOfferProps = {
  handle?: string | null
  ask: { label: string } | null
  pay: () => void
  paying: boolean
  error: string | null
}

// Seule la route de maquette locale fournit cette variante.
export const ConversionPreview = createContext<{
  FirstIdea: ComponentType
  Testimonial: ComponentType<{ chapter: number }>
  FirstMonth: ComponentType<PreviewOfferProps>
} | null>(null)

export const usePreview = () => useContext(ConversionPreview)
