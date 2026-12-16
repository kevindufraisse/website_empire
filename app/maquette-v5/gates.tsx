'use client'

/**
 * Les portes de la maquette v5 : il n'y a pas de plan gratuit.
 * Voir une scène est gratuit ; lancer une fonctionnalité demande un compte, puis une formule.
 * Compte et paiement sont simulés (rien ne part chez Stripe) ; « Rejoindre la bêta » écrit, lui, dans Systeme.io par la route de la communauté.
 */

import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Gift, Loader2, Lock, Video, X } from 'lucide-react'
import { TRIAL_URL } from '@/lib/startTrial'
import { withAmplitudeDeviceId } from '@/lib/amplitude'
import { ACTION_FEATURE, CHANGES, GIFTS, OFFERS, actionIn, fmtLeft, giftDeadline, offerById, type ActionKey, type ClientsTier, type GiftOffer, type OfferId } from './offers'

const ease = [0.22, 1, 0.36, 1] as const
const display = 'font-semibold tracking-[-0.045em] leading-[1.04]'

/**
 * Les formules d'Empire telles qu'elles sont vendues aujourd'hui (/join/empire), outils seuls, sans engagement.
 * Kevin, 11 décembre 2026 : « on garde le pricing actuel », et dès qu'on clique, on arrive sur le paiement direct.
 * Volumes : les crédits du mois divisés par le coût d'un post (85), jamais additionnés entre formats.
 */
export const PLANS5 = [
  { id: 'starter', name: 'Starter', price: 199, tag: 'Pour commencer', rhythm: 'Tous les 2 jours', volume: 25, items: ['2 200 crédits par mois', 'Jusqu’à 25 posts ou 11 reels', 'Tous les outils d’Empire', 'Tes 7 réseaux connectés'] },
  { id: 'growth', name: 'Growth', price: 499, tag: 'Le plus choisi', rhythm: 'Tous les jours', volume: 77, featured: true, items: ['6 600 crédits par mois', 'Jusqu’à 77 posts ou 33 reels', 'Tous les outils d’Empire', 'Le live du lundi et la communauté'] },
  { id: 'scale', name: 'Scale', price: 799, tag: 'Pour vendre chaque jour', rhythm: '2 fois par jour', volume: 141, items: ['12 000 crédits par mois', 'Jusqu’à 141 posts ou 61 reels', 'Tous les outils d’Empire', 'Onboarding 1-1 offert'] },
] as const
/** Le paiement direct de l'app : la formule choisie, prélevée tout de suite, le compte se crée après. */
export const payUrl = (id: string) => `https://app.empire-internet.com/join/empire?plan=${id}&period=monthly`
export const PAYG_URL = 'https://app.empire-internet.com/join/empire?plan=payg'
/** Offre exclusive de l'accueil : -50 % les 2 premiers mois sur chaque formule (mensuel). */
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
export const euro = (n: number) => `${n.toLocaleString('fr-FR').replace(/ /g, ' ')} €`

export function Modal({ onClose, children, wide = false }: { onClose: () => void; children: ReactNode; wide?: boolean | 'xl' }) {
  return (
    <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div onClick={(e) => e.stopPropagation()} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ duration: 0.3, ease }} className={`relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0d0d0e] p-6 sm:rounded-3xl sm:p-8 ${wide === 'xl' ? 'max-w-5xl' : wide ? 'max-w-3xl' : 'max-w-md'}`}>
        <button type="button" aria-label="Fermer" onClick={onClose} className="absolute right-4 top-4 rounded-lg p-1 text-neutral-500 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></button>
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
export const WELCOME_FIRST_MONTH = 99

