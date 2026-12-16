'use client'

/**
 * La page tarifs (Kevin, 16 décembre 2026) : les 3 offres du board « 05 · Tarifs », dans le même ordre.
 * Chaque carte ne liste que ce qu'elle ajoute, la bande « Ce qui change » montre ce qui existe partout
 * mais varie. Jamais de crédits : ils vivent dans l'app. Les cadeaux n'apparaissent qu'avec un compte analysé.
 */

import { useEffect, useState } from 'react'
import { ArrowRight, Check, Gift, Loader2, Lock, Star, Video } from 'lucide-react'
import { euro, startSiteCheckout } from '../maquette-v5/gates'
import { CHANGES, GIFTS, OFFERS, fmtLeft, giftDeadline, recommendOffer, savedEmail, type ClientsTier, type GiftOffer, type Offer, type OfferId } from '../maquette-v5/offers'

const display = 'font-semibold tracking-[-0.045em] leading-[1.04]'

const CLIENT_QUOTES = [
  { quote: 'Empire m’a permis de structurer ma stratégie, de poster quotidiennement des contenus que je n’aurais pas pu produire seul. Et cela en une heure de travail par semaine.', name: 'Olivier Sarezinski', role: 'Gérant associé' },
  { quote: 'En tournant une seule vidéo, j’ai obtenu une pluie de contenus quasi prêts. Le jour où j’ai vu mon calendrier se remplir tout seul, j’ai compris le potentiel.', name: 'Emmanuelle J.', role: 'Jazz Communication' },
  { quote: 'Ton système a fait sauter toutes mes excuses : plus besoin d’être designer ni monteur.', name: 'Gaidig D.', role: 'Avocate' },
  { quote: 'Des heures gagnées chaque semaine, que je peux consacrer à ce qui compte vraiment : accompagner mes entrepreneurs.', name: 'Sophie Guibaud', role: 'Board-Level Growth Advisor' },
] as const

const CREATOR_QUOTES = [
  { quote: 'Kevin Dufraisse est l’expert numéro 1 du growth hacking en France.', name: 'Andréa Bensaid', role: 'CEO d’Eskimoz' },
  { quote: 'Ce gars est un crack monumental. À la frontière parfaite entre marketing, growth et dev.', name: 'Hugues Trijasse', role: '+1M TikTok, +650K Instagram' },
  { quote: 'Kevin Dufraisse est un des entrepreneurs les plus brillants que je connaisse.', name: 'Benoit Dubos', role: 'CEO de Scalezia, 90K abonnés' },
  { quote: 'C’est le plus grand Growth que je connaisse.', name: 'Ruben Taieb', role: 'Influenceur LinkedIn, 80K abonnés' },
] as const

const PRESS = ['BFM Business', 'Business Insider', 'L’Obs', 'Entrepreneurs.com', 'BiG media', 'Scalezia', 'The Family', 'Waalaxy'] as const

type Visitor = { handle: string; followers: number | null }

/** Le compte analysé sur l'accueil, s'il y en a un sur cet appareil. */
function readVisitor(): Visitor | null {
  try {
    const acc = JSON.parse(localStorage.getItem('empire_v5_account') || 'null') as { handle?: string } | null
    if (!acc?.handle) return null
    const prof = JSON.parse(localStorage.getItem('empire_v5_profile') || 'null') as { handle?: string; followers?: number | null } | null
    const same = prof?.handle && prof.handle.toLowerCase() === acc.handle.toLowerCase()
    return { handle: acc.handle, followers: same ? prof?.followers ?? null : null }
  } catch {
    return null
  }
}

function GiftStrip({ offer, handle, now }: { offer: GiftOffer; handle: string; now: number }) {
  const left = giftDeadline(handle, offer) - now
  if (left <= 0) return null
  const g = GIFTS[offer]
  return (
    <div className={`flex min-h-[54px] items-center gap-2.5 rounded-xl px-3 ${offer === 'vues' ? 'border border-empire/40 bg-empire/[0.08]' : 'border border-dashed border-empire/45 bg-empire/[0.06]'}`}>
      {offer === 'vues' ? <Gift className="h-4 w-4 shrink-0 text-empire" /> : <Video className="h-4 w-4 shrink-0 text-empire" />}
      <p className="min-w-0 flex-1 text-[13px] leading-snug text-white"><b className="text-empire">{g.lead} @{handle}</b><br />{g.title}</p>
      <span className="shrink-0 text-xs font-bold tabular-nums text-white">{fmtLeft(left)}</span>
    </div>
  )
}

