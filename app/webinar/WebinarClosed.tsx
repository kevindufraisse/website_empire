import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

/** Le webinar du 18 juin 2026 est passé : la page le dit et mène au live du lundi. */
export default function WebinarClosed() {
  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-black px-5 pb-20 pt-32 text-white">
      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-balance text-4xl font-extrabold tracking-tight md:text-5xl">Ce webinar est terminé</h1>
        <p className="mt-4 text-base text-neutral-300 md:text-lg">Il a eu lieu le 18 juin 2026. Les inscriptions sont fermées.</p>
        <p className="mt-2 text-base text-neutral-300 md:text-lg">Kevin est en direct chaque lundi à 14&nbsp;h.</p>
        <Link href="/postit" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-empire px-6 py-3.5 text-[15px] font-extrabold text-black transition hover:brightness-110">
          Voir le live du lundi <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </main>
  )
}
