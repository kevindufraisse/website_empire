'use client'

/**
 * Les portes de la maquette v5 : il n'y a pas de plan gratuit.
 * Voir une scène est gratuit ; lancer une fonctionnalité demande un compte, puis une formule.
 * L'email ouvre les offres, le choix part sur Stripe ; « Rejoindre la bêta » écrit, lui, dans Systeme.io par la route de la communauté.
 */

import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Gift, Loader2, Lock, Video, X } from 'lucide-react'
import { TRIAL_URL } from '@/lib/startTrial'
import { withAmplitudeDeviceId } from '@/lib/amplitude'
import { GIFTS, OFFERS, fmtLeft, giftDeadline, offerById, saveEmail, type ClientsTier, type GiftOffer, type OfferId } from './offers'

const ease = [0.22, 1, 0.36, 1] as const
const display = 'font-semibold tracking-[-0.045em] leading-[1.04]'

/** Ce que la personne paie : l'offre, son niveau, et ce qu'on sait d'elle pour la page Stripe et ses cadeaux. */
export type Checkout = { offer: OfferId; tier?: ClientsTier; email?: string; handle?: string | null; gift?: boolean; loom?: boolean }
export const euroCents = (n: number) => (Number.isInteger(n) ? `${n} €` : `${n.toFixed(2).replace('.', ',')} €`).replace(/ (?=€)/, '\u00a0')
/** Part directement sur la page Stripe de l'offre. Rend un message d'erreur si la session ne s'ouvre pas. */
export async function startSiteCheckout(c: Checkout): Promise<string | null> {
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
export function SignupGate({ ask, onClose, onDone }: { ask: Ask | null; onClose: () => void; onDone?: (email: string) => void }) {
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
    saveEmail(e)
    if (onDone) onDone(e)
    else window.location.href = withAmplitudeDeviceId(`${TRIAL_URL}&email=${encodeURIComponent(e)}`)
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

/** L'heure qui avance, pour les cadeaux : une minute suffit, ils se comptent en jours. */
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(t) }, [])
  return now
}

