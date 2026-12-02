'use client'

import { useState } from 'react'
import {
  CalendarClock,
  Link2,
  MessageCircle,
  MessageSquarePlus,
  Plug,
  UserPlus,
} from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import FeatureLPShell, { FeatureGateButton } from '@/components/FeatureLPShell'

type Tool = 'welcome' | 'deeplink' | 'comment' | 'sales' | 'mcp'

const TOOLS: { id: Tool; fr: string; en: string; icon: typeof MessageCircle }[] = [
  { id: 'welcome', fr: 'DM nouveaux abonnés', en: 'New follower DM', icon: UserPlus },
  { id: 'deeplink', fr: 'Lien tracké', en: 'Tracked link', icon: Link2 },
  { id: 'comment', fr: 'Commentaire auto', en: 'Auto comment', icon: MessageSquarePlus },
  { id: 'sales', fr: 'Ventes programmées', en: 'Scheduled sales', icon: CalendarClock },
  { id: 'mcp', fr: 'Via MCP / Claude', en: 'Via MCP / Claude', icon: Plug },
]

export default function VenteClient() {
  const { lang } = useLanguage()
  const fr = lang === 'fr'
  const [tool, setTool] = useState<Tool>('welcome')
  const [welcomeText, setWelcomeText] = useState(
    'Salut ! Merci de t’être abonné·e. Tu veux le guide gratuit ? Réponds GUIDE.',
  )
  const [keyword, setKeyword] = useState('GUIDE')
  const [reply, setReply] = useState('Je t’envoie le lien en DM 👇')

  return (
    <FeatureLPShell
      source="vente"
      eyebrowFr="Vente"
      eyebrowEn="Sales"
      titleFr="Dites bonjour aux nouveaux abonnés. Capturez le lead. Vendez."
      titleEn="Greet new followers. Capture the lead. Sell."
      subtitleFr="DM de bienvenue, mot-clé → commentaire auto, deeplink tracké, séquence de vente, pilotage MCP. Configurez l’aperçu. Pour l’activer sur Instagram : inscription."
      subtitleEn="Welcome DM, keyword → auto comment, tracked deeplink, sales sequence, MCP control. Configure the preview. To activate on Instagram: sign up."
      gateTitleFr="Activer ça sur mon Instagram"
      gateTitleEn="Turn this on for my Instagram"
      gateBodyFr="L’aperçu est libre. Brancher le compte, envoyer les DMs et tracker les clics demande un compte Empire."
      gateBodyEn="Preview is free. Connecting the account, sending DMs and tracking clicks needs an Empire account."
      gateCtaFr="S’inscrire pour activer"
      gateCtaEn="Sign up to activate"
    >
      <div className="rounded-2xl border border-white/10 bg-[#0c0c0e] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {TOOLS.map((t) => {
            const selected = t.id === tool
            const Icon = t.icon
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTool(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                  selected
                    ? 'bg-empire text-black'
                    : 'border border-white/15 text-neutral-300 hover:border-white/30'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {fr ? t.fr : t.en}
              </button>
            )
          })}
        </div>

        <div className="mx-auto mt-6 max-w-md">
          {tool === 'welcome' && (
            <div className="rounded-2xl border border-white/10 bg-[#111214] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                {fr ? 'Message auto aux nouveaux abonnés' : 'Auto message to new followers'}
              </p>
              <textarea
                value={welcomeText}
                onChange={(e) => setWelcomeText(e.target.value)}
                rows={4}
                className="mt-3 w-full resize-none rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-empire/50"
              />
              <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <MessageCircle className="h-3.5 w-3.5 text-empire" />
                  <p className="text-[11px] text-neutral-500">
                    {fr ? 'Aperçu Instagram DM · @nouveau_abonne' : 'Instagram DM preview · @new_follower'}
                  </p>
                </div>
                <p className="text-sm text-neutral-200">{welcomeText}</p>
              </div>
              <p className="mt-3 text-xs text-neutral-500">
                {fr
                  ? 'Aussi pilotable via MCP (Claude / Cursor) une fois le compte connecté.'
                  : 'Also controllable via MCP (Claude / Cursor) once the account is connected.'}
              </p>
            </div>
          )}

          {tool === 'deeplink' && (
            <div className="rounded-2xl border border-white/10 bg-[#111214] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                {fr ? 'Créer un lien tracké (deeplink)' : 'Create a tracked link (deeplink)'}
              </p>
              <div className="mt-3 space-y-2">
                <input
                  readOnly
                  value={fr ? 'Mon offre Coaching' : 'My Coaching offer'}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white"
                />
                <input
                  readOnly
                  value="https://cal.com/kevin/..."
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-neutral-400"
                />
                <div className="rounded-xl border border-empire/30 bg-empire/10 px-3 py-2.5">
                  <p className="text-[11px] text-empire">empire.to/kevin/offre</p>
                  <p className="mt-1 text-xs text-neutral-400">
                    {fr
                      ? '12 clics · 3 leads · 1 call booké (démo)'
                      : '12 clicks · 3 leads · 1 call booked (demo)'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {tool === 'comment' && (
            <div className="rounded-2xl border border-white/10 bg-[#111214] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                {fr ? 'Quelqu’un commente le mot-clé → DM auto' : 'Someone comments the keyword → auto DM'}
              </p>
              <div className="mt-3 grid gap-2">
                <label className="text-[11px] text-neutral-500">{fr ? 'Mot-clé' : 'Keyword'}</label>
                <input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm font-semibold text-empire outline-none focus:border-empire/50"
                />
                <label className="mt-1 text-[11px] text-neutral-500">{fr ? 'Réponse' : 'Reply'}</label>
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  className="rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-empire/50"
                />
              </div>
              <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-neutral-300">
                <p>
                  <span className="text-neutral-500">@prospect :</span>{' '}
                  <span className="font-semibold text-empire">{keyword || '…'}</span>
                </p>
                <p className="mt-2">
                  <span className="text-neutral-500">{fr ? 'Vous (auto) :' : 'You (auto):'}</span>{' '}
                  {reply}
                </p>
              </div>
            </div>
          )}

          {tool === 'sales' && (
            <div className="rounded-2xl border border-white/10 bg-[#111214] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                {fr ? 'Séquence de vente automatique' : 'Automatic sales sequence'}
              </p>
              <ol className="mt-3 space-y-2">
                {[
                  fr ? 'J0 · DM de bienvenue + mot-clé GUIDE' : 'D0 · Welcome DM + GUIDE keyword',
                  fr ? 'J2 · Lien tracké + preuve sociale' : 'D2 · Tracked link + social proof',
                  fr ? 'J5 · Relance douce' : 'D5 · Soft follow-up',
                  fr ? 'J8 · Dernière ouverture (places)' : 'D8 · Last opening (spots)',
                ].map((step, i) => (
                  <li
                    key={step}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-neutral-200"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-empire/15 text-[11px] font-bold text-empire">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {tool === 'mcp' && (
            <div className="rounded-2xl border border-white/10 bg-[#111214] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                {fr ? 'Piloter la vente depuis Claude / Cursor' : 'Run sales from Claude / Cursor'}
              </p>
              <div className="mt-3 rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-[12px] leading-relaxed text-neutral-300">
                <p className="text-empire">empire_welcome_sync</p>
                <p className="mt-2 text-neutral-400">
                  {fr
                    ? '→ Envoie le DM de bienvenue aux nouveaux abonnés Instagram'
                    : '→ Sends the welcome DM to new Instagram followers'}
                </p>
                <p className="mt-3 text-empire">empire_create_link</p>
                <p className="mt-2 text-neutral-400">
                  {fr ? '→ Crée un deeplink tracké vers votre offre' : '→ Creates a tracked deeplink to your offer'}
                </p>
              </div>
              <p className="mt-3 text-xs text-neutral-500">
                {fr
                  ? 'Connectez le MCP après inscription pour lancer ces actions sans ouvrir l’app.'
                  : 'Connect MCP after sign-up to run these without opening the app.'}
              </p>
            </div>
          )}

          <div className="mt-6 flex justify-center">
            <FeatureGateButton
              source="vente"
              labelFr="S’inscrire pour activer"
              labelEn="Sign up to activate"
            />
          </div>
        </div>
      </div>
    </FeatureLPShell>
  )
}
