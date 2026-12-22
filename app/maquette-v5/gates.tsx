'use client'

/**
 * Les portes de la maquette v5 : il n'y a pas de plan gratuit.
 * Voir une scène est gratuit ; lancer une fonctionnalité demande un compte, puis une formule.
 * Compte et paiement sont simulés (rien ne part chez Stripe) ; « Rejoindre la bêta » écrit, lui, dans Systeme.io par la route de la communauté.
 */

import { usePreview } from './previewSlots'
import { Proof } from './wow'
import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Gift, Loader2, Lock, Video, X } from 'lucide-react'
import { TRIAL_URL } from '@/lib/startTrial'
import { withAmplitudeDeviceId } from '@/lib/amplitude'
import { ACTION_FEATURE, CHANGES, GIFTS, OFFERS, actionIn, seasonOfferName, fmtLeft, giftDeadline, offerById, trialState, type ActionKey, type ClientsTier, type GiftOffer, type OfferId, type TrialState } from './offers'

const ease = [0.22, 1, 0.36, 1] as const
const display = 'font-semibold tracking-[-0.045em] leading-[1.04]'

/**
 * Les formules d'Empire telles qu'elles sont vendues aujourd'hui (/join/empire), outils seuls, sans engagement.
 * Kevin, 11 décembre 2026 : « on garde le pricing actuel », et dès qu'on clique, on arrive sur le paiement direct.
 * Volumes : les crédits du mois divisés par le coût d'un post (85), jamais additionnés entre formats.
 * Grille plus affichée (un seul prix, puis les 3 offres d'offers.ts) : noms et prix viennent d'offers.ts, les crédits de l'app.
 */
export const PLANS5 = [
  { id: 'starter', name: offerById('vues').name, price: offerById('vues').price, firstMonth: offerById('vues').firstMonth, tag: 'Pour commencer', rhythm: 'Tous les 2 jours', volume: 41, items: ['3 500 crédits par mois', 'Jusqu’à 41 posts ou 17 reels', 'Tout Idées en vues inclus', 'Tes 7 réseaux connectés'] },
  { id: 'growth', name: offerById('clients').name, price: 499, tag: 'Pour vendre', rhythm: 'Tous les jours', volume: 77, featured: true, items: ['6 600 crédits par mois', 'Jusqu’à 77 posts ou 33 reels', 'Tout Vues en abonnés inclus', 'Le live du lundi et la communauté'] },
  { id: 'scale', name: offerById('clients').name, price: 799, tag: 'Pour vendre chaque jour', rhythm: '2 fois par jour', volume: 141, items: ['12 000 crédits par mois', 'Jusqu’à 141 posts ou 61 reels', 'Tout Vues en abonnés inclus', 'Des liens suivis illimités'] },
] as const
/** Le paiement direct de l'app : la formule choisie, prélevée tout de suite, le compte se crée après. */
export const payUrl = (id: string) => `https://app.empire-internet.com/join/empire?plan=${id}&period=monthly`
export const PAYG_URL = 'https://app.empire-internet.com/join/empire?plan=payg'
/** Ancienne offre de l'accueil (-50 % les 2 premiers mois) : fermée, plus aucun écran ne l'affiche (api/maquette/pay). */
export const SITE_OFFER = { percentOff: 50, months: 2 }
export const halfPrice = (n: number) => Math.round(n * (100 - SITE_OFFER.percentOff)) / 100
export const euroCents = (n: number) => (Number.isInteger(n) ? `${n} €` : `${n.toFixed(2).replace('.', ',')} €`).replace(/ (?=€)/, '\u00a0')
/** Part directement sur la page Stripe de l'offre. Rend un message d'erreur si la session ne s'ouvre pas. */
export async function startSiteCheckout(plan: string): Promise<string | null> {
  try {
    const ref = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('ref') || undefined : undefined
    const r = await fetch('/api/maquette/pay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ plan, ref }) })
    const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string }
    if (j.url) { window.location.href = j.url; return null }
    return j.error || 'Paiement indisponible, réessaie dans un instant'
  } catch {
    return 'Paiement indisponible, réessaie dans un instant'
  }
}
export type Plan5Id = typeof PLANS5[number]['id']
export const euro = (n: number) => `${n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')}\u00a0€`

