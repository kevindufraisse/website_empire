'use client'

import { useState } from 'react'
import { Terminal } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import FeatureLPShell, { FeatureGateButton } from '@/components/FeatureLPShell'

const TOOLS = [
  { name: 'empire_list_content', fr: 'Calendrier des contenus', en: 'Content calendar' },
  { name: 'empire_write_post', fr: 'Écrire un post LinkedIn', en: 'Write a LinkedIn post' },
  { name: 'empire_schedule', fr: 'Programmer une publication', en: 'Schedule a post' },
  { name: 'empire_leads', fr: 'Voir les leads', en: 'View leads' },
  { name: 'empire_clone_video', fr: 'Cloner un Reel', en: 'Clone a Reel' },
] as const

const PROMPT_FR =
  'Montre-moi mes 5 prochains contenus à publier, puis écris un post LinkedIn sur Atomic Habits dans mon ton.'
const PROMPT_EN =
  'Show my next 5 scheduled posts, then write a LinkedIn post about Atomic Habits in my voice.'

export default function McpClient() {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const [ran, setRan] = useState(false)

  return (
    <FeatureLPShell
      source="mcp"
      eyebrowFr="MCP"
      eyebrowEn="MCP"
      titleFr="Demandez à Claude : « programme mes 5 prochains posts »."
      titleEn="Ask Claude: “schedule my next 5 posts.”"
      subtitleFr="Calendrier, posts LinkedIn, clonage Reel, leads : les outils MCP Empire. Simulez un prompt. Pour brancher votre vraie clé API : inscription."
      subtitleEn="Calendar, LinkedIn posts, Reel clone, leads: Empire MCP tools. Simulate a prompt. To wire your real API key: sign up."
      gateTitleFr="Connecter mon workspace MCP"
      gateTitleEn="Connect my MCP workspace"
      gateCtaFr="S’inscrire pour connecter le MCP"
      gateCtaEn="Sign up to connect MCP"
    >
      <div className="rounded-2xl border border-white/10 bg-[#0c0c0e] p-4 sm:p-6">
        <div className="mx-auto grid max-w-3xl gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-neutral-500">
              {fr ? 'Outils Empire MCP' : 'Empire MCP tools'}
            </p>
            <ul className="space-y-1.5">
              {TOOLS.map((t) => (
                <li
                  key={t.name}
                  className="rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5"
                >
                  <p className="font-mono text-[12px] text-empire">{t.name}</p>
                  <p className="mt-0.5 text-xs text-neutral-400">{fr ? t.fr : t.en}</p>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-neutral-500">
              {fr ? 'Prompt d’exemple' : 'Sample prompt'}
            </p>
            <div className="rounded-2xl border border-white/10 bg-[#111214] p-4">
              <div className="mb-3 flex items-center gap-2 text-neutral-400">
                <Terminal className="h-4 w-4" />
                <span className="text-xs font-medium">Claude · Cursor</span>
              </div>
              <p className="text-sm leading-relaxed text-neutral-200">
                {fr ? PROMPT_FR : PROMPT_EN}
              </p>
              <button
                type="button"
                onClick={() => setRan(true)}
                className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-empire/50 hover:text-empire"
              >
                {fr ? 'Simuler la réponse' : 'Simulate the reply'}
              </button>
              {ran && (
                <div className="mt-4 space-y-2 rounded-xl border border-empire/25 bg-empire/5 p-3 text-sm text-neutral-200">
                  <p className="font-semibold text-empire">
                    {fr ? 'Aperçu (démo)' : 'Preview (demo)'}
                  </p>
                  <p>
                    {fr
                      ? '5 contenus trouvés cette semaine. Post LinkedIn rédigé dans votre ton. Prêt à programmer.'
                      : '5 posts found this week. LinkedIn draft written in your voice. Ready to schedule.'}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {fr
                      ? 'Pour exécuter sur votre vrai workspace : connectez le MCP.'
                      : 'To run on your real workspace: connect MCP.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-center">
          <FeatureGateButton
            source="mcp"
            labelFr="Connecter mon MCP"
            labelEn="Connect my MCP"
          />
        </div>
      </div>
    </FeatureLPShell>
  )
}
