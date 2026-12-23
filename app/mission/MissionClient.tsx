'use client'

import Image from 'next/image'
import OnboardingLink from '@/components/OnboardingLink'
import { CTA_PRIMARY, CTA_SECONDARY, CtaPair } from '@/components/ui/cta'
import { useLanguage } from '@/contexts/LanguageContext'
import TeamSection from './TeamSection'

export default function MissionClient() {
  const { t, lang } = useLanguage()
  const fr = lang === 'fr'
  const founder = t.founder

  return (
    <main className="min-h-screen bg-black pb-24 pt-28 text-white md:pt-32">
      <article className="mx-auto max-w-2xl px-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-empire">
          {fr ? 'Ma mission' : 'My mission'}
        </p>
        <h1 className="mt-3 text-balance text-3xl font-bold leading-tight tracking-tight md:text-5xl">
          {founder.storyTitle}
        </h1>

        <div className="mt-8 flex items-center gap-4">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-empire/40">
            <Image src="/founders/kevin.jpg" alt="Kevin Dufraisse" fill sizes="56px" className="object-cover" />
          </div>
          <div>
            <p className="text-[15px] font-semibold">Kevin Dufraisse</p>
            <p className="text-[13px] text-neutral-500">{fr ? 'Fondateur d’Empire Internet' : 'Founder of Empire Internet'}</p>
          </div>
        </div>

        <div className="mt-10 space-y-6 text-[17px] leading-relaxed text-neutral-300">
          {founder.story.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <p className="mt-10 border-l-2 border-empire pl-4 text-lg font-semibold text-white">
          {founder.storyTagline}
        </p>

        <TeamSection fr={fr} />

        <CtaPair
          fr={fr}
          demoFirst
          className="mt-12 !mx-0"
          primary={
            <a href="/join-us" className={CTA_PRIMARY}>
              {fr ? 'Réserver ma démo' : 'Book my demo'}
            </a>
          }
          secondary={
            <OnboardingLink className={CTA_SECONDARY}>
              {fr ? 'Analyser mon compte' : 'Analyze my account'}
            </OnboardingLink>
          }
        />
      </article>
    </main>
  )
}