function Price({ offer, tier }: { offer: Offer; tier: ClientsTier }) {
  if (offer.firstMonth) {
    const off = Math.floor((1 - offer.firstMonth / offer.price) * 100)
    return (
      <div>
        <div className="flex items-center gap-2.5">
          <span className="text-xl font-semibold text-neutral-500 line-through">{euro(offer.price)}</span>
          <span className={`${display} text-5xl tabular-nums`}>{euro(offer.firstMonth)}</span>
          <span className="whitespace-nowrap rounded-lg border border-empire/40 bg-empire/[0.14] px-2 py-0.5 text-xs font-extrabold text-empire">−{off}&nbsp;%</span>
        </div>
        <p className="mt-2 text-sm text-neutral-300">le premier mois, puis {euro(offer.price)}/mois</p>
      </div>
    )
  }
  return (
    <div>
      <div className="flex items-baseline gap-2"><span className={`${display} text-5xl tabular-nums`}>{euro(offer.tiers ? tier : offer.price)}</span><span className="text-sm text-neutral-300">/mois</span></div>
      <p className="mt-2 text-sm text-neutral-300">Sans engagement</p>
    </div>
  )
}

function OfferCard({ offer, hot, visitor, now }: { offer: Offer; hot: boolean; visitor: Visitor | null; now: number }) {
  const [tier, setTier] = useState<ClientsTier>(499)
  const [paying, setPaying] = useState(false)
  const [err, setErr] = useState('')
  const handle = visitor?.handle
  const giftKind: GiftOffer | null = offer.id === 'vues' ? 'vues' : offer.id === 'clients' ? 'clients' : null
  const live = !!handle && !!giftKind && giftDeadline(handle, giftKind) > now
  const pay = async () => {
    setPaying(true); setErr('')
    const e = await startSiteCheckout({
      offer: offer.id, tier: offer.id === 'clients' ? tier : undefined, email: savedEmail() || undefined, handle,
      gift: offer.id === 'vues' && live, loom: offer.id === 'clients' && live,
    })
    if (e) { setErr(e); setPaying(false) }
  }
  return (
    <article className={`relative flex min-w-0 flex-col rounded-[22px] border ${hot ? 'border-empire/60 bg-[#0f1210] shadow-[0_0_60px_rgba(218,252,104,0.14)]' : 'border-white/10 bg-[#0d0f12]'}`}>
      <div className={`rounded-t-[22px] px-6 pb-2 pt-6 ${hot ? 'bg-[radial-gradient(120%_90%_at_0%_0%,rgba(218,252,104,0.35),transparent_55%),radial-gradient(90%_80%_at_100%_10%,rgba(64,200,160,0.3),transparent_60%)]' : ''}`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-tight">{offer.name}</h2>
          {hot && <span className="whitespace-nowrap rounded-full border border-white/60 px-2.5 py-1 text-[11px] font-bold">Conseillé pour toi</span>}
        </div>
        <p className="mt-1 text-[15px] text-neutral-400">{offer.tagline}</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Price offer={offer} tier={tier} />
          {offer.tiers && (
            <div role="radiogroup" aria-label={`Niveau d’${offer.name}`} className="inline-flex rounded-full border border-white/10 bg-black p-0.5 text-[13px] font-bold">
              {offer.tiers.map((t) => <button key={t} type="button" role="radio" aria-checked={tier === t} onClick={() => setTier(t)} className={`min-h-[32px] rounded-full px-3 ${tier === t ? 'bg-white/15 text-white' : 'text-neutral-400'}`}>{t} €</button>)}
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col px-6 pb-6">
        <div className="mt-3">
          {handle && offer.id === 'idees' && <p className="flex min-h-[54px] items-center text-[13px] text-neutral-500">Ton cadeau n’est pas inclus</p>}
          {handle && giftKind && <GiftStrip offer={giftKind} handle={handle} now={now} />}
        </div>
        <button type="button" onClick={pay} disabled={paying}
          className={`mt-3 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-bold transition hover:brightness-110 disabled:opacity-70 ${hot ? 'bg-empire text-black shadow-[0_0_40px_rgba(218,252,104,0.25)]' : 'bg-neutral-100 text-black'}`}>
          {paying ? <><Loader2 className="h-4 w-4 animate-spin" /> Ouverture du paiement…</> : <>Choisir {offer.name}{hot && <ArrowRight className="h-4 w-4" />}</>}
        </button>
        {err && <p className="mt-2 text-center text-sm text-red-400">{err}</p>}
        <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-neutral-500"><Lock className="h-3 w-3" /> Paiement sécurisé par Stripe</p>
        <p className="mt-6 text-xs font-bold text-empire">{offer.heading}</p>
        <ul className="mt-1">
          {offer.rows.map((r) => (
            <li key={r.label} className="flex min-h-[54px] items-center gap-3 border-b border-dashed border-white/[0.08] py-2">
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-white">{r.label}</span><span className="block text-xs text-neutral-400">{r.desc}</span></span>
              <Check className="h-4 w-4 shrink-0 text-empire" strokeWidth={3} />
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}

function Changes({ hot }: { hot: OfferId }) {
  return (
    <section aria-label="Ce qui change entre les offres" className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0c0d10] px-5 py-5 sm:px-6">
      <div className="min-w-[560px]">
        <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr] items-end gap-3 pb-2.5">
          <span className="text-xs font-extrabold tracking-[0.12em] text-empire">CE QUI CHANGE</span>
          {OFFERS.map((o) => <span key={o.id} className={`text-center text-[13px] font-bold ${o.id === hot ? 'text-empire' : 'text-neutral-400'}`}>{o.name}</span>)}
        </div>
        {CHANGES.map((c, i) => (
          <div key={c.label} className={`grid grid-cols-[1.5fr_1fr_1fr_1fr] items-center gap-3 py-3.5 ${i < CHANGES.length - 1 ? 'border-b border-dashed border-white/[0.08]' : ''}`}>
            <span><span className="block text-sm font-semibold">{c.label}</span><span className="block text-xs text-neutral-400">{c.desc}</span></span>
            {c.values.map((v, k) => <span key={k} className={`text-center text-sm font-bold ${v === 'Non' ? 'text-neutral-500' : 'text-white'}`}>{v}</span>)}
          </div>
        ))}
      </div>
    </section>
  )
}

function Quote({ quote, name, role, stars }: { quote: string; name: string; role: string; stars: boolean }) {
  return (
    <figure className="flex flex-col gap-3.5 rounded-2xl border border-white/10 bg-[#0c0d10] p-5">
      {stars && <span role="img" aria-label="5 sur 5" className="flex gap-0.5">{[0, 1, 2, 3, 4].map((k) => <Star key={k} className="h-3.5 w-3.5 fill-empire text-empire" />)}</span>}
      <blockquote className="flex-1 text-[15px] leading-relaxed text-neutral-200">« {quote} »</blockquote>
      <figcaption><span className="block text-sm font-bold">{name}</span><span className="block text-[13px] text-neutral-500">{role}</span></figcaption>
    </figure>
  )
}

export default function TarifsClient() {
  const [visitor, setVisitor] = useState<Visitor | null>(null)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setVisitor(readVisitor())
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(t)
  }, [])
  const hot: OfferId = visitor ? recommendOffer(visitor.followers) : 'vues'
  return (
    <main className="min-h-screen bg-[#090909] bg-[radial-gradient(1000px_460px_at_50%_-160px,rgba(218,252,104,0.12),transparent_70%)] text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pb-24 pt-12 sm:px-6 md:pt-16">
        <section className="flex flex-col items-center gap-3.5 text-center">
          <h1 className={`${display} text-balance text-[clamp(2.4rem,5.2vw,4rem)]`}>Tes vues. Tes abonnés. <span className="text-empire">Tes clients.</span></h1>
          <p className="text-lg text-neutral-400">Trouve ce qui marche, publie partout et vends. Sans engagement.</p>
        </section>

        <section className="grid items-stretch gap-5 lg:grid-cols-3">
          {OFFERS.map((o) => <OfferCard key={o.id} offer={o} hot={o.id === hot} visitor={visitor} now={now} />)}
        </section>

        <Changes hot={hot} />

        <section aria-label="Avis" className="mt-6 flex flex-col gap-6">
          <h2 className={`${display} text-center text-3xl`}>Ils publient avec Empire</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{CLIENT_QUOTES.map((q) => <Quote key={q.name} {...q} stars />)}</div>
          <h2 className={`${display} mt-6 text-center text-3xl`}>Les créateurs qui recommandent Kevin</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{CREATOR_QUOTES.map((q) => <Quote key={q.name} {...q} stars={false} />)}</div>
          <div className="mt-6 flex flex-col items-center gap-3.5">
            <span className="text-xs font-bold tracking-[0.14em] text-neutral-500">VU DANS</span>
            <div className="flex flex-wrap justify-center gap-x-10 gap-y-3.5">{PRESS.map((p) => <span key={p} className="text-lg font-extrabold tracking-tight text-neutral-600">{p}</span>)}</div>
          </div>
        </section>

        <a href="/legende" className="flex min-h-[64px] flex-wrap items-center gap-x-3.5 gap-y-1 rounded-2xl border border-white/10 bg-[#0c0d10] px-5 py-2.5 transition hover:border-white/25">
          <span className="text-[15px] font-bold">Légende</span>
          <span className="min-w-0 flex-[1_1_280px] text-[15px] text-neutral-400">Un compte entreprise, sur devis.</span>
          <span className="inline-flex items-center gap-2 text-sm font-semibold">Demander un devis <ArrowRight className="h-4 w-4" /></span>
        </a>
      </div>
    </main>
  )
}