export function PayGate({ ask, initial = 'growth', offer = null, onClose }: { ask: Ask | null; initial?: Plan5Id; offer?: WelcomeOffer | null; onClose: () => void; onPaid: (plan: Plan5Id) => void }) {
  const [id, setId] = useState<Plan5Id>(initial)
  // Plus d'offre de bienvenue simulée : le prix affiché est celui de la page de paiement.
  void offer
  const live = null as WelcomeOffer | null
  const p = PLANS5.find((x) => x.id === id)!
  const today = halfPrice(p.price)
  const [paying, setPaying] = useState(false)
  const [err, setErr] = useState('')
  const pay = async () => { setPaying(true); setErr(''); const e = await startSiteCheckout(id); if (e) { setErr(e); setPaying(false) } }
  return (
    <Modal onClose={onClose} wide>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(218,252,104,0.16),transparent_70%)]" />
      <div className="relative">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-empire px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-black">Offre exclusive · -50 % les 2 premiers mois</span>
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
                  {euroCents(halfPrice(x.price))}
                  <span className="text-base font-normal text-neutral-500 line-through">{x.price} €</span>
                </span>
                <span className="relative text-xs text-neutral-400">par mois les 2 premiers mois, puis {x.price} €</span>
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
          <span className="flex items-center gap-1"><Check className="h-3 w-3" /> Satisfait ou remboursé</span>
          <span className="flex items-center gap-1"><Check className="h-3 w-3" /> Paiement sécurisé par Stripe</span>
        </p>
      </div>
    </Modal>
  )
}

/** Après le paiement : ce qui vient d'être lancé, et la porte de l'app. */
export function LaunchedSheet({ ask, plan, onClose }: { ask: Ask | null; plan: Plan5Id; onClose: () => void }) {
  const p = PLANS5.find((x) => x.id === plan)!
  return (
    <Modal onClose={onClose}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-empire"><Check className="h-6 w-6 text-black" strokeWidth={3} /></span>
      <h2 className={`${display} mt-4 text-2xl sm:text-3xl`}>C’est lancé{ask?.handle ? <> sur <span className="text-empire">@{ask.handle}</span></> : null}.</h2>
      <p className="mt-3 text-sm text-neutral-400">{ask?.label ?? 'Ta fonctionnalité'} tourne maintenant dans ton Empire, formule {p.name}. Le reste de la page est à toi : chaque bouton lance pour de vrai.</p>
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

/* Les 3 offres (Idées en vues, Vues en abonnés, Abonnés en clients) : la fenêtre qui s'ouvre quand il débloque ses recommandations. */
export type Checkout = { offer: OfferId; tier?: ClientsTier; email?: string; handle?: string | null; gift?: boolean; loom?: boolean }
export async function startOfferCheckout(c: Checkout): Promise<string | null> {
  try {
    const ref = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('ref') || undefined : undefined
    const r = await fetch('/api/maquette/pay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...c, ref }) })
    const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string }
    if (j.url) { window.location.href = j.url; return null }
    return j.error || 'Paiement indisponible, réessaie dans un instant'
  } catch {
    return 'Paiement indisponible, réessaie dans un instant'
  }
}
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(t) }, [])
  return now
}

