'use client'

/**
 * Les portes de la maquette v5 : il n'y a pas de plan gratuit.
 * Voir une scène est gratuit ; lancer une fonctionnalité demande un compte, puis une formule.
 * Compte et paiement sont simulés (rien ne part chez Stripe) ; « Rejoindre la bêta » écrit, lui, dans Systeme.io par la route de la communauté.
 */

import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Loader2, X } from 'lucide-react'
import { useEmpire } from '../maquette-v2/state'

const ease = [0.22, 1, 0.36, 1] as const
const display = 'font-semibold tracking-[-0.045em] leading-[1.04]'

/** La grille demandée par Kevin le 9 décembre : 49 / 199 / 599. Le contenu du 49 € est une proposition à valider, il n'existe pas encore dans Empire. */
export const PLANS5 = [
  { id: 'starter', name: 'Starter', price: 49, tag: 'Pour commencer', rhythm: 'Un contenu par semaine', volume: 6, items: ['1 réseau connecté', 'Les formats et le montage', 'Les textes : LinkedIn, Threads, X', 'La republication de tes meilleurs posts'] },
  { id: 'growth', name: 'Growth', price: 199, tag: 'Le plus choisi', rhythm: 'Un jour sur deux', volume: 25, featured: true, items: ['7 réseaux connectés', 'Tout Starter, sans limite de formats', 'La newsletter et les reels d’essai', 'Le mot commenté, le bonjour, les leads', 'Le live du lundi'] },
  { id: 'scale', name: 'Scale', price: 599, tag: 'Pour vendre chaque jour', rhythm: 'Tous les jours', volume: 100, items: ['Tout Growth', 'Une monteuse et un rédacteur humains', 'Les posts de vente republiés chaque semaine', 'Le repartage par ton équipe', 'Onboarding 1-1 avec Kevin'] },
] as const
export type Plan5Id = typeof PLANS5[number]['id']
export const euro = (n: number) => `${n.toLocaleString('fr-FR').replace(/ /g, ' ')} €`

