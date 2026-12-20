'use client'

import { createContext, useContext, type ReactNode, type ComponentType } from 'react'

export type PreviewOfferProps = {
  demo?: boolean
  inline?: boolean
  handle?: string | null
  ask: { label: string } | null
  pay: () => void
  paying: boolean
  error: string | null
}

// Seule la route de maquette locale fournit cette variante.
export const ConversionPreview = createContext<{
  ProfileScope: ComponentType<{ children: ReactNode }>
  ExitOpportunity: ComponentType<{ enabled:boolean;action:()=>void;label:string }>
  Diagnostic: ComponentType<{ onOffer:()=>void }>
  FirstIdea: ComponentType
  Testimonial: ComponentType<{ chapter: number }>
  FirstMonth: ComponentType<PreviewOfferProps>
} | null>(null)

export const usePreview = () => useContext(ConversionPreview)
