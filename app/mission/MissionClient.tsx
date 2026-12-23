'use client'

import Image from 'next/image'
import OnboardingLink from '@/components/OnboardingLink'
import { CTA_PRIMARY, CTA_SECONDARY } from '@/components/ui/cta'
import { useLanguage } from '@/contexts/LanguageContext'
import TeamSection from './TeamSection'

/**
 * La mission, dictée par Kevin le 23 décembre 2026. The Family : ses mots de la page vidéo (vslScript.tsx).
 * Le classement est celui du certificat Favikon (public/community/kevin-favikon.webp) : 55ᵉ, pas « top 50 ».
 * Les vues : « plus de 100 millions, ça fait 4 ans que je travaille sur ça » (Kevin, 23 décembre 2026). Son chiffre :
 * son compte Empire n'en compte que 2,9 M, sur environ 90 jours et presque sans LinkedIn.
 * Les dessins (public/mission) reprennent le style BD de public/app-illustrations. Kevin : sa vraie photo d'un côté, la BD de l'autre.
 */
const COPY = {
  fr: {
    eyebrow: 'Notre mission',
    title: 'Un bon produit que personne ne voit ne se vend pas.',
    lead: 'On aide ceux qui ont un bon produit ou de vraies compétences à être vus partout, en quelques minutes par semaine. Sans devenir influenceur. Sans forcément montrer leur visage.',
    blocks: [
      {
        title: 'Ce que j’ai vu en accélérateur',
        text: [
          'J’ai travaillé dans le plus grand accélérateur de start-up d’Europe (The Family).',
          'J’y ai vu la même chose se répéter. Un projet devenait visible, on le reconnaissait, puis on lui faisait confiance.',
          'Ce n’était pas forcément le meilleur produit.',
          'Regarde la cigarette. On ne commence pas parce que c’est bon. On commence parce que des gens fument autour de nous.',
        ],
      },
      {
        title: 'Pourquoi c’est urgent avec l’IA',
        text: [
          'Aujourd’hui, tout le monde peut demander à une IA ce que tu sais. Tes connaissances ne suffisent plus à te faire choisir.',
        ],
      },
    ],
    quote: 'Plus personne ne va acheter pour ce que tu sais, mais pour ce que tu es.',
    empireTitle: 'Ce que fait Empire',
    empire: 'Tu donnes ton avis. Empire le met dans des formats qui se regardent et le publie sur tes réseaux, pour attirer des clients et des opportunités.',
    kevinRole: 'Fondateur d’Empire Internet',
    kevin: 'Le contenu m’a permis de trouver ma liberté et de vendre mes produits. Je veux que tu puisses faire pareil.',
    figures: [
      ['+ 3 M€', 'générés en ligne'],
      ['+ 100 M', 'de vues en 4 ans'],
      ['N° 1', 'en France en growth et lead gen'],
      ['55ᵉ', 'créateur LinkedIn en France'],
    ],
    source: 'Voir le classement Favikon, février 2025',
    analyze: 'Analyser mon compte',
    pricing: 'Voir les tarifs',
  },
  en: {
    eyebrow: 'Our mission',
    title: 'A good product nobody sees doesn’t sell.',
    lead: 'We help people with a good product or real skills get seen everywhere, in a few minutes a week. Without becoming an influencer. Without having to show their face.',
    blocks: [
      {
        title: 'What I saw inside an accelerator',
        text: [
          'I worked at the largest startup accelerator in Europe (The Family).',
          'I saw the same thing happen again and again. A project became visible, people recognized it, then they trusted it.',
          'It wasn’t always the best product.',
          'Look at cigarettes. Nobody starts because they taste good. People start because others around them smoke.',
        ],
      },
      {
        title: 'Why it’s urgent with AI',
        text: ['Today, anyone can ask an AI what you know. Your knowledge is no longer enough to get you chosen.'],
      },
    ],
    quote: 'Nobody will buy for what you know anymore, but for who you are.',
    empireTitle: 'What Empire does',
    empire: 'You share your opinion. Empire turns it into formats people watch and publishes it on your networks, to attract clients and opportunities.',
    kevinRole: 'Founder of Empire Internet',
    kevin: 'Content let me find my freedom and sell my products. I want you to be able to do the same.',
    figures: [
      ['€3M+', 'generated online'],
      ['100M+', 'views in 4 years'],
      ['#1', 'in France for growth and lead gen'],
      ['#55', 'LinkedIn creator in France'],
    ],
    source: 'See the Favikon ranking, February 2025',
    analyze: 'Analyze my account',
    pricing: 'See pricing',
  },
} as const

