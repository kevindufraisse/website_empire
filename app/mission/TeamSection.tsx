import Image from 'next/image'

type Member = { name: string; role: { fr: string; en: string }; photo: string }

/** L'équipe, avec de vraies personnes seulement : nom, rôle et photo donnés par Kevin. */
const TEAM: readonly Member[] = [
  { name: 'Kevin Dufraisse', role: { fr: 'Fondateur', en: 'Founder' }, photo: '/founders/kevin.jpg' },
]

/** En développement, trois places vides montrent la grille. En ligne, le bloc n'apparaît qu'à partir de deux personnes. */
const EMPTY = process.env.NODE_ENV === 'development' && TEAM.length < 2 ? 3 : 0

export default function TeamSection({ fr }: { fr: boolean }) {
  if (TEAM.length + EMPTY < 2) return null
  return (
    <section className="mt-16 border-t border-white/10 pt-12" aria-labelledby="equipe">
      <h2 id="equipe" className="text-2xl font-bold tracking-tight md:text-3xl">{fr ? 'L’équipe' : 'The team'}</h2>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
        {TEAM.map((m) => (
          <li key={m.name}>
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-neutral-900">
              <Image src={m.photo} alt={m.name} fill sizes="(min-width: 640px) 150px, 45vw" className="object-cover" />
            </div>
            <p className="mt-3 text-[15px] font-semibold leading-snug">{m.name}</p>
            <p className="mt-0.5 text-[13px] text-neutral-400">{m.role[fr ? 'fr' : 'en']}</p>
          </li>
        ))}
        {Array.from({ length: EMPTY }, (_, i) => (
          <li key={i}>
            <div className="grid aspect-square place-items-center rounded-2xl border border-dashed border-white/25 text-[13px] text-neutral-500">Photo</div>
            <p className="mt-3 text-[15px] font-semibold leading-snug text-neutral-500">Prénom Nom</p>
            <p className="mt-0.5 text-[13px] text-neutral-500">Rôle</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
