'use client'

/**
 * Page /tarifs (Kevin, 17 décembre 2026) : les 3 offres du site, avec les mêmes lignes et les mêmes prix que le tunnel
 * (`app/maquette-v5/offers.ts`). Jamais de crédits sur la page.
 * Kevin, même jour : « pourquoi y a pas de paiement direct ? », « aucun témoignage », « pas clair les détails des
 * features, faut mettre des animations au rollover ». Donc : l'essai à 49 € (tout Empire 7 jours) en haut, chaque bouton
 * part sur le paiement Stripe de son offre, un avis client sous chaque bouton (Senja et études de cas, mot pour mot,
 * une personne différente par carte), et chaque ligne qui a son animation porte un bouton « Voir » (plus de survol depuis le 22 décembre).
 * L'ancienne page (Starter, Growth, Scale, consommation, essai gratuit) reste dans `TarifsClient.tsx`.
 */

import { useEffect, useRef, useState, type ComponentType } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Loader2, Lock, Play, X } from 'lucide-react'
import { CHANGES, OFFERS, savedEmail, type ClientsTier, type OfferId } from '../maquette-v5/offers'
import { OfferPrice, TRIAL_OVER, startOfferCheckout, useSeasonName, useTrialState } from '../maquette-v5/gates'
import { PROOFS } from '../maquette-v5/wow'
import { Phone, type SceneProps } from '../maquette-v5/phone'
import { CloneScene, CopyScene, LongScene } from '../maquette-v5/simple1'
import { ShootScene } from '../maquette-v5/simple2'
import { KeywordScene, LinkScene, MailScene, SalesScene, WelcomeScene } from '../maquette-v5/simple3'
import { ApiScene, CascadeFlowScene, ClippingScene, EndSubscribeScene, LiveScene, SendIdeasScene } from '../maquette-v5/simple4'
import { Showcase } from '../maquette-v5/showcase'
import { Distribution } from '../maquette-v5/distribution'
import { loadProfile, ProfileProvider } from '../maquette-v5/profile'
import { ProfileOffer } from './ProfileOffer'
import { ProfileScope, usePlan } from '../maquette-v5/profileAdvice'
import { ownPosts } from '../maquette-v5/ownPosts'
import { usePreview } from '../maquette-v5/previewSlots'
import { trackAmplitude } from '@/lib/amplitude'

const display = 'font-semibold tracking-[-0.045em] leading-[1.04]'
/** L'offre mise en avant, sans badge (aucun chiffre ne dit qu'elle est la plus choisie) : celle que le tunnel conseille par défaut. */
const FEATURED = 'vues'

/** Les animations de l'accueil, par ligne d'offre. Une ligne sans animation à elle montre seulement son détail. */
const STUDIOS = {
  'Ce qui marche dans ta niche': 'search',
  'Tes idées en formats viraux': 'formats',
  'Réaction automatique': 'autoreact',
} as const
const studioFor = (label: string) => STUDIOS[label as keyof typeof STUDIOS]
const SCENES: Record<string, ComponentType<SceneProps>> = {
  'Copier un reel viral': CopyScene,
  'Clone IA': CloneScene,
  'Repartage automatique': props => <Distribution {...props} kind="repost" />,
  'Reels d’essai automatiques': props => <Distribution {...props} kind="trial" />,
  'Shooting photo IA': ShootScene,
  'API Empire': ApiScene,
  'Message automatique aux abonnés': WelcomeScene,
  'Posts de vente automatiques': SalesScene,
  'Commentaire vers DM': KeywordScene,
  'Newsletter de vente': MailScene,
  'Montage de tes vidéos longues': LongScene,
  'Tes vidéos longues en formats viraux': LongScene,
  'Publication automatique': props => <Distribution {...props} kind="nets" />,
  'Liens suivis': LinkScene,
  'Envoie tes idées à Empire': SendIdeasScene,
  'Contenus en cascade': CascadeFlowScene,
  'Écran de fin « Abonne-toi »': EndSubscribeScene,
  'Repartage automatique par ton équipe': ClippingScene,
  'Live chaque semaine': LiveScene,
}