/**
 * `steady` : le fond apparaît d'un coup. Pour les fenêtres qui s'enchaînent (analyse, offres, QR code) :
 * l'une part pendant que l'autre arrive, et deux fonds en fondu laissaient voir la page derrière.
 */
export function Modal({ onClose, children, wide = false, steady = false }: { onClose: () => void; children: ReactNode; wide?: boolean | 'xl'; steady?: boolean }) {
  // Échap ferme toujours la fenêtre : jamais coincé dedans (Loom de Kevin, « je ne peux pas fermer »).
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: steady ? 1 : 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ duration: 0.3, ease }} className={`relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0d0d0e] p-6 sm:rounded-3xl sm:p-8 ${wide === 'xl' ? 'max-w-5xl' : wide ? 'max-w-3xl' : 'max-w-md'}`}>
        <button type="button" aria-label="Fermer" onClick={onClose} className="absolute right-2 top-2 z-20 flex h-11 w-11 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button>
        {children}
      </motion.div>
    </motion.div>
  )
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-empire">{children}</p>
}

/** Ce que la personne vient de demander : le bouton de la scène, sur son compte. Sert aux trois portes. */
export type Ask = { label: string; handle?: string | null }

/**
 * Le seul passage avant Empire : l'email. Il part comme lead (Slack, Folk), puis on file sur l'onboarding de l'app,
 * où la personne crée son compte et paie. Kevin : « inscription avec l'email et ensuite on les met dans Empire, ils doivent payer pour utiliser ».
 */
export function SignupGate({ ask, onClose }: { ask: Ask | null; onClose: () => void; onDone?: () => void }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const go = async () => {
    const e = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(e)) { setErr('Vérifie ton email'); return }
    setErr(''); setBusy(true)
    // Le lead ne doit jamais bloquer le passage vers l'app : 2,5 s au plus.
    await Promise.race([
      fetch('/api/maquette/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: e, feature: ask?.label || '', handle: ask?.handle || undefined }) }).catch(() => null),
      new Promise((r) => setTimeout(r, 2500)),
    ])
    window.location.href = withAmplitudeDeviceId(`${TRIAL_URL}&email=${encodeURIComponent(e)}`)
  }
  return (
    <Modal onClose={onClose}>
      <Eyebrow>Ton accès Empire</Eyebrow>
      <h2 className={`${display} mt-2 text-2xl sm:text-3xl`}>{ask ? <>Pour lancer <span className="text-empire">{ask.label}</span>{ask.handle ? <> sur @{ask.handle}</> : null}, laisse ton email.</> : 'Laisse ton email.'}</h2>
      <form onSubmit={(e) => { e.preventDefault(); void go() }} className="mt-6 space-y-2">
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" autoFocus placeholder="ton@email.fr" className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-white placeholder:text-neutral-600 focus:border-empire/60 focus:outline-none" />
        {err && <p className="text-xs text-red-400">{err}</p>}
        <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-3 font-semibold text-black hover:brightness-110 disabled:opacity-70">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Continuer <ArrowRight className="h-4 w-4" /></>}</button>
      </form>
    </Modal>
  )
}

/** Étape 2 : la formule. Trois cartes, la formule du milieu d'office, un seul bouton. */
/** L'offre de bienvenue : le premier mois d'une formule à prix réduit, jusqu'à une heure donnée. Ouverte une seule fois par compte. */
export type WelcomeOffer = { plan: Plan5Id; firstMonth: number; until: number }
export const WELCOME_OFFER_MS = 15 * 60 * 1000
/** Le premier mois réduit n'existe que sur Vues en abonnés. */
export const WELCOME_FIRST_MONTH = offerById('vues').firstMonth!

