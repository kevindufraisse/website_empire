import { ClipboardList, Clapperboard, Code2, Handshake, Lightbulb, Scissors, type LucideIcon } from 'lucide-react'

/** L'équipe, dictée par Kevin le 23 décembre 2026 : des icônes, pas de photos. Un nom seulement quand il l'a donné. */
const TEAM: readonly { icon: LucideIcon; name?: string; fr: string; en: string }[] = [
  { icon: ClipboardList, name: 'Manon', fr: 'Chef de projet', en: 'Project manager' },
  { icon: Lightbulb, fr: 'Content strategist', en: 'Content strategist' },
  { icon: Clapperboard, fr: 'Monteur vidéo', en: 'Video editor' },
  { icon: Scissors, fr: 'Assistant monteur', en: 'Assistant editor' },
  { icon: Code2, fr: 'Développeur', en: 'Developer' },
  { icon: Handshake, fr: 'Responsable des affiliations', en: 'Affiliate manager' },
]

export default function TeamSection({ fr }: { fr: boolean }) {
  return (
    <section className="mt-16" aria-labelledby="equipe">
      <h2 id="equipe" className="text-2xl font-bold tracking-tight md:text-3xl">{fr ? 'L’équipe derrière Empire' : 'The team behind Empire'}</h2>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {TEAM.map((m) => {
          const role = fr ? m.fr : m.en
          return (
            <li key={m.en} className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
              <m.icon aria-hidden className="h-6 w-6 text-empire" strokeWidth={1.75} />
              <p className="mt-6 text-[15px] font-semibold leading-snug text-white">{m.name ?? role}</p>
              {m.name && <p className="mt-0.5 text-sm text-neutral-400">{role}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
