import Image from 'next/image'

/**
 * L'équipe et les prénoms, dictés par Kevin le 23 décembre 2026. Les visages sont des personnages dessinés,
 * sauf Marc, dessiné d'après sa photo publique (public/founders/marc.jpg).
 */
const TEAM = [
  { name: 'Manon', img: 'manon', fr: 'Chef de projet', en: 'Project manager' },
  { name: 'Pierre', img: 'pierre', fr: 'Content strategist', en: 'Content strategist' },
  { name: 'Lucas', img: 'lucas', fr: 'Monteur vidéo', en: 'Video editor' },
  { name: 'Adrien', img: 'adrien', fr: 'Assistant monteur', en: 'Assistant editor' },
  { name: 'Enzo', img: 'enzo', fr: 'Développeur', en: 'Developer' },
  { name: 'Marc', img: 'marc', fr: 'Responsable des affiliations', en: 'Affiliate manager' },
]

export default function TeamSection({ fr }: { fr: boolean }) {
  return (
    <section className="mt-24 md:mt-36" aria-labelledby="equipe">
      <h2 id="equipe" className="text-balance text-3xl font-bold leading-[1.1] tracking-tight md:text-[42px]">{fr ? 'L’équipe derrière Empire' : 'The team behind Empire'}</h2>
      <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-7 md:mt-12 md:grid-cols-3 md:gap-x-5 md:gap-y-10">
        {TEAM.map((m) => (
          <li key={m.name}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-[#071a33]">
              <Image src={`/mission/${m.img}.webp`} alt="" fill sizes="(max-width: 768px) 50vw, 360px" className="object-cover" />
            </div>
            <p className="mt-3 text-[15px] font-semibold leading-snug md:mt-4 md:text-lg">{m.name}</p>
            <p className="text-sm text-neutral-400">{fr ? m.fr : m.en}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