/** Le cadeau de l'offre, choisi pour son compte, avec le temps qu'il lui reste pour de vrai. Rien quand il est fini. */
function GiftStrip({ offer, handle, now }: { offer: GiftOffer; handle: string; now: number }) {
  const left = giftDeadline(handle, offer) - now
  if (left <= 0) return null
  const g = GIFTS[offer]
  return (
    <div className={`mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 ${offer === 'vues' ? 'border border-empire/40 bg-empire/[0.08]' : 'border border-dashed border-empire/45 bg-empire/[0.06]'}`}>
      {offer === 'vues' ? <Gift className="h-4 w-4 shrink-0 text-empire" /> : <Video className="h-4 w-4 shrink-0 text-empire" />}
      <p className="min-w-0 flex-1 text-[13px] leading-snug text-white"><b className="text-empire">{g.lead} @{handle}</b><br />{g.title}</p>
      <span className="shrink-0 text-xs font-bold tabular-nums text-white">{fmtLeft(left)}</span>
    </div>
  )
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

/**
 * Après l'email : l'offre qui contient ce qu'il vient de demander, en grand, et les deux autres en gris à côté pour comparer.
 * Chaque offre ne liste que ce qu'elle ajoute (« Tout X, plus »). Jamais de crédits : ils vivent dans l'app.
 */
export function OfferGate({ ask, initial, why, handle, email, onClose }: { ask: Ask | null; initial: OfferId; why?: string; handle?: string | null; email?: string; onClose: () => void }) {
  const [id, setId] = useState<OfferId>(initial)
  const [tier, setTier] = useState<ClientsTier>(499)
  const [paying, setPaying] = useState(false)
  const [err, setErr] = useState('')
  const now = useNow()
  const o = offerById(id)
  const others = OFFERS.filter((x) => x.id !== id)
  const giftLive = (k: GiftOffer) => !!handle && giftDeadline(handle, k) > now
  const pay = async () => {
    setPaying(true); setErr('')
    const e = await startSiteCheckout({ offer: id, tier: id === 'clients' ? tier : undefined, email, handle, gift: id === 'vues' && giftLive('vues'), loom: id === 'clients' && giftLive('clients') })
    if (e) { setErr(e); setPaying(false) }
  }
  return (
    <Modal onClose={onClose} wide>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(218,252,104,0.14),transparent_70%)]" />
      <div className="relative">
        <Eyebrow>Ton offre</Eyebrow>
        <h2 className={`${display} mt-2 text-2xl sm:text-[2rem]`}>
          {ask ? <>Pour lancer <span className="text-empire">{ask.label}</span>{handle ? <> sur @{handle}</> : null}</> : 'Choisis ton offre'}
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-[1.45fr_1fr]">
          <AnimatePresence mode="wait">
            <motion.div key={id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease }} className="offer-glow">
              <div className="overflow-hidden bg-[#0d0f12]">
                <div className="offer-hero px-5 pb-5 pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-2xl font-semibold tracking-tight">{o.name}</p>
                      <p className="text-sm text-white/80">{o.tagline}</p>
                    </div>
                    {o.tiers ? (
                      <div role="radiogroup" aria-label={`Niveau d’${o.name}`} className="inline-flex shrink-0 rounded-full border border-white/15 bg-black/60 p-0.5 text-xs font-bold">
                        {o.tiers.map((t) => <button key={t} type="button" role="radio" aria-checked={tier === t} onClick={() => setTier(t)} className={`min-h-[32px] rounded-full px-3 ${tier === t ? 'bg-white/20 text-white' : 'text-white/60'}`}>{t} €</button>)}
                      </div>
                    ) : id === initial ? <span className="shrink-0 rounded-full border border-white/60 px-2.5 py-1 text-[11px] font-bold text-white">Conseillé pour toi</span> : null}
                  </div>
                  <div className="mt-5"><OfferPrice id={id} tier={tier} big /></div>
                  {why && id === initial && <p className="mt-4 rounded-xl bg-black/35 px-3 py-2.5 text-[13px] leading-snug text-white/90"><b className="text-white">Pourquoi pour toi :</b> {why}</p>}
                </div>
                <div className="px-5 pb-5">
                  {handle && id === 'idees' && <p className="mt-4 text-[13px] text-neutral-500">Ton cadeau n’est pas inclus</p>}
                  {handle && id !== 'idees' && <GiftStrip offer={id} handle={handle} now={now} />}
                  <motion.button type="button" onClick={pay} disabled={paying} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                    className="offer-shine mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-3.5 text-base font-extrabold text-black shadow-[0_0_40px_rgba(218,252,104,0.3)] hover:brightness-110 disabled:opacity-70">
                    {paying ? <><Loader2 className="h-4 w-4 animate-spin" /> Ouverture du paiement…</> : <>Choisir {o.name} <ArrowRight className="h-4 w-4" /></>}
                  </motion.button>
                  {err && <p className="mt-2 text-center text-sm text-red-400">{err}</p>}
                  <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-neutral-500"><Lock className="h-3 w-3" /> Paiement sécurisé par Stripe · sans engagement</p>
                  <p className="mt-5 text-xs font-bold text-empire">{o.heading}</p>
                  <ul className="mt-1">
                    {o.rows.map((r, k) => (
                      <motion.li key={r.label} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + k * 0.05 }} className="flex items-center gap-3 border-b border-dashed border-white/[0.07] py-2.5 last:border-0">
                        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-white">{r.label}</span><span className="block text-xs text-neutral-400">{r.desc}</span></span>
                        <Check className="h-4 w-4 shrink-0 text-empire" strokeWidth={3} />
                      </motion.li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
          <div className="flex flex-col gap-3">
            {others.map((x) => (
              <button key={x.id} type="button" onClick={() => setId(x.id)} className="group rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-left opacity-60 grayscale transition hover:opacity-100 hover:grayscale-0">
                <p className="text-sm font-semibold">{x.name}</p>
                <p className="text-xs text-neutral-500">{x.tagline}</p>
                <div className="mt-3"><OfferPrice id={x.id} tier={tier} big={false} /></div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-neutral-300 group-hover:text-white">Voir cette offre <ArrowRight className="h-3 w-3" /></span>
              </button>
            ))}
            <a href="/tarifs" className="rounded-2xl border border-white/10 px-4 py-3 text-center text-xs font-semibold text-neutral-400 hover:text-white">Comparer toutes les fonctionnalités</a>
          </div>
        </div>
      </div>
    </Modal>
  )
}

/** Après le paiement : ce qui vient d'être lancé, et la porte de l'app. */
export function LaunchedSheet({ ask, offer, onClose }: { ask: Ask | null; offer: OfferId; onClose: () => void }) {
  const o = offerById(offer)
  return (
    <Modal onClose={onClose}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-empire"><Check className="h-6 w-6 text-black" strokeWidth={3} /></span>
      <h2 className={`${display} mt-4 text-2xl sm:text-3xl`}>C’est lancé{ask?.handle ? <> sur <span className="text-empire">@{ask.handle}</span></> : null}.</h2>
      <p className="mt-3 text-sm text-neutral-400">{ask?.label ?? 'Ta fonctionnalité'} tourne maintenant dans ton Empire, offre {o.name}.</p>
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
