import Image from 'next/image'

/** L'équipe, dictée par Kevin le 23 décembre 2026 : des dessins de leur métier, pas de photos ni de visages inventés. Un nom seulement quand il l'a donné. */
const TEAM: readonly { img: string; name?: string; fr: string; en: string }[] = [
  { img: 'projet', name: 'Manon', fr: 'Chef de projet', en: 'Project manager' },
  { img: 'strategie', fr: 'Content strategist', en: 'Content strategist' },
  { img: 'montage', fr: 'Monteur vidéo', en: 'Video editor' },
  { img: 'assistant', fr: 'Assistant monteur', en: 'Assistant editor' },
  { img: 'dev', fr: 'Développeur', en: 'Developer' },
  { img: 'affiliation', fr: 'Responsable des affiliations', en: 'Affiliate manager' },
]

export default function TeamSection({ fr }: { fr: boolean }) {
  return (
    <section className="mt-24 md:mt-36" aria-labelledby="equipe">
      <h2 id="equipe" className="text-balance text-3xl font-bold leading-[1.1] tracking-tight md:text-[42px]">{fr ? 'L’équipe derrière Empire' : 'The team behind Empire'}</h2>
      <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-7 md:mt-12 md:grid-cols-3 md:gap-x-5 md:gap-y-10">
        {TEAM.map((m) => {
          const role = fr ? m.fr : m.en
          return (
            <li key={m.img}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-[#071a33]">
                <Image src={`/mission/${m.img}.webp`} alt="" fill sizes="(max-width: 768px) 50vw, 360px" className="object-cover" />
              </div>
              <p className="mt-3 text-[15px] font-semibold leading-snug md:mt-4 md:text-lg">{m.name ?? role}</p>
              {m.name && <p className="text-sm text-neutral-400">{role}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