export function PayGate({ ask, initial = 'growth', offer = null, onClose }: { ask: Ask | null; initial?: Plan5Id; offer?: WelcomeOffer | null; onClose: () => void; onPaid: (plan: Plan5Id) => void }) {
  const [id, setId] = useState<Plan5Id>(initial)
  // Plus d'offre de bienvenue simulée : le prix affiché est celui de la page de paiement.
  void offer
  const live = null as WelcomeOffer | null
  const p = PLANS5.find((x) => x.id === id)!
  // Le vrai prix du premier mois : la réduction de 50 % n'existe plus.
  const firstPrice = (x: (typeof PLANS5)[number]) => ('firstMonth' in x && x.firstMonth) || x.price
  const today = firstPrice(p)
  const [paying, setPaying] = useState(false)
  const [err, setErr] = useState('')
  const pay = async () => { setPaying(true); setErr(''); const e = await startSiteCheckout(id); if (e) { setErr(e); setPaying(false) } }
  return (
    <Modal onClose={onClose} wide>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(218,252,104,0.16),transparent_70%)]" />
      <div className="relative">
        <div className="mt-3"><Eyebrow>Ta formule</Eyebrow></div>
        <h2 className={`${display} mt-2 text-2xl sm:text-[2rem]`}>{ask ? <><span className="text-empire">{ask.label}</span> est prêt.<br className="hidden sm:block" /> Choisis ton rythme.</> : 'Choisis ton rythme.'}</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {PLANS5.map((x, i) => {
            const on = x.id === id
            void live
            return (
              <motion.button key={x.id} type="button" onClick={() => setId(x.id)} aria-pressed={on}
                initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.07, duration: 0.4, ease }} whileHover={{ y: -3 }}
                className={`relative flex flex-col overflow-hidden rounded-2xl border p-4 text-left transition ${on ? 'border-empire/80 bg-[#151612]' : 'border-white/10 bg-white/[0.02] hover:border-white/25'}`}>
                {on && <motion.span layoutId="plan-glow" className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(218,252,104,0.14),transparent_70%)]" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />}
                <span className="relative flex items-center justify-between">
                  <span className="text-sm font-semibold">{x.name}</span>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${on ? 'border-empire bg-empire' : 'border-white/20'}`}>{on && <Check className="h-3 w-3 text-black" strokeWidth={3.5} />}</span>
                </span>
                <span className={`relative mt-1 w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold ${'featured' in x && x.featured ? 'bg-empire text-black' : 'bg-white/[0.06] text-neutral-400'}`}>{x.tag}</span>
                <span className={`relative mt-3 flex items-baseline gap-1.5 ${display} text-[2rem] tabular-nums`}>
                  {euroCents(firstPrice(x))}
                  {firstPrice(x) !== x.price && <span className="text-base font-normal text-neutral-500 line-through">{x.price} €</span>}
                </span>
                <span className="relative text-xs text-neutral-400">{firstPrice(x) !== x.price ? `le premier mois, puis ${x.price} € par mois` : 'par mois'}</span>
              </motion.button>
            )
          })}
        </div>
        <AnimatePresence mode="wait">
          <motion.ul key={id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="mt-5 grid gap-x-6 gap-y-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 text-sm text-neutral-200 sm:grid-cols-2">
            {p.items.map((x, k) => (
              <motion.li key={x} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + k * 0.05 }} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-empire/15"><Check className="h-2.5 w-2.5 text-empire" strokeWidth={3.5} /></span>{x}
              </motion.li>
            ))}
          </motion.ul>
        </AnimatePresence>
        <motion.button type="button" onClick={pay} disabled={paying} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-empire px-4 py-4 text-base font-semibold text-black shadow-[0_0_40px_rgba(218,252,104,0.25)] hover:brightness-110 disabled:opacity-70">
          {paying ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" /> Ouverture du paiement…</> : <>Payer {euroCents(today)} et lancer <ArrowRight className="h-4 w-4" /></>}
        </motion.button>
        {err && <p className="mt-2 text-center text-sm text-red-400">{err}</p>}
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-neutral-500">
          <span className="flex items-center gap-1"><Check className="h-3 w-3" /> Sans engagement</span>
          <span className="flex items-center gap-1"><Check className="h-3 w-3" /> Paiement sécurisé par Stripe</span>
        </p>
      </div>
    </Modal>
  )
}

/** Après le paiement : ce qui vient d'être lancé, et la porte de l'app. */
export function LaunchedSheet({ ask, onClose }: { ask: Ask | null; plan?: Plan5Id; onClose: () => void }) {
  // « formule Starter, Growth, Scale » retiré le 17 décembre 2026 : ces noms n'existent plus sur le site.
  return (
    <Modal onClose={onClose}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-empire"><Check className="h-6 w-6 text-black" strokeWidth={3} /></span>
      <h2 className={`${display} mt-4 text-2xl sm:text-3xl`}>C’est lancé{ask?.handle ? <> sur <span className="text-empire">@{ask.handle}</span></> : null}.</h2>
      <p className="mt-3 text-sm text-neutral-400">{ask?.label ?? 'Ta fonctionnalité'} t’attend dans ton Empire. Tu peux aussi continuer à regarder la page.</p>
      <a href="https://app.empire-internet.com/" className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-3 font-semibold text-black hover:brightness-110">Ouvrir mon Empire <ArrowRight className="h-4 w-4" /></a>
      <button type="button" onClick={onClose} className="mt-2 w-full rounded-xl px-4 py-3 text-sm text-neutral-400 hover:text-white">Continuer sur la page</button>
    </Modal>
  )
}

/** Communauté Empire : la bêta. L'email part dans la communauté (Systeme.io), comme sur /communaute. */
export function BetaGate({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [err, setErr] = useState('')
  const submit = async () => {
    setState('busy'); setErr('')
    try {
      const r = await fetch('/api/community-join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email.trim(), lang: 'fr', source: 'accueil' }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setErr(j.error || 'Réessaie.'); setState('error'); return }
      setState('done')
    } catch { setErr('Réessaie.'); setState('error') }
  }
  return (
    <Modal onClose={onClose}>
      <Eyebrow>Communauté Empire · bêta</Eyebrow>
      <AnimatePresence mode="wait">
        {state === 'done' ? (
          <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2 className={`${display} mt-2 text-2xl sm:text-3xl`}>Tu es dans la bêta.</h2>
            <p className="mt-3 text-sm text-neutral-400">On te prévient dès que les membres peuvent pousser tes posts. En attendant, la communauté t’attend dans ta boîte mail.</p>
            <button type="button" onClick={onClose} className="mt-6 w-full rounded-xl bg-empire px-4 py-3 font-semibold text-black">Fermer</button>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2 className={`${display} mt-2 text-2xl sm:text-3xl`}>Les membres d’Empire poussent tes posts. <span className="text-empire">Tu pousses les leurs.</span></h2>
            <p className="mt-3 text-sm text-neutral-400">La bêta ouvre à ceux qui s’inscrivent ici. Un email, et tu es dans la liste.</p>
            <form onSubmit={(e) => { e.preventDefault(); submit() }} className="mt-6 space-y-2">
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required autoComplete="email" placeholder="ton@email.fr" className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-white placeholder:text-neutral-600 focus:border-empire/60 focus:outline-none" />
              <button type="submit" disabled={state === 'busy'} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-3 font-semibold text-black hover:brightness-110 disabled:opacity-60">{state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Rejoindre la bêta <ArrowRight className="h-4 w-4" /></button>
              {state === 'error' && <p className="text-sm text-red-300">{err}</p>}
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  )
}

/**
 * Un seul prix (Kevin, 16 décembre 2026) : « Tout Empire pendant 7 jours, 49 € au lieu de 499 € ». Pas de grille de plans.
 * Ensuite il reste sur Idées en vues à 49 €/mois. Le paiement passe par l'offre Idées en vues existante, à 49 € dès le
 * premier mois (siteOffersV2, côté app).
 * Passé 48 heures après son email, 49 € ouvre Idées en vues seule : la fenêtre ne parle plus des 7 jours, et si l'action
 * cliquée est dans une autre offre, elle le dit avant qu'il paie.
 */
export function TrialGate({ ask, action, handle, email, take, onClose }: { ask: Ask | null; action?: ActionKey; handle?: string | null; email?: string; take?: string; onClose: () => void }) {
  const preview = usePreview()
  const [paying, setPaying] = useState(false)
  const [err, setErr] = useState('')
  const trial = useTrialState()
  const gone = trial !== 'ouverte'
  const season = useSeasonName()
  const base = offerById('idees')
  const need = action ? offerById(ACTION_FEATURE[action].offer) : base
  const pay = async () => {
    setPaying(true); setErr('')
    const e = await startOfferCheckout({ offer: 'idees', email, handle, take })
    if (e) { setErr(e); setPaying(false) }
  }
  if (preview) return (
    <Modal onClose={onClose} wide="xl" steady>
      <preview.FirstMonth ask={ask} handle={handle} pay={pay} paying={paying} error={err} />
    </Modal>
  )
  return (
    <Modal onClose={onClose} steady>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(218,252,104,0.14),transparent_70%)]" />
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }} className="relative">
        <Eyebrow>{ask ? <>Pour {ask.label}</> : gone ? 'Ton abonnement' : 'Commence avec Empire'}</Eyebrow>
        <div className="offer-glow mt-4">
          <div className="bg-[#0f1114] p-5 sm:p-6">
            {!gone && <p className="mb-2 inline-flex rounded-full bg-empire px-2.5 py-0.5 text-[11.5px] font-extrabold text-black">{season}</p>}
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-empire">{gone ? base.name : 'Tout Empire pendant 7 jours'}</p>
            <p className="mt-1 flex items-baseline gap-2"><span className="text-[2.6rem] font-extrabold leading-none tracking-[-0.04em] text-white">49 €</span>{gone ? <span className="text-lg text-neutral-400">/mois</span> : <s className="text-lg text-neutral-500">499&nbsp;€</s>}</p>
            {trial === 'finie' && <p className="mt-2 text-[13px] text-neutral-400">{TRIAL_OVER}</p>}
            {gone && need.id !== 'idees' && <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-[13px] leading-snug text-neutral-200">Cette fonction est incluse dans {need.name}. <a href={`/tarifs#tarif-${need.id}`} className="font-semibold text-empire underline underline-offset-4">Voir l’offre {need.name}</a></p>}
            <ul className="mt-4 grid gap-2 text-[14px] text-neutral-200">
              {(gone ? TRIAL_OVER_POINTS : [email ? 'Tout ce que tu as vu dans ton analyse, débloqué tout de suite' : 'Toutes les fonctions d’Empire, débloquées tout de suite', 'Ensuite tu restes sur Idées en vues à 49\u00a0€/mois, ou tu passes au-dessus', 'Sans engagement, résiliable quand tu veux']).map((x) => (
                <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-empire" />{x}</li>
              ))}
            </ul>
            <button type="button" onClick={pay} disabled={paying} className="offer-shine offer-pulse mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-5 py-3.5 text-[15px] font-extrabold text-black transition hover:brightness-110 disabled:opacity-70">
              {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Débloquer pour 49&nbsp;€ <ArrowRight className="h-4 w-4" />
            </button>
            {err && <p className="mt-2 text-[13px] text-red-400">{err}</p>}
          </div>
        </div>
        {/* Le même avis que l'offre à 49 € de /tarifs, et les 3 offres à un clic (Kevin : « aligné pour tout, avec les témoignages »). */}
        <Proof k="vues" />
        <a href="/tarifs" target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-neutral-400 underline decoration-white/20 underline-offset-4 hover:text-white">Voir les 3 offres et leurs prix <ArrowRight className="h-3.5 w-3.5" /></a>
      </motion.div>
    </Modal>
  )
}

