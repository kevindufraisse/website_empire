import Image from 'next/image'
import { CTA_PRIMARY } from '@/components/ui/cta'

/**
 * L'annonce de l'Academy, demandée par Kevin le 23 décembre 2026 (« on recherche des head of content… qu'on forme et qu'on paye »).
 * La formation de l'Academy est payante : la dernière ligne le dit, sinon le bloc se lit comme une offre d'emploi.
 */
const COPY = {
  fr: {
    title: 'La prochaine place est peut-être pour toi',
    roles: ['Head of Content', 'Content strategist', 'Expert en viralité'],
    text: 'On te forme à l’Empire Academy. Ensuite, tu fais du contenu avec nous et tu es payé pour tes missions.',
    cta: 'Postuler à l’Academy',
    note: 'La formation est payante. Kevin lit chaque dossier.',
  },
  en: {
    title: 'The next seat may be yours',
    roles: ['Head of Content', 'Content strategist', 'Virality expert'],
    text: 'We train you at Empire Academy. Then you make content with us and get paid for your missions.',
    cta: 'Apply to the Academy',
    note: 'The training is paid by you. Kevin reads every application.',
  },
} as const

export default function JoinSection({ fr }: { fr: boolean }) {
  const c = COPY[fr ? 'fr' : 'en']
  return (
    <section className="mt-16 grid overflow-hidden rounded-3xl border border-white/10 bg-white/[0.02] md:mt-24 md:grid-cols-2" aria-labelledby="rejoindre">
      <div className="relative aspect-[4/3] bg-[#071a33]">
        <Image src="/mission/place-libre.webp" alt="" fill sizes="(max-width: 768px) 100vw, 556px" className="object-cover" />
      </div>
      <div className="flex flex-col justify-center p-6 md:p-10 lg:p-12">
        <h2 id="rejoindre" className="text-balance text-3xl font-bold leading-[1.1] tracking-tight md:text-4xl">{c.title}</h2>
        <ul className="mt-5 flex flex-wrap gap-2">
          {c.roles.map((r) => <li key={r} className="rounded-full border border-white/15 px-3 py-1.5 text-[13px] font-semibold text-neutral-200">{r}</li>)}
        </ul>
        <p className="mt-5 text-pretty text-[17px] leading-relaxed text-neutral-300">{c.text}</p>
        <a href="/academy" className={`${CTA_PRIMARY} mt-7`}>{c.cta}</a>
        <p className="mt-3 text-[13px] text-neutral-400">{c.note}</p>
      </div>
    </section>
  )
}