/** Le prix d'une offre : le premier mois barré quand il existe, sinon le prix du mois. */
function OfferPrice({ id, tier, big }: { id: OfferId; tier: ClientsTier; big: boolean }) {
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
 * Il clique une recommandation : les 3 offres côte à côte, comme chez Gump. En haut, de quoi choisir sans scroller
 * (prix, l'action cliquée incluse ou non, le cadeau, le bouton). En dessous, tout ce qui est inclus, ligne par ligne,
 * rangé par offre, l'action cliquée surlignée. Il paie pour qu'Empire fasse l'action. Jamais de crédits : ils vivent dans l'app.
 */
export function OfferGate({ ask, action, recommended, why, handle, email, onClose }: { ask: Ask | null; action?: ActionKey; recommended: OfferId; why?: string; handle?: string | null; email?: string; onClose: () => void }) {
  const [tier, setTier] = useState<ClientsTier>(499)
  const [paying, setPaying] = useState<OfferId | null>(null)
  const [err, setErr] = useState<{ id: OfferId; msg: string } | null>(null)
  const now = useNow()
  const giftLive = (k: GiftOffer) => !!handle && giftDeadline(handle, k) > now
  const hit = action ? ACTION_FEATURE[action] : null
  const pay = async (id: OfferId) => {
    setPaying(id); setErr(null)
    const e = await startOfferCheckout({ offer: id, tier: id === 'clients' ? tier : undefined, email, handle, gift: id === 'vues' && giftLive('vues'), loom: id === 'clients' && giftLive('clients') })
    if (e) { setErr({ id, msg: e }); setPaying(null) }
  }
  const rank = (id: OfferId) => OFFERS.findIndex((o) => o.id === id)
  const col = (i: number) => (OFFERS[i].id === recommended ? 'bg-empire/[0.07]' : '')
  return (
    <Modal onClose={onClose} wide="xl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(218,252,104,0.12),transparent_70%)]" />
      <div className="relative">
        <Eyebrow>Empire le fait pour toi</Eyebrow>
        <h2 className={`${display} mt-2 text-2xl sm:text-[2rem]`}>
          {ask ? <>Pour <span className="text-empire">{ask.label}</span>{handle ? <> sur @{handle}</> : null}</> : 'Choisis ton offre'}
        </h2>
        {why && <p className="mt-2 max-w-3xl text-sm text-neutral-400"><b className="text-white">Conseillé pour toi :</b> {offerById(recommended).name}. {why}</p>}

        {/* 1. Choisir : tout tient dans l'écran */}
        <div className="mt-5 grid items-stretch gap-3 lg:grid-cols-3">
          {OFFERS.map((o, i) => {
            const st = action ? actionIn(o.id, action) : null
            const best = o.id === recommended
            return (
              <motion.div key={o.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease, delay: i * 0.06 }}
                className={`${best ? 'order-first lg:order-none offer-glow' : 'rounded-2xl border border-white/10'} ${st && !st.ok ? 'opacity-60' : ''}`}>
                <div className={`flex h-full flex-col p-4 ${best ? 'offer-hero bg-[#0d0f12]' : 'rounded-2xl bg-white/[0.02]'}`}>
                  <div className="flex min-h-[26px] items-center justify-between gap-2">
                    <p className="text-lg font-semibold tracking-tight">{o.name}</p>
                    {best && <span className="shrink-0 rounded-full bg-empire px-2 py-0.5 text-[10.5px] font-extrabold text-black">Conseillé</span>}
                  </div>
                  <p className="text-[12.5px] text-white/65">{o.tagline}</p>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <OfferPrice id={o.id} tier={tier} big={false} />
                    {o.tiers && (
                      <div role="radiogroup" aria-label={`Niveau d’${o.name}`} className="inline-flex shrink-0 rounded-full border border-white/15 bg-black/60 p-0.5 text-[11px] font-bold">
                        {o.tiers.map((t) => <button key={t} type="button" role="radio" aria-checked={tier === t} onClick={() => setTier(t)} className={`min-h-[26px] rounded-full px-2 ${tier === t ? 'bg-white/20 text-white' : 'text-white/60'}`}>{t} €</button>)}
                      </div>
                    )}
                  </div>
                  {st && (
                    <p className={`mt-3 flex items-start gap-2 rounded-lg px-2.5 py-2 text-[12.5px] leading-snug ${st.ok ? 'border border-empire/45 bg-empire/[0.1] text-white' : 'border border-white/10 bg-white/[0.03] text-neutral-500'}`}>
                      {st.ok ? <Check className="mt-px h-3.5 w-3.5 shrink-0 text-empire" strokeWidth={3} /> : <X className="mt-px h-3.5 w-3.5 shrink-0" />}
                      <span>{st.ok ? <><b>Inclus</b> · {st.label}{st.value ? <> : <b className="text-empire">{st.value}</b></> : null}</> : <>Pas dans cette offre{st.value ? <> ({st.label} : {st.value})</> : null}</>}</span>
                    </p>
                  )}
                  {handle && o.id !== 'idees' && <GiftLine offer={o.id} handle={handle} now={now} />}
                  <div className="mt-auto pt-3">
                    <motion.button type="button" onClick={() => pay(o.id)} disabled={!!paying} whileTap={{ scale: 0.99 }}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-extrabold transition disabled:opacity-70 ${best ? 'offer-shine bg-empire text-black shadow-[0_0_40px_rgba(218,252,104,0.3)] hover:brightness-110' : 'border border-white/20 bg-white/[0.06] text-white hover:bg-white/[0.12]'}`}>
                      {paying === o.id ? <><Loader2 className="h-4 w-4 animate-spin" /> Ouverture du paiement…</> : <>Choisir {o.name} <ArrowRight className="h-4 w-4" /></>}
                    </motion.button>
                    {err?.id === o.id && <p className="mt-2 text-center text-sm text-red-400">{err.msg}</p>}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-neutral-500"><Lock className="h-3 w-3" /> Paiement sécurisé par Stripe · sans engagement</p>

        {/* 2. Comparer : tout ce qui est inclus, rangé par offre */}
        <div className="mt-8">
          <p className="text-lg font-semibold tracking-tight">Tout ce qui est inclus</p>
          <div className="mt-3 overflow-hidden rounded-2xl border border-white/10">
            <div className="grid grid-cols-[1fr_repeat(3,minmax(56px,110px))] border-b border-white/10 bg-white/[0.03] text-[11.5px] font-bold sm:text-xs">
              <span className="px-3 py-2.5 text-neutral-500">Fonctionnalité</span>
              {OFFERS.map((o, i) => <span key={o.id} className={`px-1 py-2.5 text-center leading-tight ${col(i)} ${o.id === recommended ? 'text-empire' : 'text-neutral-300'}`}>{o.name}</span>)}
            </div>
            {CHANGES.map((c) => (
              <div key={c.label} className={`grid grid-cols-[1fr_repeat(3,minmax(56px,110px))] items-center border-b border-white/[0.06] text-[13px] ${hit?.change === c.label ? 'bg-empire/[0.12]' : ''}`}>
                <span className="px-3 py-2"><span className={`block font-semibold ${hit?.change === c.label ? 'text-empire' : 'text-white'}`}>{c.label}</span><span className="block text-[11.5px] text-neutral-500">{c.desc}</span></span>
                {c.values.map((v, i) => <span key={i} className={`self-stretch px-1 py-2 text-center text-[12px] font-semibold text-white ${col(i)} flex items-center justify-center`}>{v}</span>)}
              </div>
            ))}
            {OFFERS.map((sec, si) => (
              <div key={sec.id}>
                <p className="border-b border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-empire">À partir de {sec.name}</p>
                {sec.rows.map((r) => {
                  const mine = hit?.row === r.label
                  return (
                    <div key={r.label} className={`grid grid-cols-[1fr_repeat(3,minmax(56px,110px))] items-center border-b border-white/[0.06] text-[13px] last:border-0 ${mine ? 'bg-empire/[0.12]' : ''}`}>
                      <span className="px-3 py-2"><span className={`block font-semibold ${mine ? 'text-empire' : 'text-white'}`}>{r.label}</span><span className="block text-[11.5px] text-neutral-500">{r.desc}</span></span>
                      {OFFERS.map((o, i) => (
                        <span key={o.id} className={`flex items-center justify-center self-stretch ${col(i)}`}>
                          {rank(o.id) >= si ? <Check className="h-4 w-4 text-empire" strokeWidth={3} /> : <span className="h-px w-3 bg-white/20" />}
                        </span>
                      ))}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}

/** Après le paiement : ce qui vient d'être lancé, et la porte de l'app. */