export function Modal({ onClose, children, wide = false }: { onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <motion.div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div onClick={(e) => e.stopPropagation()} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ duration: 0.3, ease }} className={`relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0d0d0e] p-6 sm:rounded-3xl sm:p-8 ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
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

/** Étape 1 : le compte. Pas de « gratuit » : le compte sert à garder ce qu'on lance, la formule vient juste après. */
export function SignupGate({ ask, onClose, onDone }: { ask: Ask | null; onClose: () => void; onDone: () => void }) {
  const { signUp } = useEmpire()
  const [email, setEmail] = useState('')
  const go = (e: string) => { signUp(e); onDone() }
  return (
    <Modal onClose={onClose}>
      <Eyebrow>Ton compte Empire</Eyebrow>
      <h2 className={`${display} mt-2 text-2xl sm:text-3xl`}>{ask ? <>Pour lancer <span className="text-empire">{ask.label}</span>{ask.handle ? <> sur @{ask.handle}</> : null}, crée ton compte.</> : 'Crée ton compte.'}</h2>
      <p className="mt-3 text-sm text-neutral-400">Une minute. Ensuite tu choisis ta formule et tout ce que tu as vu ici tourne sur ton compte.</p>
      <form onSubmit={(e) => { e.preventDefault(); go(email.trim() || 'toi@exemple.fr') }} className="mt-6 space-y-2">
        <button type="button" onClick={() => go('toi@gmail.com')} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/5"><span className="text-lg">G</span> Continuer avec Google</button>
        <div className="flex items-center gap-3 text-xs text-neutral-600"><span className="h-px flex-1 bg-white/10" />ou<span className="h-px flex-1 bg-white/10" /></div>
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="ton@email.fr" className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-white placeholder:text-neutral-600 focus:border-empire/60 focus:outline-none" />
        <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-3 font-semibold text-black hover:brightness-110">Créer mon compte <ArrowRight className="h-4 w-4" /></button>
      </form>
      <p className="mt-3 text-center text-xs text-neutral-500">Maquette : rien n’est créé pour de vrai.</p>
    </Modal>
  )
}

/** Étape 2 : la formule. Trois cartes, la formule du milieu d'office, un seul bouton. */
/** L'offre de bienvenue : le premier mois d'une formule à prix réduit, jusqu'à une heure donnée. Ouverte une seule fois par compte. */
export type WelcomeOffer = { plan: Plan5Id; firstMonth: number; until: number }
export const WELCOME_OFFER_MS = 15 * 60 * 1000
export const WELCOME_FIRST_MONTH = 99

export function PayGate({ ask, initial = 'growth', offer = null, onClose, onPaid }: { ask: Ask | null; initial?: Plan5Id; offer?: WelcomeOffer | null; onClose: () => void; onPaid: (plan: Plan5Id) => void }) {
  const { pay } = useEmpire()
  const [id, setId] = useState<Plan5Id>(initial)
  const p = PLANS5.find((x) => x.id === id)!
  const live = offer && offer.until > Date.now() ? offer : null
  const today = live && live.plan === id ? live.firstMonth : p.price
  return (
    <Modal onClose={onClose} wide>
      <Eyebrow>Ta formule</Eyebrow>
      <h2 className={`${display} mt-2 text-2xl sm:text-3xl`}>{ask ? <><span className="text-empire">{ask.label}</span> est prêt. Choisis ton rythme.</> : 'Choisis ton rythme.'}</h2>
      <div className="mt-6 grid gap-2 sm:grid-cols-3">
        {PLANS5.map((x) => {
          const on = x.id === id
          return (
            <button key={x.id} type="button" onClick={() => setId(x.id)} aria-pressed={on} className={`rounded-2xl border p-4 text-left transition ${on ? 'border-empire bg-empire/10' : 'border-white/10 hover:border-white/25'}`}>
              <p className="flex items-center justify-between text-sm font-semibold">{x.name}{on && <Check className="h-4 w-4 text-empire" />}</p>
              {live && live.plan === x.id
                ? <p className={`${display} mt-1 text-3xl tabular-nums`}>{live.firstMonth} €<span className="ml-1.5 text-base font-normal text-neutral-500 line-through">{x.price} €</span><span className="block text-xs font-normal tracking-normal text-neutral-400">le 1er mois, puis {x.price} €/mois</span></p>
                : <p className={`${display} mt-1 text-3xl tabular-nums`}>{x.price} €<span className="text-sm font-normal text-neutral-500"> /mois</span></p>}
              <p className="mt-1 text-xs text-neutral-400">{x.rhythm} · ~{x.volume} contenus</p>
            </button>
          )
        })}
      </div>
      <ul className="mt-5 grid gap-2 text-sm text-neutral-300 sm:grid-cols-2">
        {p.items.map((x) => <li key={x} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-empire" /> {x}</li>)}
      </ul>
      <button type="button" onClick={() => { pay(id); onPaid(id) }} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-empire px-4 py-3.5 font-semibold text-black hover:brightness-110">Payer {euro(today)} et lancer <ArrowRight className="h-4 w-4" /></button>
      <p className="mt-3 text-center text-xs text-neutral-500">Sans engagement, satisfait ou remboursé. Maquette : aucun paiement n’est pris.</p>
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

/** Empire Community : la bêta. L'email part dans la communauté (Systeme.io), comme sur /communaute. */
export function BetaGate({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [err, setErr] = useState('')
  const submit = async () => {
    setState('busy'); setErr('')
    try {
      const r = await fetch('/api/community-join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email.trim(), lang: 'fr' }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setErr(j.error || 'Réessaie.'); setState('error'); return }
      setState('done')
    } catch { setErr('Réessaie.'); setState('error') }
  }
  return (
    <Modal onClose={onClose}>
      <Eyebrow>Empire Community · bêta</Eyebrow>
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