/** Un avis par offre, une personne différente à chaque fois, sur ce que l'offre apporte. */
const OFFER_PROOF: Record<OfferId, string> = { idees: 'vues', vues: 'partout', clients: 'clients' }
/** Sous les offres : d'autres clients, encore d'autres personnes. */
const MORE_PROOFS = ['linkedin', 'strategie', 'video']

type Feature = { label: string; desc: string }

function Proof({ k, className = '' }: { k: string; className?: string }) {
  const p = PROOFS[k]
  const [bad, setBad] = useState(false)
  if (!p) return null
  return (
    <figure className={`flex items-start gap-2.5 ${className}`}>
      {bad ? <span className="h-8 w-8 shrink-0 rounded-full bg-white/10" /> : <img src={p.photo} alt="" loading="lazy" onError={() => setBad(true)} className="h-8 w-8 shrink-0 rounded-full object-cover" />}
      <span className="min-w-0 text-[13px] leading-snug">
        <blockquote className="text-neutral-300">{p.story ? p.text : <>«&nbsp;{p.text}&nbsp;»</>}</blockquote>
        <figcaption className="mt-1 text-[12px] text-neutral-500">{p.name}{p.role ? `, ${p.role}` : ''}</figcaption>
      </span>
    </figure>
  )
}

/** L'animation d'une fonctionnalité, qui rejoue quand elle finit. */
function FeatureScene({ label, scale }: { label: string; scale: number }) {
  const Scene = SCENES[label]
  const [run, setRun] = useState(0)
  const t = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(t.current), [])
  const kind = studioFor(label)
  if (kind) return <Showcase kind={kind} />
  if (!Scene) return null
  return (
    <Phone scale={scale}>
      <motion.div key={run} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="absolute inset-0">
        <Scene play onDone={() => { t.current = window.setTimeout(() => setRun((r) => r + 1), 1800) }} />
      </motion.div>
    </Phone>
  )
}

/** Le détail d'une ligne : son animation, et ce qu'elle fait. */
function FeatureDetail({ f, scale }: { f: Feature; scale: number }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <FeatureScene label={f.label} scale={scale} />
      <div>
        <p className="text-[15px] font-semibold text-white">{f.label}</p>
        <p className="mt-0.5 text-[13px] text-neutral-400">{f.desc}</p>
      </div>
    </div>
  )
}

/**
 * Kevin, 22 décembre 2026 : « le rollover sur les animations des fonctionnalités c'est un peu trop… très compliqué de
 * regarder ce qui est quoi ». Plus rien ne s'ouvre au survol : chaque ligne qui a une animation porte un bouton
 * « Voir », qui ouvre la même fenêtre à la souris, au clavier et au toucher (Échap ferme, le focus revient au bouton).
 */