const H2 = 'text-balance text-3xl font-bold leading-[1.1] tracking-tight text-white md:text-[42px]'
const BODY = 'text-pretty text-[17px] leading-relaxed text-neutral-300 md:text-lg'
const FRAME = 'relative overflow-hidden rounded-3xl border border-white/10 bg-[#071a33]'

export default function MissionClient() {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const c = COPY[fr ? 'fr' : 'en']
  const [family, ai] = c.blocks

  return (
    <main className="min-h-screen bg-black pb-24 pt-28 text-white md:pb-32 md:pt-36">
      <div className="mx-auto max-w-6xl px-5">
        <header className="grid gap-6 md:grid-cols-[1.35fr_1fr] md:items-end md:gap-14">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-empire">{c.eyebrow}</p>
            <h1 className="mt-4 text-balance text-[42px] font-bold leading-[1.04] tracking-tight md:text-6xl lg:text-7xl">{c.title}</h1>
          </div>
          <p className="text-pretty text-lg leading-relaxed text-neutral-300">{c.lead}</p>
        </header>
        <div className={`${FRAME} mt-10 aspect-video md:mt-14 md:aspect-[2/1]`}>
          <Image src="/mission/atelier.webp" alt="" fill priority sizes="(max-width: 1152px) 100vw, 1112px" className="object-cover object-bottom" />
        </div>

        <section className="mt-24 grid items-center gap-8 md:mt-36 md:grid-cols-2 md:gap-16">
          <div>
            <h2 className={H2}>{family.title}</h2>
            <div className={`mt-6 space-y-4 ${BODY}`}>{family.text.map((p) => <p key={p}>{p}</p>)}</div>
          </div>
          <div className={`${FRAME} aspect-[4/3]`}>
            <Image src="/mission/scene.webp" alt="" fill sizes="(max-width: 768px) 100vw, 540px" className="object-cover" />
          </div>
        </section>

        <section className="mt-24 grid items-center gap-8 md:mt-36 md:grid-cols-2 md:gap-16">
          <div className={`${FRAME} order-2 aspect-[4/3] md:order-1`}>
            <Image src="/mission/robots.webp" alt="" fill sizes="(max-width: 768px) 100vw, 540px" className="object-cover" />
          </div>
          <div className="order-1 md:order-2">
            <h2 className={H2}>{ai.title}</h2>
            <div className={`mt-6 space-y-4 ${BODY}`}>{ai.text.map((p) => <p key={p}>{p}</p>)}</div>
          </div>
        </section>

        <blockquote className="mx-auto mt-24 max-w-4xl text-balance text-center text-[34px] font-bold leading-[1.12] tracking-tight md:mt-36 md:text-6xl">{c.quote}</blockquote>

        <section className="mx-auto mt-24 max-w-2xl text-center md:mt-32">
          <h2 className={H2}>{c.empireTitle}</h2>
          <p className={`mt-6 ${BODY}`}>{c.empire}</p>
        </section>

        <section className="mt-24 grid overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02] md:mt-36 md:grid-cols-[0.8fr_1.2fr]">
          <div className="relative aspect-square md:aspect-auto md:min-h-[440px]">
            <Image src="/mission/kevin-bd.webp" alt="Kevin Dufraisse" fill sizes="(max-width: 768px) 100vw, 440px" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center p-6 md:p-12">
            <p className="text-pretty text-xl font-medium leading-snug md:text-2xl">{c.kevin}</p>
            <p className="mt-5 font-semibold">Kevin Dufraisse</p>
            <p className="text-sm text-neutral-400">{c.kevinRole}</p>
            <dl className="mt-8 grid grid-cols-2 gap-x-5 gap-y-7 border-t border-white/10 pt-8">
              {c.figures.map(([n, label]) => (
                <div key={n} className="flex flex-col-reverse justify-end">
                  <dt className="mt-1 text-[13px] leading-snug text-neutral-400 md:text-sm">{label}</dt>
                  <dd className="whitespace-nowrap text-3xl font-bold tracking-tight tabular-nums text-empire md:text-4xl">{n}</dd>
                </div>
              ))}
            </dl>
            <a href="/community/kevin-favikon.webp" target="_blank" rel="noreferrer" className="mt-7 self-start text-[13px] text-neutral-400 underline underline-offset-4 hover:text-white">{c.source}</a>
          </div>
        </section>

        <TeamSection fr={fr} />

        <div className="mx-auto mt-20 flex max-w-2xl flex-col gap-3 sm:flex-row md:mt-28">
          <OnboardingLink className={CTA_PRIMARY}>{c.analyze}</OnboardingLink>
          <a href="/tarifs" className={CTA_SECONDARY}>{c.pricing}</a>
        </div>
      </div>
    </main>
  )
}
