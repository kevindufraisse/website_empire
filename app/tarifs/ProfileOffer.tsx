'use client'

import { ArrowRight, Loader2 } from 'lucide-react'
import { offerById } from '../maquette-v5/offers'
import { TRIAL_OVER, useTrialState } from '../maquette-v5/gates'
import type { Focus, Plan } from '../maquette-v5/profilePlan'
import type { Profile } from '../maquette-v5/profile'

const benefits: Record<Focus, string> = {
  interview: 'Réponds aux questions de l’IA en une prise. Notre équipe en tire plusieurs vidéos pour ta semaine.',
  ideas: 'Retrouve les vidéos les plus vues de ton secteur et garde les sujets qui te parlent.',
  routine: 'Choisis tes sujets pendant le live hebdomadaire, puis programme tes posts à l’avance.',
  formats: 'Teste le même sujet en question et en classement pour voir ce que ton public préfère.',
  publish: 'Transforme une seule vidéo en plusieurs publications, sans réécrire chaque post.',
  repeat: 'Reprends le même sujet en question ou en classement pour donner envie de voir la suite.',
  keyword: 'Quand quelqu’un commente le mot choisi, Empire lui envoie ta ressource en privé.',
  welcome: 'Empire accueille chaque nouvel abonné. Tu peux te concentrer sur ceux qui répondent.',
  offer: 'Ajoute une invitation à prendre rendez-vous et vois quels posts déclenchent des clics.',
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
  const base = offerById('idees')
  const target = offerById(focus.offer)
  // Passé 48 heures après son email, 49 € ouvre Idées en vues seule.
  const trial = useTrialState()
  const gone = trial !== 'ouverte'
  const title =
    focus.key === 'repeat'
      ? 'Ton meilleur post a reçu ' + plan.metrics.top.toLocaleString('fr-FR') + ' ' + plan.metrics.unit + '.'
      : focus.title
  return (
    <section
      data-profile-offer
      className="mx-auto grid max-w-5xl items-center gap-5 md:grid-cols-[1.25fr_1fr] md:gap-10"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-empire">
          @{profile.handle} · {plan.network}
        </p>
        <h1 className="mt-2 text-balance text-[28px] font-semibold leading-[1.08] tracking-[-.035em] md:text-[38px]">
          {title}
        </h1>
        <p className="mt-3 max-w-lg text-pretty leading-snug text-neutral-300">{benefits[focus.key]}</p>
      </div>
      <div>
        {!gone && (
          <p className="mb-2 flex flex-wrap items-baseline gap-x-2">
            <b className="text-[2.2rem] font-bold leading-none">{base.price}&nbsp;€</b>
            <s className="text-lg text-neutral-500">499&nbsp;€</s>
            <span className="text-sm text-neutral-300">les 7 premiers jours</span>
          </p>
        )}
        <p className="mb-3 text-sm text-neutral-200">
          {gone
            ? `${trial === 'finie' ? TRIAL_OVER + ' ' : ''}${base.name} : ${base.price}\u00a0€/mois. Sans engagement.${target.id !== 'idees' ? ` Cette fonction est incluse dans ${target.name}.` : ''}`
            : `Tout Empire pendant 7 jours, puis ${base.name} à ${base.price}\u00a0€/mois. Sans engagement.`}
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={pay}
          className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-empire px-5 text-base font-bold text-black hover:brightness-110 disabled:opacity-70"
        >
          {gone ? 'Choisir ' + base.name + ' à ' + base.price + '\u00a0€' : 'Débloquer pour ' + base.price + '\u00a0€'}{' '}
          {busy ? <Loader2 size={17} className="animate-spin" /> : <ArrowRight size={17} />}
        </button>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-400">
            {error}
          </p>
        )}
        <a
          href={'#tarif-' + target.id}
          className="mt-1 inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-empire hover:underline"
        >
          {target.id === 'idees'
            ? 'Voir ce qui est inclus'
            : gone
              ? 'Voir l’offre ' + target.name
              : 'Pour garder cette fonction après 7 jours · ' + target.name}{' '}
          <ArrowRight size={13} />
        </a>
      </div>
    </section>
  )
}
