'use client'

/**
 * Page /tarifs (Kevin, 17 décembre 2026) : les 3 offres du site, avec les mêmes lignes et les mêmes prix que le tunnel
 * (`app/maquette-v5/offers.ts`). Chaque bouton lance l'analyse du compte sur l'accueil : le paiement se fait après,
 * dans le tunnel, comme pour tout le monde. Jamais de crédits sur la page.
 * L'ancienne page (Starter, Growth, Scale, consommation, essai gratuit) reste dans `TarifsClient.tsx`.
 */

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Lock } from 'lucide-react'
import { CHANGES, OFFERS, type ClientsTier } from '../maquette-v5/offers'
import { OfferPrice } from '../maquette-v5/gates'
import { trackAmplitude } from '@/lib/amplitude'

const display = 'font-semibold tracking-[-0.045em] leading-[1.04]'
/** L'offre mise en avant, sans badge (aucun chiffre ne dit qu'elle est la plus choisie) : celle que le tunnel conseille par défaut. */
const FEATURED = 'vues'

export default function TarifsOffres() {
  const [tier, setTier] = useState<ClientsTier>(499)
  return (
    <main className="relative bg-black pb-24 pt-24 text-white md:pt-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(218,252,104,0.12),transparent_70%)]" />
      <div className="container relative max-w-6xl">
        <header className="mx-auto max-w-2xl text-center">
          <p className="mb-4 inline-block rounded-full border border-empire/30 bg-empire/10 px-4 py-1.5 text-sm font-semibold text-empire">Tarifs</p>
          <h1 className={`${display} text-balance text-4xl md:text-6xl`}>Choisis ton offre</h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-neutral-300 md:text-lg">
            On lit d’abord ton compte, puis on te dit quelle offre te va. Sans engagement, résiliable quand tu veux.
          </p>
        </header>

        <div className="mt-10 grid items-stretch gap-3 lg:grid-cols-3">
          {OFFERS.map((o, i) => {
            const best = o.id === FEATURED
            const prev = i > 0 ? OFFERS[i - 1] : null
            return (
              <div key={o.id} className={best ? 'offer-glow' : 'rounded-2xl border border-white/10'}>
                <div className={`flex h-full flex-col p-5 sm:p-6 ${best ? 'bg-[#0d0f12]' : 'rounded-2xl bg-white/[0.02]'}`}>
                  <div className="flex min-h-[24px] items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold tracking-tight">{o.name}</h2>
                  </div>
                  <p className="text-[13px] text-white/60">{o.tagline}</p>
                  <div className="mt-3 flex min-h-[64px] items-end justify-between gap-2">
                    <OfferPrice id={o.id} tier={tier} big={false} />
                    {o.tiers && (
                      <div role="radiogroup" aria-label={`Niveau d’${o.name}`} className="inline-flex shrink-0 rounded-full border border-white/15 bg-black/60 p-0.5 text-[11px] font-bold">
                        {o.tiers.map((t) => <button key={t} type="button" role="radio" aria-checked={tier === t} onClick={() => setTier(t)} className={`min-h-[26px] rounded-full px-2 ${tier === t ? 'bg-white/20 text-white' : 'text-white/60'}`}>{t}&nbsp;€</button>)}
                      </div>
                    )}
                  </div>
                  <Link href="/" onClick={() => trackAmplitude('tarifs_offer_clicked', { offer: o.id, tier: o.id === 'clients' ? tier : undefined })}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-extrabold transition ${best ? 'offer-shine bg-empire text-black shadow-[0_0_40px_rgba(218,252,104,0.3)] hover:brightness-110' : 'border border-white/20 bg-white/[0.06] text-white hover:bg-white/[0.12]'}`}>
                    Analyser mon compte <ArrowRight className="h-4 w-4" />
                  </Link>

                  <ul className="mt-4 space-y-0.5 border-t border-white/10 pt-3 text-[13px]">
                    {CHANGES.map((c) => (
                      <li key={c.label} title={c.desc} className="flex items-center justify-between gap-2 py-1">
                        <span className="text-neutral-300">{c.label}</span>
                        <span className={`shrink-0 font-semibold ${c.values[i] === 'Non' ? 'text-neutral-600' : 'text-white'}`}>{c.values[i]}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[11.5px] font-bold uppercase tracking-[0.1em] text-empire">{prev ? `Tout ${prev.name}, plus` : 'Inclus'}</p>
                  <ul className="mt-1 space-y-1.5 text-[13px]">
                    {o.rows.map((r) => (
                      <li key={r.label} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-empire" strokeWidth={3} />
                        <span><span className="text-neutral-100">{r.label}</span><span className="block text-[12px] text-neutral-500">{r.desc}</span></span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>
        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-neutral-500"><Lock className="h-3 w-3" /> Paiement sécurisé par Stripe · sans engagement</p>
      </div>
    </main>
  )
}
