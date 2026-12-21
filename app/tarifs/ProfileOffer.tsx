'use client'

import { useState } from 'react'
import { ArrowRight, Loader2 } from 'lucide-react'
import { offerById, type OfferId } from '../maquette-v5/offers'
import type { Focus, Plan } from '../maquette-v5/profilePlan'
import { ownPosts } from '../maquette-v5/ownPosts'
import type { Profile } from '../maquette-v5/profile'
import ProfileStrip, { suggestion } from '../maquette-v5/ProfileStrip'

const actions: Record<Focus, string> = {
  interview: 'Prépare ta semaine en une interview.',
  ideas: 'Trouve trois idées à partir de tes posts.',
  routine: 'Programme un rendez-vous par semaine.',
  formats: 'Teste deux formats sur le même sujet.',
  publish: 'Décline ce post sur un autre réseau.',
  repeat: 'Donne une deuxième vie à ce post.',
  keyword: 'Envoie ta ressource en privé.',
  welcome: 'Accueille tes nouveaux abonnés.',
  offer: 'Ajoute une invitation à te contacter.',
}
export function ProfileOffer({
  profile,
  plan,
  pay,
  busy,
  error,
}: {
  profile: Profile
  plan: Plan
  pay: () => void
  busy: boolean
  error?: string
}) {
  const focus = plan.primary!
  const [picked, setPicked] = useState(0)
  const base = offerById('idees')
  const target: OfferId = focus.offer
  const posts = ownPosts(profile)
  const heading = focus.key === 'repeat' ? 'Fais de ce post une série.' : actions[focus.key]
  const reason =
    focus.key === 'repeat' || focus.key === 'formats'
      ? suggestion(posts[picked] || posts[0], profile.net, plan.metrics.median)
      : focus.key === 'publish'
        ? plan.networkPlan.split('. ')[0] + (plan.networkPlan.includes('. ') ? '.' : '')
        : focus.why.split('. ')[0].replace(/\.?$/, '.')
  return (
    <section data-profile-offer className="mx-auto grid max-w-5xl items-center gap-5 md:grid-cols-2 md:gap-10">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-empire">
          @{profile.handle} · {plan.network}
        </p>
        <h1 className="mt-2 text-balance text-[30px] font-semibold leading-[1.06] tracking-[-.04em] md:text-5xl">
          {heading}
        </h1>
        <p aria-live="polite" className="mt-3 min-h-11 text-pretty leading-snug text-neutral-300">
          {reason}
        </p>
      </div>
      <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
        <ProfileStrip focus={focus.key} posts={posts} net={profile.net} selected={picked} onSelect={setPicked} />
      </div>
      <div>
        <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <b className="text-2xl tracking-tight">{base.price} €/mois</b>
          <span className="text-sm text-neutral-300">Tout Empire les 7 premiers jours</span>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={pay}
          className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-empire px-5 text-base font-bold text-black hover:brightness-110 disabled:opacity-70"
        >
          Commencer pour {base.price} €{' '}
          {busy ? <Loader2 size={17} className="animate-spin" /> : <ArrowRight size={17} />}
        </button>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-400">
            {error}
          </p>
        )}
        <p className="mt-2 text-[13px] leading-relaxed text-neutral-300">
          Puis Idées en vues à {base.price} €/mois, sans engagement.
        </p>
        <a
          href={'#tarif-' + target}
          className="inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-empire hover:underline"
        >
          {target === 'idees'
            ? 'Inclus dans Idées en vues'
            : 'Pour garder cette fonction après 7 jours · ' + offerById(target).name}{' '}
          <ArrowRight size={13} />
        </a>
      </div>
    </section>
  )
}
