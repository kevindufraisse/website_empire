'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Loader2, Smartphone } from 'lucide-react'
import QRCode from 'qrcode'
import { Modal } from './gates'

/**
 * Se filmer depuis le site, côté ordinateur : un QR code ouvre /film/<id> sur son téléphone, avec le script.
 * La page attend la vidéo ; quand elle arrive, elle la montre, et monter puis publier se débloque en payant.
 * La prise vit côté Render (POST /api/maquette/take) ; son id part dans le paiement pour ranger la vidéo dans Empire.
 */

export type FilmAsk = { kind: 'copy' | 'reaction' | 'format' | 'free'; title: string; script: string[]; handle?: string | null; intro?: string; transcriptOf?: string }
type Take = { id: string; status: 'waiting' | 'uploaded' | 'claimed'; title: string | null; script: string[]; video_url?: string }

/** Une prise par demande et par onglet : rouvrir la fenêtre retrouve le même QR code. */
const takeKey = (a: FilmAsk) => `empire_take_${a.kind}_${a.title}`.slice(0, 120)

/** Les phrases de sa transcription, regroupées en lignes courtes à lire face caméra. */
export function scriptFromTranscript(lines: { text: string }[], max = 10): string[] {
  const text = lines.map((l) => l.text).join(' ').replace(/\s+/g, ' ').trim()
  if (!text) return []
  const parts = text.match(/[^.!?…]+[.!?…]*/g) || [text]
  const out: string[] = []
  for (const p of parts.map((x) => x.trim()).filter(Boolean)) {
    const last = out[out.length - 1]
    if (last && last.length + p.length < 90) out[out.length - 1] = `${last} ${p}`
    else out.push(p)
    if (out.length >= max) break
  }
  return out
}

export function FilmSheet({ ask, takeId, onPay, onClose }: { ask?: FilmAsk; takeId?: string; onPay: (id: string) => void; onClose: () => void }) {
  const [take, setTake] = useState<Take | null>(null)
  const [err, setErr] = useState('')
  const [qr, setQr] = useState('')
  const started = useRef(false)

  // La prise : celle du lien (?take=), celle déjà créée pour cette demande, ou une nouvelle.
  useEffect(() => {
    if (started.current) return
    started.current = true
    const known = takeId || (ask ? sessionStorage.getItem(takeKey(ask)) : null)
    const load = (id: string) => fetch(`/api/maquette/take/${encodeURIComponent(id)}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null))
    // Le texte du reel copié : lu pendant que la fenêtre est déjà ouverte, 8 secondes au plus, sinon son résumé.
    const scriptOf = async (): Promise<string[]> => {
      if (!ask?.transcriptOf) return ask?.script || []
      const t = await fetch(`/api/maquette/transcript?url=${encodeURIComponent(ask.transcriptOf)}`, { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).catch(() => null)
      const lines = scriptFromTranscript(Array.isArray(t?.lines) ? t.lines : [])
      return lines.length ? [...(ask.intro ? [ask.intro] : []), ...lines] : ask.script
    }
    const create = async () => fetch('/api/maquette/take', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: ask?.kind, title: ask?.title, script: await scriptOf(), handle: ask?.handle }) })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Indisponible, réessaie dans un instant'); return j as Take })
    ;(async () => {
      try {
        let t: Take | null = known ? await load(known) : null
        if (!t && ask) { t = await create(); try { sessionStorage.setItem(takeKey(ask), t.id) } catch { /* rien */ } }
        if (!t) throw new Error('Ce lien ne marche plus')
        setTake(t)
      } catch (e) { setErr((e as Error).message) }
    })()
  }, [ask, takeId])

  const url = take && typeof window !== 'undefined' ? `${window.location.origin}/film/${take.id}` : ''
  useEffect(() => { if (url) QRCode.toString(url, { type: 'svg', margin: 1, width: 220, color: { dark: '#000000', light: '#ffffff' } }).then(setQr).catch(() => setQr('')) }, [url])

  // Tant que la vidéo n'est pas là, on regarde toutes les 3 secondes.
  useEffect(() => {
    if (!take || take.status !== 'waiting') return
    const t = setInterval(() => {
      fetch(`/api/maquette/take/${encodeURIComponent(take.id)}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j: Take | null) => { if (j && j.status !== 'waiting') setTake(j) }).catch(() => {})
    }, 3000)
    return () => clearInterval(t)
  }, [take])

  const ready = take && take.status !== 'waiting' && take.video_url
  const script = take?.script?.length ? take.script : ask?.script || []
  return (
    <Modal onClose={onClose} wide steady>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-empire">{ready ? 'Ta vidéo est arrivée' : 'Filme-toi sur ton téléphone'}</p>
      <h2 className="mt-1 text-balance text-2xl font-semibold leading-tight tracking-[-0.03em] sm:text-[1.8rem]">{take?.title || ask?.title || 'Ta vidéo'}</h2>
      {err && <p className="mt-4 text-[14px] text-red-300">{err}</p>}
      {!take && !err && <div className="flex h-60 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-empire" /></div>}

      {take && !ready && (
        <div className="mt-5 grid gap-6 sm:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center">
            {qr ? <div className="h-[220px] w-[220px] overflow-hidden rounded-2xl bg-white p-2" dangerouslySetInnerHTML={{ __html: qr }} /> : <div className="h-[220px] w-[220px] animate-pulse rounded-2xl bg-white/10" />}
            <p className="mt-3 max-w-[220px] text-center text-[13px] text-neutral-400">Scanne avec l’appareil photo de ton téléphone</p>
            <a href={url} className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-empire px-4 py-2.5 text-[14px] font-bold text-black sm:hidden"><Smartphone className="h-4 w-4" /> Me filmer maintenant</a>
            <p className="mt-4 flex items-center gap-2 text-[12.5px] text-neutral-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> En attente de ta vidéo…</p>
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-neutral-300">Sur ton téléphone, tu auras ce script sous les yeux :</p>
            {script.length
              ? <ol className="mt-2 max-h-[300px] space-y-1.5 overflow-y-auto pr-1">{script.map((l, i) => <li key={i} className="flex gap-2.5 rounded-xl bg-white/[0.04] p-2.5 text-[13.5px] leading-snug text-neutral-200"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold">{i + 1}</span>{l}</li>)}</ol>
              : <p className="mt-2 text-[13.5px] text-neutral-400">Parle face caméra, 90 secondes au plus.</p>}
            <p className="mt-4 text-[12.5px] leading-relaxed text-neutral-500">90 secondes au plus. Ta vidéo n’est publiée nulle part sans toi.</p>
          </div>
        </div>
      )}

      {ready && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
          <video src={take.video_url} controls playsInline autoPlay muted loop className="mx-auto max-h-[420px] w-auto max-w-[240px] rounded-2xl bg-black" />
          <div>
            <p className="text-[15px] leading-relaxed text-neutral-300">Elle est gardée. Pour qu’Empire la monte et la publie, choisis ton offre : dès ton compte ouvert, elle est dans ton calendrier Empire.</p>
            <button type="button" onClick={() => onPay(take.id)} className="offer-shine mt-4 inline-flex items-center gap-2 rounded-xl bg-empire px-5 py-3 font-bold text-black transition hover:brightness-110">Qu’Empire la monte et la publie <ArrowRight className="h-4 w-4" /></button>
          </div>
        </motion.div>
      )}
    </Modal>
  )
}