/* Les 3 offres (Idées en vues, Vues en abonnés, Abonnés en clients) : la fenêtre qui s'ouvre quand il débloque ses recommandations. */
export type Checkout = { offer: OfferId; tier?: ClientsTier; email?: string; handle?: string | null; gift?: boolean; loom?: boolean; take?: string }
/**
 * Le code de parrainage `?ref=` est gardé 90 jours : avant, il se perdait dès qu'on changeait de page (/ puis /tarifs).
 */
const REF_KEY = 'empire_site_ref'
export function storedRef(): string | undefined {
  if (typeof window === 'undefined') return undefined
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('ref')
    if (fromUrl && /^[A-Za-z0-9_-]{2,40}$/.test(fromUrl)) { localStorage.setItem(REF_KEY, JSON.stringify({ v: fromUrl, at: Date.now() })); return fromUrl }
    const saved = JSON.parse(localStorage.getItem(REF_KEY) || 'null') as { v?: string; at?: number } | null
    if (saved?.v && saved.at && Date.now() - saved.at < 90 * 86_400_000) return saved.v
  } catch { /* navigation privée */ }
  return undefined
}
/** Les UTM du visiteur et son clic d'affilié (cookie `empire_attr` de captureAttribution, `empire_emp`). */
function visitAttribution(): Record<string, string> {
  if (typeof document === 'undefined') return {}
  const read = (name: string) => { const hit = document.cookie.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${name}=`)); return hit ? decodeURIComponent(hit.slice(name.length + 1)) : '' }
  const out: Record<string, string> = {}
  try { const a = JSON.parse(read('empire_attr') || '{}') as Record<string, unknown>; for (const [k, v] of Object.entries(a)) if (typeof v === 'string') out[k] = v } catch { /* cookie illisible */ }
  const emp = read('empire_emp') || (() => { try { return localStorage.getItem('empire_emp') || '' } catch { return '' } })()
  if (emp) out.emp = emp
  return out
}
export async function startOfferCheckout(c: Checkout): Promise<string | null> {
  try {
    const r = await fetch('/api/maquette/pay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...c, ref: storedRef(), attribution: visitAttribution() }) })
    const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string }
    if (j.url) { window.location.href = j.url; return null }
    return j.error || 'Paiement indisponible, réessaie dans un instant'
  } catch {
    return 'Paiement indisponible, réessaie dans un instant'
  }
}
/** Les mots de l'app quand les 48 heures sont passées (empire-tracking, TrialPricing.tsx). */
export const TRIAL_OVER = 'Ton offre est terminée : l’essai de tout Empire n’est plus inclus.'
const TRIAL_OVER_POINTS = ['Tu vois ce qui marche dans ta niche et tu crées tes premiers reels', 'Tu passes à une offre au-dessus quand tu veux', 'Sans engagement, résiliable quand tu veux']
/**
 * L'offre des 7 jours est-elle encore ouverte pour lui ? Lue après le montage seulement : le serveur ne connaît pas
 * son navigateur, et le premier rendu doit être le même des deux côtés. Relue chaque minute, quand il revient sur
 * l'onglet et quand un autre onglet a gardé son email.
 */
export function useTrialState(): TrialState {
  const [state, setState] = useState<TrialState>('ouverte')
  useEffect(() => {
    const read = () => setState(trialState())
    read()
    const t = setInterval(read, 60_000)
    window.addEventListener('storage', read)
    window.addEventListener('pageshow', read)
    window.addEventListener('focus', read)
    return () => { clearInterval(t); window.removeEventListener('storage', read); window.removeEventListener('pageshow', read); window.removeEventListener('focus', read) }
  }, [])
  return state
}
/**
 * Le nom de l'offre du moment. La page est fabriquée à la compilation : le premier rendu prend le mois de la compilation
 * (le même au serveur et au navigateur), puis le navigateur met le mois du jour.
 */
export function useSeasonName(): string {
  const [name, setName] = useState(() => {
    const built = new Date(Number(process.env.NEXT_PUBLIC_BUILD_TIME) || Date.now())
    // Le mois en temps universel : le fuseau du serveur et celui du visiteur ne donnent pas toujours le même.
    return seasonOfferName(new Date(built.getUTCFullYear(), built.getUTCMonth(), 15))
  })
  useEffect(() => { setName(seasonOfferName()) }, [])
  return name
}
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(t) }, [])
  return now
}

/** Le prix d'une offre : le premier mois barré quand il existe, sinon le prix du mois. */
export function OfferPrice({ id, tier, big }: { id: OfferId; tier: ClientsTier; big: boolean }) {
  const o = offerById(id)
  const size = big ? 'text-5xl' : 'text-2xl'
  if (o.firstMonth) {
    const off = Math.floor((1 - o.firstMonth / o.price) * 100)
    return (
      <div>
        <div className="flex items-center gap-2.5">
          <span className={`${big ? 'text-xl' : 'text-sm'} font-semibold text-neutral-500 line-through`}>{euro(o.price)}</span>
          <span className={`${display} ${size} tabular-nums`}>{euro(o.firstMonth)}</span>
          {big && <span className="whitespace-nowrap rounded-lg border border-empire/40 bg-empire/[0.14] px-2 py-0.5 text-xs font-extrabold text-empire">−{off}&nbsp;%</span>}
        </div>
        <p className={`mt-1.5 ${big ? 'text-sm' : 'text-xs'} text-neutral-400`}>le premier mois, puis {euro(o.price)}/mois</p>
      </div>
    )
  }
  return (
    <div>
      <div className="flex items-baseline gap-2"><span className={`${display} ${size} tabular-nums`}>{euro(id === 'clients' ? tier : o.price)}</span><span className="text-sm text-neutral-400">/mois</span></div>
      <p className={`mt-1.5 ${big ? 'text-sm' : 'text-xs'} text-neutral-400`}>Sans engagement</p>
    </div>
  )
}

/** Le cadeau, sur une ligne, dans la carte d'une offre. Rien quand il est fini. */
function GiftLine({ offer, handle, now }: { offer: GiftOffer; handle: string; now: number }) {
  const left = giftDeadline(handle, offer) - now
  if (left <= 0) return null
  const g = GIFTS[offer]
  return (
    <p className="mt-3 flex items-start gap-2 rounded-lg border border-dashed border-empire/45 bg-empire/[0.06] px-2.5 py-2 text-[12px] leading-snug text-white">
      {offer === 'vues' ? <Gift className="mt-px h-3.5 w-3.5 shrink-0 text-empire" /> : <Video className="mt-px h-3.5 w-3.5 shrink-0 text-empire" />}
      <span className="min-w-0 flex-1"><b className="text-empire">{g.lead}</b> {g.title}</span>
      <span className="shrink-0 font-bold tabular-nums">{fmtLeft(left)}</span>
    </p>
  )
}

/**
 * Il clique une recommandation : un vrai pricing, les 3 offres sur une ligne. Chaque colonne dit son prix et tout ce
 * qu'elle donne (« Tout Idées en vues, plus… »), ce qui change d'une offre à l'autre compris. L'action cliquée est
 * surlignée là où elle est, grisée ailleurs. Un seul cadeau, sur l'offre qu'on lui conseille. Jamais de crédits.
 */
export function OfferGate({ ask, action, recommended, why, handle, email, take, onClose }: { ask: Ask | null; action?: ActionKey; recommended: OfferId; why?: string; handle?: string | null; email?: string; take?: string; onClose: () => void }) {
  const [tier, setTier] = useState<ClientsTier>(499)
  const [paying, setPaying] = useState<OfferId | null>(null)
  const [err, setErr] = useState<{ id: OfferId; msg: string } | null>(null)
  const now = useNow()
  const hit = action ? ACTION_FEATURE[action] : null
  // Le seul cadeau : celui de l'offre conseillée, tant que son délai court.
  const gift: GiftOffer | null = recommended !== 'idees' && !!handle && giftDeadline(handle, recommended) > now ? recommended : null
  const pay = async (id: OfferId) => {
    setPaying(id); setErr(null)
    const e = await startOfferCheckout({ offer: id, tier: id === 'clients' ? tier : undefined, email, handle, gift: id === 'vues' && gift === 'vues', loom: id === 'clients' && gift === 'clients', take })
    if (e) { setErr({ id, msg: e }); setPaying(null) }
  }
  return (
    <Modal onClose={onClose} wide="xl" steady>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(218,252,104,0.12),transparent_70%)]" />
      <div className="relative">
        <Eyebrow>Empire le fait pour toi</Eyebrow>
        <h2 className={`${display} mt-2 text-2xl sm:text-[2rem]`}>
          {ask ? <>Pour <span className="text-empire">{ask.label}</span>{handle ? <> sur @{handle}</> : null}</> : 'Choisis ton offre'}
        </h2>
        {why && <p className="mt-2 max-w-3xl text-sm text-neutral-400"><b className="text-white">On te conseille {offerById(recommended).name} :</b> {why}</p>}

        <div className="mt-5 grid items-stretch gap-3 lg:grid-cols-3">
          {OFFERS.map((o, i) => {
            const st = action ? actionIn(o.id, action) : null
            const best = o.id === recommended
            const prev = i > 0 ? OFFERS[i - 1] : null
            // L'action vient d'une offre d'avant : elle est dans « Tout X, plus ».
            const inherited = !!hit?.row && !!prev && OFFERS.findIndex((x) => x.id === hit.offer) < i
            return (
              <motion.div key={o.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease, delay: i * 0.06 }}
                className={`${best ? 'order-first lg:order-none offer-glow' : 'rounded-2xl border border-white/10'}`}>
                <div className={`flex h-full flex-col p-4 sm:p-5 ${best ? 'bg-[#0d0f12]' : 'rounded-2xl bg-white/[0.02]'} ${st && !st.ok ? 'opacity-55' : ''}`}>
                  <div className="flex min-h-[24px] items-center justify-between gap-2">
                    <p className="text-lg font-semibold tracking-tight">{o.name}</p>
                    {best && <span className="shrink-0 rounded-full bg-empire px-2 py-0.5 text-[10.5px] font-extrabold text-black">Conseillé pour toi</span>}
                  </div>
                  <p className="text-[12.5px] text-white/60">{o.tagline}</p>
                  <div className="mt-3 flex min-h-[64px] items-end justify-between gap-2">
                    <OfferPrice id={o.id} tier={tier} big={false} />
                    {o.tiers && (
                      <div role="radiogroup" aria-label={`Niveau d’${o.name}`} className="inline-flex shrink-0 rounded-full border border-white/15 bg-black/60 p-0.5 text-[11px] font-bold">
                        {o.tiers.map((t) => <button key={t} type="button" role="radio" aria-checked={tier === t} onClick={() => setTier(t)} className={`min-h-[26px] rounded-full px-2 ${tier === t ? 'bg-white/20 text-white' : 'text-white/60'}`}>{t} €</button>)}
                      </div>
                    )}
                  </div>
                  <motion.button type="button" onClick={() => pay(o.id)} disabled={!!paying} whileTap={{ scale: 0.99 }}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-extrabold transition disabled:opacity-70 ${best ? 'offer-shine bg-empire text-black shadow-[0_0_40px_rgba(218,252,104,0.3)] hover:brightness-110' : 'border border-white/20 bg-white/[0.06] text-white hover:bg-white/[0.12]'}`}>
                    {paying === o.id ? <><Loader2 className="h-4 w-4 animate-spin" /> Ouverture du paiement…</> : <>Choisir {o.name} <ArrowRight className="h-4 w-4" /></>}
                  </motion.button>
                  {err?.id === o.id && <p className="mt-2 text-center text-sm text-red-400">{err.msg}</p>}
                  {best && gift && handle && <GiftLine offer={gift} handle={handle} now={now} />}

                  <ul className="mt-4 space-y-0.5 border-t border-white/10 pt-3 text-[13px]">
                    {CHANGES.map((c) => {
                      const mine = hit?.change === c.label
                      const no = c.values[i] === 'Non'
                      return (
                        <li key={c.label} title={c.desc} className={`flex items-center justify-between gap-2 rounded-md py-1 ${mine ? '-mx-2 bg-empire/[0.14] px-2' : ''}`}>
                          <span className={mine ? 'font-semibold text-empire' : 'text-neutral-300'}>{c.label}</span>
                          <span className={`shrink-0 font-semibold ${no ? 'text-neutral-600' : 'text-white'}`}>{c.values[i]}</span>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="mt-3 text-[11.5px] font-bold uppercase tracking-[0.1em] text-empire">{prev ? `Tout ${prev.name}, plus` : 'Inclus'}</p>
                  {prev && inherited && <p className="-mx-2 mt-1 rounded-md bg-empire/[0.14] px-2 py-1 text-[13px] font-semibold text-empire">dont {hit!.row}</p>}
                  <ul className="mt-1 space-y-0.5 text-[13px]">
                    {o.rows.map((r) => {
                      const mine = hit?.row === r.label
                      return (
                        <li key={r.label} title={r.desc} className={`flex items-start gap-2 rounded-md py-1 ${mine ? '-mx-2 bg-empire/[0.14] px-2' : ''}`}>
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-empire" strokeWidth={3} />
                          <span className={mine ? 'font-semibold text-empire' : 'text-neutral-200'}>{r.label}</span>
                        </li>
                      )
                    })}
                  </ul>
                  {st && !st.ok && <p className="mt-auto pt-3 text-[12px] text-neutral-500">{st.value ? `${st.label} : ${st.value} dans cette offre.` : `${st.label} n’est pas dans cette offre.`}</p>}
                </div>
              </motion.div>
            )
          })}
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-neutral-500"><Lock className="h-3 w-3" /> Paiement sécurisé par Stripe · sans engagement</p>
      </div>
    </Modal>
  )
}

/** Après le paiement : ce qui vient d'être lancé, et la porte de l'app. */