function useFeaturePreview() {
  const [open, setOpen] = useState<Feature | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const close = () => { setOpen(null); window.setTimeout(() => opener.current?.focus(), 0) }
  useEffect(() => {
    if (!open) return
    closeBtn.current?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); html.style.overflow = prev }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const show = (f: Feature) => (e: React.MouseEvent<HTMLElement>) => {
    opener.current = e.currentTarget
    setOpen(f)
    trackAmplitude('tarifs_feature_viewed', { feature: f.label, via: 'button' })
  }
  const layer = (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
          <motion.div role="dialog" aria-modal="true" aria-label={open.label} onClick={(e) => e.stopPropagation()} initial={{ y: 30 }} animate={{ y: 0 }} exit={{ y: 30 }}
            className="relative max-h-[98svh] w-full max-w-sm overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0d0d0e] p-6 sm:rounded-3xl">
            <button ref={closeBtn} type="button" aria-label="Fermer" onClick={close} className="absolute right-1 top-1 z-20 grid h-11 w-11 place-items-center rounded-full bg-black text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-empire"><X className="h-5 w-5" /></button>
            <FeatureDetail f={open} scale={Math.max(.38, Math.min(.8, (window.innerHeight - 170) / 625))} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
  return { show, layer }
}

/** Le bouton d'une ligne qui a son animation : visible, au clavier, nommé pour un lecteur d'écran. */
function SeeButton({ label, onClick }: { label: string; onClick: (e: React.MouseEvent<HTMLElement>) => void }) {
  return <button type="button" onClick={onClick} aria-label={`Voir l’animation : ${label}`}
    className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-white/15 px-2.5 text-[12px] font-semibold text-neutral-200 transition-colors hover:border-empire/60 hover:text-empire focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-empire">
    <Play className="h-3 w-3" aria-hidden /> Voir
  </button>
}

export default function TarifsOffres() {
  const [profile, setProfile] = useState<ReturnType<typeof loadProfile>>(null)
  useEffect(() => {
    const refresh = () => {
      const current = loadProfile()
      setProfile(current && !current.example && ['instagram','tiktok','linkedin','youtube'].includes(current.net) ? current : null)
    }
    refresh()
    window.addEventListener('pageshow', refresh)
    window.addEventListener('storage', refresh)
    return () => { window.removeEventListener('pageshow', refresh); window.removeEventListener('storage', refresh) }
  }, [])
  const table = <TarifsTable profile={profile}/>
  return <ProfileProvider profile={profile}><ProfileScope>{table}</ProfileScope></ProfileProvider>
}

function TarifsTable({profile}:{profile:ReturnType<typeof loadProfile>}) {
  const preview = usePreview()
  const plan = usePlan()?.plan
  const personalized = !!plan?.primary && ownPosts(profile).length > 0
  const [tier, setTier] = useState<ClientsTier>(499)
  const [paying, setPaying] = useState<OfferId | 'essai' | null>(null)
  const [err, setErr] = useState<{ id: OfferId | 'essai'; msg: string } | null>(null)
  const { show, layer } = useFeaturePreview()
  // Passé 48 heures après son email, 49 € ouvre Idées en vues seule : le bloc ne promet plus les 7 jours.
  const trial = useTrialState()
  const gone = trial !== 'ouverte'
  const season = useSeasonName()
  // Sans email gardé ici, on ne sait pas si son compte a plus de 48 heures : la page le dit avant le paiement.
  const [emailKnown, setEmailKnown] = useState(false)
  useEffect(() => { setEmailKnown(!!savedEmail()) }, [])

  const pay = async (id: OfferId, from: OfferId | 'essai') => {
    setPaying(from); setErr(null)
    trackAmplitude(from === 'essai' ? 'tarifs_trial_clicked' : 'tarifs_offer_clicked', { offer: id, tier: id === 'clients' ? tier : undefined })
    // Son email et son compte partent avec le paiement, comme dans le tunnel (gates.tsx, TrialGate et OfferGate).
    const e = await startOfferCheckout({ offer: id, tier: id === 'clients' ? tier : undefined, email: savedEmail() || undefined, handle: profile?.handle || undefined })
    if (e) { setErr({ id: from, msg: e }); setPaying(null) }
  }

  return (
    <main className={`relative bg-black pb-24 text-white ${personalized ? "pt-10 md:pt-16" : "pt-24 md:pt-32"}`}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(218,252,104,0.12),transparent_70%)]" />
      <div className="container relative max-w-6xl">
        {personalized && profile && plan ? (
          <ProfileOffer key={profile.net+profile.handle} profile={profile} plan={plan} busy={!!paying} error={err?.id==='essai'?err.msg:undefined} pay={()=>pay('idees','essai')} />
        ) : <>
        <header className="mx-auto max-w-2xl text-center">
          <p className="mb-4 inline-block rounded-full border border-empire/30 bg-empire/10 px-4 py-1.5 text-sm font-semibold text-empire">Tarifs</p>
          <h1 className={`${display} text-balance text-4xl md:text-6xl`}>Choisis ton offre</h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-neutral-300 md:text-lg">Sans engagement, résiliable quand tu veux.</p>
        </header>

        {/* L'essai : le même que dans le tunnel (gates.tsx, TrialGate), payé sur l'offre Idées en vues. */}
        {preview ? (
          <section className="mx-auto mt-8 max-w-5xl rounded-3xl border border-white/10 bg-[#0d0d0e] p-4 sm:p-7 md:p-8">
            <preview.FirstMonth inline ask={null} handle={profile?.handle} paying={!!paying} error={err?.id === 'essai' ? err.msg : null}
              pay={() => pay('idees', 'essai')} />
          </section>
        ) : <div className="offer-glow mx-auto mt-10 max-w-3xl">
          <div className="flex flex-col gap-4 bg-[#0f1114] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              {!gone && <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-empire px-2.5 py-0.5 text-[11.5px] font-extrabold text-black">{season}</p>}
              <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-empire">{gone ? 'Idées en vues' : 'Tout Empire pendant 7 jours'}</p>
              <p className="mt-1 flex items-baseline gap-2"><span className="text-[2.4rem] font-extrabold leading-none tracking-[-0.04em]">49 €</span>{!gone && <s className="text-lg text-neutral-500">499&nbsp;€</s>}<span className="text-sm text-neutral-300">{gone ? '/mois' : 'les 7 premiers jours'}</span></p>
              <p className="mt-2 max-w-md text-[13px] text-neutral-400">{gone ? `${trial === 'finie' ? TRIAL_OVER + ' ' : ''}Tu passes à une offre au-dessus quand tu veux.` : 'Ensuite tu restes sur Idées en vues à 49\u00a0€/mois, ou tu passes au-dessus.'}</p>
            </div>
            <div className="sm:w-64">
              <button type="button" onClick={() => pay('idees', 'essai')} disabled={!!paying}
                className="offer-shine offer-pulse inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-5 py-3.5 text-[15px] font-extrabold text-black transition hover:brightness-110 disabled:opacity-70">
                {paying === 'essai' ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Débloquer pour 49&nbsp;€ <ArrowRight className="h-4 w-4" />
              </button>
              {err?.id === 'essai' && <p className="mt-2 text-center text-[13px] text-red-400">{err.msg}</p>}
            </div>
          </div>
        </div>}

        </>}
        {!gone && !emailKnown && <p className="mx-auto mt-3 max-w-3xl text-center text-[13px] text-neutral-300">Les 7 jours de tout Empire sont pour un compte nouveau, ou créé il y a moins de 48 heures.</p>}

        <p id="comparatif" className="mt-8 flex scroll-mt-24 items-center justify-center gap-1.5 text-center text-[13px] text-neutral-500">
          <Play className="h-3 w-3 shrink-0" /> <span>Clique sur «&nbsp;Voir&nbsp;» pour regarder l’animation.</span>
        </p>

        <div className="mt-4 grid items-stretch gap-3 lg:grid-cols-3">
          {OFFERS.map((o, i) => {
            const best = o.id === (personalized ? plan?.primary?.offer : FEATURED)
            const prev = i > 0 ? OFFERS[i - 1] : null
            return (
              <div id={'tarif-'+o.id} key={o.id} style={{scrollMarginTop:92}} className={best ? 'offer-glow' : 'rounded-2xl border border-white/10'}>
                <div className={`flex h-full flex-col p-5 sm:p-6 ${best ? 'bg-[#0d0f12]' : 'rounded-2xl bg-white/[0.02]'}`}>
                  <h2 className="text-lg font-semibold tracking-tight">{o.name}</h2>
                  {best && personalized && <p className="mt-1 text-sm font-medium text-empire">Pour toi · {plan?.primary?.feature}</p>}
                  <p className="mt-1 text-[13px] text-neutral-300">{o.tagline}</p>
                  <div className="mt-3 flex min-h-[64px] items-end justify-between gap-2">
                    <OfferPrice id={o.id} tier={tier} big={false} />
                    {o.tiers && (
                      <div role="radiogroup" aria-label={`Niveau d’${o.name}`} className="inline-flex shrink-0 rounded-full border border-white/15 bg-black/60 p-0.5 text-[11px] font-bold">
                        {o.tiers.map((t) => <button key={t} type="button" role="radio" aria-checked={tier === t} onClick={() => setTier(t)} className={`min-h-[26px] rounded-full px-2 ${tier === t ? 'bg-white/20 text-white' : 'text-white/60'}`}>{t}&nbsp;€</button>)}
                      </div>
                    )}
                  </div>
                  <button type="button" onClick={() => pay(o.id, o.id)} disabled={!!paying}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-extrabold transition disabled:opacity-70 ${best ? 'offer-shine bg-empire text-black shadow-[0_0_40px_rgba(218,252,104,0.3)] hover:brightness-110' : 'border border-white/20 bg-white/[0.06] text-white hover:bg-white/[0.12]'}`}>
                    {paying === o.id ? <><Loader2 className="h-4 w-4 animate-spin" /> Ouverture du paiement…</> : <>Choisir {o.name} <ArrowRight className="h-4 w-4" /></>}
                  </button>
                  {err?.id === o.id && <p className="mt-2 text-center text-sm text-red-400">{err.msg}</p>}
                  {!personalized && <Proof k={OFFER_PROOF[o.id]} className="mt-4" />}

                  <ul className="mt-4 space-y-0.5 border-t border-white/10 pt-3 text-[13px]">
                    {CHANGES.map((c) => (
                      <li key={c.label} className="flex items-center justify-between gap-2 py-1">
                        <span><span className="font-semibold text-white">{c.label}</span><span className="mt-0.5 block text-xs text-neutral-300">{c.desc}</span></span>
                        <span className={`shrink-0 font-semibold ${c.values[i] === 'Non' ? 'text-neutral-600' : 'text-white'}`}>{c.values[i]}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[11.5px] font-bold uppercase tracking-[0.1em] text-empire">{prev ? `Tout ${prev.name}, plus` : 'Inclus'}</p>
                  <ul className="mt-1 space-y-0.5 text-[13px]">
                    {o.rows.map((r) => (
                      <li key={r.label} className="flex min-h-11 items-start gap-2 py-2">
                        <span className="min-w-0 flex-1">
                          <span className="text-sm font-semibold text-white">{r.label}</span>
                          <span className="mt-1 block text-[13px] leading-snug text-neutral-300">{r.desc}</span>
                        </span>
                        {(studioFor(r.label) || SCENES[r.label]) && <SeeButton label={r.label} onClick={show(r)} />}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>
        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-neutral-500"><Lock className="h-3 w-3" /> Paiement sécurisé par Stripe · sans engagement</p>

        <section className="mx-auto mt-14 max-w-5xl">
          <h2 className={`${display} text-center text-2xl md:text-3xl`}>Ils l’utilisent</h2>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {MORE_PROOFS.map((k) => (
              <div key={k} className="rounded-2xl border border-white/10 bg-white/[0.02] p-5"><Proof k={k} /></div>
            ))}
          </div>
          <p className="mt-8 text-center text-[14px] text-neutral-400">
            Tu hésites entre deux offres ? <Link href={preview ? "/maquette-v5" : "/"} onClick={() => trackAmplitude('tarifs_analysis_clicked')} className="font-semibold text-white underline underline-offset-4 hover:text-empire">Analyse ton compte</Link>, on te dit laquelle te va.
          </p>
        </section>
      </div>
      {layer}
    </main>
  )
}
