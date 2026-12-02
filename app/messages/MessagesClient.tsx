'use client'

import { useState } from 'react'
import { Film, Globe2, Lightbulb, Search } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import FeatureLPShell, { FeatureGateButton } from '@/components/FeatureLPShell'

type Tab = 'share' | 'spy'

const VIRAL_HITS = [
  { creator: '@hormozi', hook: 'The offer is the product', views: '2,4 M', niche: 'Business' },
  { creator: '@aliabdaal', hook: 'How I work 4 hours a day', views: '890 K', niche: 'Productivité' },
  { creator: '@dankoe', hook: 'Build in public or die', views: '410 K', niche: 'Créateurs' },
  { creator: '@justinwelsh', hook: 'One-person business stack', views: '1,1 M', niche: 'Solopreneur' },
] as const

export default function MessagesClient() {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const [tab, setTab] = useState<Tab>('share')
  const [input, setInput] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [niche, setNiche] = useState(fr ? 'business / productivité' : 'business / productivity')
  const [spied, setSpied] = useState(false)

  const looksLikeReel =
    /instagram\.com\/reel|tiktok\.com|youtube\.com\/shorts|vt\.tiktok/i.test(input.trim())

  const onShare = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return
    setSubmitted(true)
  }

  return (
    <FeatureLPShell
      source="messages"
      eyebrowFr="Messages"
      eyebrowEn="Messages"
      titleFr="Collez un Reel ou une idée. Empire fait le reste."
      titleEn="Paste a Reel or an idea. Empire does the rest."
      subtitleFr="Partagez un lien viral ou une idée brute. Ou espionnez ce qui marche dans votre niche. L’aperçu est libre. Pour enregistrer et produire pour de vrai : inscription."
      subtitleEn="Share a viral link or a raw idea. Or spy what works in your niche. Preview is free. To save and produce for real: sign up."
      gateTitleFr="Continuer avec un compte Empire"
      gateTitleEn="Continue with an Empire account"
      gateBodyFr="Pour enregistrer cette idée, connecter WhatsApp, ou cloner le Reel sur vos réseaux."
      gateBodyEn="To save this idea, connect WhatsApp, or clone the Reel on your networks."
      gateCtaFr="S’inscrire pour continuer"
      gateCtaEn="Sign up to continue"
    >
      <div className="rounded-2xl border border-white/10 bg-[#0c0c0e] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setTab('share')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
              tab === 'share'
                ? 'bg-empire text-black'
                : 'border border-white/15 text-neutral-300 hover:border-white/30'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            {fr ? 'Partager un Reel / une idée' : 'Share a Reel / idea'}
          </button>
          <button
            type="button"
            onClick={() => setTab('spy')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
              tab === 'spy'
                ? 'bg-empire text-black'
                : 'border border-white/15 text-neutral-300 hover:border-white/30'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            {fr ? 'Espionner ma niche' : 'Spy my niche'}
          </button>
        </div>

        {tab === 'share' ? (
          <div className="mx-auto mt-6 max-w-xl">
            <form onSubmit={onShare} className="space-y-3">
              <label htmlFor="share-input" className="block text-sm font-medium text-neutral-300">
                {fr
                  ? 'Collez un lien Reel, ou écrivez votre idée'
                  : 'Paste a Reel link, or write your idea'}
              </label>
              <textarea
                id="share-input"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  setSubmitted(false)
                }}
                rows={3}
                placeholder={
                  fr
                    ? 'https://www.instagram.com/reel/…\nou « Mon livre préféré c’est Atomic Habits »'
                    : 'https://www.instagram.com/reel/…\nor “My favorite book is Atomic Habits”'
                }
                className="w-full resize-none rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-neutral-600 outline-none focus:border-empire/50"
              />
              <button
                type="submit"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-empire px-5 text-sm font-semibold text-black transition hover:brightness-110 sm:w-auto"
              >
                {fr ? 'Voir ce qu’Empire en ferait' : 'See what Empire would do'}
              </button>
            </form>

            {submitted && (
              <div className="mt-5 rounded-2xl border border-empire/30 bg-empire/5 p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-empire/20 text-empire">
                    {looksLikeReel ? <Film className="h-4 w-4" /> : <Lightbulb className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white">
                      {looksLikeReel
                        ? fr
                          ? 'Reel détecté · Format proposé : Réaction'
                          : 'Reel detected · Suggested format: Reaction'
                        : fr
                          ? 'Idée reçue · Formats proposés : Flou → Net, Tier list, FAQ'
                          : 'Idea received · Suggested formats: Blur → Net, Tier list, FAQ'}
                    </p>
                    <p className="mt-1 truncate text-xs text-neutral-400">« {input.trim()} »</p>
                    <p className="mt-3 text-sm text-neutral-300">
                      {fr
                        ? 'Aperçu prêt. Pour enregistrer cette idée et la produire sur vos réseaux, créez un compte.'
                        : 'Preview ready. To save this idea and produce it on your networks, create an account.'}
                    </p>
                    <div className="mt-4">
                      <FeatureGateButton
                        source="messages"
                        labelFr="S’inscrire pour continuer"
                        labelEn="Sign up to continue"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mx-auto mt-6 max-w-xl">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setSpied(true)
              }}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                <input
                  value={niche}
                  onChange={(e) => {
                    setNiche(e.target.value)
                    setSpied(false)
                  }}
                  placeholder={fr ? 'Votre niche (ex. coaching business)' : 'Your niche (e.g. business coaching)'}
                  className="w-full rounded-xl border border-white/15 bg-black/40 py-2.5 pl-10 pr-3 text-sm text-white outline-none focus:border-empire/50"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-empire px-5 text-sm font-semibold text-black transition hover:brightness-110"
              >
                {fr ? 'Chercher ce qui est viral' : 'Find what’s viral'}
              </button>
            </form>

            {spied && (
              <div className="mt-5 space-y-2">
                <p className="text-xs text-neutral-500">
                  {fr
                    ? `Posts viraux récents · niche « ${niche} » (aperçu démo)`
                    : `Recent viral posts · niche “${niche}” (demo preview)`}
                </p>
                {VIRAL_HITS.map((hit) => (
                  <div
                    key={hit.creator}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-3"
                  >
                    <Globe2 className="h-4 w-4 shrink-0 text-empire" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{hit.hook}</p>
                      <p className="text-[11px] text-neutral-500">
                        {hit.creator} · {hit.views} {fr ? 'vues' : 'views'}
                      </p>
                    </div>
                    <FeatureGateButton
                      source="messages"
                      labelFr="Cloner"
                      labelEn="Clone"
                      className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg bg-empire px-3 text-xs font-semibold text-black transition hover:brightness-110"
                    />
                  </div>
                ))}
                <p className="pt-2 text-center text-xs text-neutral-500">
                  {fr
                    ? 'Voir la suite et cloner sur vos comptes : inscription.'
                    : 'See more and clone on your accounts: sign up.'}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </FeatureLPShell>
  )
}
