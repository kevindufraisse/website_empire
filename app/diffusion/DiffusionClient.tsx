'use client'

import { useState } from 'react'
import { Globe2, RefreshCw, Check } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import FeatureLPShell, { FeatureGateButton } from '@/components/FeatureLPShell'
import { SocialIcons } from '@/components/ui/social-icons'

const DEMO_POSTS = [
  { id: 1, title: 'Atomic Habits en 5 points', network: 'instagram', views: '48 K' },
  { id: 2, title: 'Pourquoi vos vues plafonnent', network: 'linkedin', views: '12 K' },
  { id: 3, title: 'Tier list outils IA 2026', network: 'tiktok', views: '210 K' },
  { id: 4, title: '1 idée → 7 réseaux', network: 'youtube', views: '9,4 K' },
  { id: 5, title: 'DM de bienvenue qui convertit', network: 'instagram', views: '33 K' },
  { id: 6, title: 'Flou → Net : le format qui retient', network: 'instagram', views: '150 K' },
] as const

const NETWORKS = [
  { id: 'instagram', Icon: SocialIcons.instagram, label: 'Instagram' },
  { id: 'tiktok', Icon: SocialIcons.tiktok, label: 'TikTok' },
  { id: 'linkedin', Icon: SocialIcons.linkedin, label: 'LinkedIn' },
  { id: 'youtube', Icon: SocialIcons.youtube, label: 'YouTube' },
  { id: 'twitter', Icon: SocialIcons.twitter, label: 'X' },
  { id: 'threads', Icon: SocialIcons.threads, label: 'Threads' },
  { id: 'facebook', Icon: SocialIcons.facebook, label: 'Facebook' },
] as const

type Mode = 'repost' | 'watch'

export default function DiffusionClient() {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const [mode, setMode] = useState<Mode>('repost')
  const [selected, setSelected] = useState<number[]>([1, 3, 6])

  const toggle = (id: number) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  return (
    <FeatureLPShell
      source="diffusion"
      eyebrowFr="Diffusion"
      eyebrowEn="Distribution"
      titleFr="Republiez 30 posts. Surveillez vos concurrents. Diffusez partout."
      titleEn="Republish 30 posts. Watch competitors. Distribute everywhere."
      subtitleFr="Cochez les posts d’exemple, ou lancez le radar concurrents. Pour brancher Instagram / LinkedIn / TikTok et publier pour de vrai : inscription."
      subtitleEn="Tick sample posts, or launch the competitor radar. To connect Instagram / LinkedIn / TikTok and publish for real: sign up."
      gateTitleFr="Connecter mes réseaux pour publier"
      gateTitleEn="Connect my networks to publish"
      gateCtaFr="S’inscrire pour connecter"
      gateCtaEn="Sign up to connect"
    >
      <div className="rounded-2xl border border-white/10 bg-[#0c0c0e] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setMode('repost')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
              mode === 'repost'
                ? 'bg-empire text-black'
                : 'border border-white/15 text-neutral-300 hover:border-white/30'
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {fr ? 'Republier 30 posts' : 'Republish 30 posts'}
          </button>
          <button
            type="button"
            onClick={() => setMode('watch')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
              mode === 'watch'
                ? 'bg-empire text-black'
                : 'border border-white/15 text-neutral-300 hover:border-white/30'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            {fr ? 'Surveillance concurrents' : 'Competitor watch'}
          </button>
        </div>

        {mode === 'repost' ? (
          <div className="mx-auto mt-6 max-w-lg">
            <p className="mb-3 text-center text-xs text-neutral-500">
              {fr
                ? 'Sélectionnez des posts d’exemple, puis connectez vos comptes pour republier pour de vrai.'
                : 'Select sample posts, then connect accounts to republish for real.'}
            </p>
            <ul className="space-y-2">
              {DEMO_POSTS.map((post) => {
                const on = selected.includes(post.id)
                return (
                  <li key={post.id}>
                    <button
                      type="button"
                      onClick={() => toggle(post.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
                        on
                          ? 'border-empire/50 bg-empire/10'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          on ? 'border-empire bg-empire text-black' : 'border-white/25'
                        }`}
                      >
                        {on && <Check className="h-3 w-3" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-white">{post.title}</span>
                        <span className="text-[11px] text-neutral-500">
                          {post.network} · {post.views} {fr ? 'vues' : 'views'}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-center text-xs text-neutral-500">
              {selected.length} {fr ? 'sélectionnés · 24 autres dans l’app' : 'selected · 24 more in the app'}
            </p>
          </div>
        ) : (
          <div className="relative mx-auto mt-6 max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#0a0b10] px-4 py-10">
            {/* Globe-inspired competitor radar (inspired by Gump Super Search feel) */}
            <div className="relative mx-auto flex h-48 w-48 items-center justify-center">
              <span className="absolute inset-0 rounded-full border border-empire/20" />
              <span className="absolute inset-4 rounded-full border border-empire/15 animate-pulse" />
              <span className="absolute inset-10 rounded-full border border-white/10" />
              <Globe2 className="relative h-10 w-10 text-empire" />
              <span className="absolute left-[8%] top-[22%] rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-neutral-300">
                @hormozi
              </span>
              <span className="absolute right-[4%] top-[38%] rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-neutral-300">
                @aliabdaal
              </span>
              <span className="absolute bottom-[18%] left-[18%] rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-neutral-300">
                @dankoe
              </span>
            </div>
            <p className="mt-4 text-center text-sm text-neutral-300">
              {fr
                ? '3 Reels viraux détectés cette semaine chez vos concurrents suivis.'
                : '3 viral Reels detected this week from creators you follow.'}
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {NETWORKS.map(({ id, Icon, label }) => (
            <span
              key={id}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-neutral-400"
            >
              <span className="scale-75 origin-center">
                <Icon />
              </span>
              {label}
            </span>
          ))}
        </div>

        <div className="mt-6 flex justify-center">
          <FeatureGateButton
            source="diffusion"
            labelFr="S’inscrire pour connecter mes réseaux"
            labelEn="Sign up to connect my networks"
          />
        </div>
      </div>
    </FeatureLPShell>
  )
}
