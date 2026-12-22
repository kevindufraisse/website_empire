'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Camera, Check, Loader2, RotateCcw, Square, Upload } from 'lucide-react'

/**
 * La page ouverte en scannant le QR code du site : le script sous les yeux, la caméra du téléphone,
 * 90 secondes au plus. Après son accord, la vidéo part directement vers le stockage d'Empire
 * (adresse signée), puis elle apparaît sur l'ordinateur. Monter et publier se débloque en payant.
 */

type Take = { id: string; status: 'waiting' | 'uploaded' | 'claimed'; kind: string; handle: string | null; title: string | null; script: string[]; video_url?: string }
type Step = 'load' | 'missing' | 'intro' | 'rec' | 'review' | 'send' | 'sent'

const MAX_SECONDS = 90
const pickMime = () => {
  if (typeof MediaRecorder === 'undefined') return null
  for (const m of ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm']) if (MediaRecorder.isTypeSupported(m)) return m
  return null
}
const baseType = (m: string) => (m.startsWith('video/mp4') ? 'video/mp4' : m.startsWith('video/quicktime') ? 'video/quicktime' : 'video/webm')

export default function FilmClient({ id }: { id: string }) {
  const [take, setTake] = useState<Take | null>(null)
  const [step, setStep] = useState<Step>('load')
  const [err, setErr] = useState('')
  const [clip, setClip] = useState<{ blob: Blob; url: string; type: string } | null>(null)
  const [consent, setConsent] = useState(false)
  const [progress, setProgress] = useState(0)
  const [secs, setSecs] = useState(0)
  const [recording, setRecording] = useState(false)
  const live = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const file = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch(`/api/maquette/take/${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((t: Take | null) => { if (t?.id) { setTake(t); setStep(t.status === 'waiting' ? 'intro' : 'sent') } else setStep('missing') })
      .catch(() => setStep('missing'))
  }, [id])
  useEffect(() => () => { stream.current?.getTracks().forEach((t) => t.stop()); if (timer.current) clearInterval(timer.current) }, [])

  const stopCamera = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null }
  const openCamera = async () => {
    setErr('')
    if (!pickMime() || !navigator.mediaDevices?.getUserMedia) { file.current?.click(); return }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1920 } }, audio: true })
      setStep('rec')
      requestAnimationFrame(() => { if (live.current) { live.current.srcObject = stream.current; live.current.play().catch(() => {}) } })
    } catch {
      setErr('La caméra n’a pas pu s’ouvrir. Autorise-la, ou choisis une vidéo déjà filmée.')
    }
  }
  const start = () => {
    const mime = pickMime()
    if (!stream.current || !mime) return
    const chunks: Blob[] = []
    const r = new MediaRecorder(stream.current, { mimeType: mime })
    r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    r.onstop = () => {
      setRecording(false)
      const type = baseType(mime)
      const blob = new Blob(chunks, { type })
      setClip({ blob, url: URL.createObjectURL(blob), type })
      stopCamera()
      setStep('review')
    }
    rec.current = r
    r.start(1000)
    setSecs(0)
    setRecording(true)
    timer.current = setInterval(() => setSecs((s) => s + 1), 1000)
  }
  useEffect(() => { if (recording && secs >= MAX_SECONDS) stop() }, [recording, secs]) // eslint-disable-line react-hooks/exhaustive-deps
  const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; if (rec.current?.state === 'recording') rec.current.stop() }
  const onFile = (f?: File | null) => {
    if (!f) return
    if (!/^video\//.test(f.type)) { setErr('Choisis une vidéo.'); return }
    setClip({ blob: f, url: URL.createObjectURL(f), type: f.type })
    setStep('review')
  }
  const retake = () => { if (clip) URL.revokeObjectURL(clip.url); setClip(null); setConsent(false); setStep('intro') }

  const send = async () => {
    if (!clip || !consent) return
    setErr(''); setStep('send'); setProgress(0)
    try {
      const r = await fetch(`/api/maquette/take/${encodeURIComponent(id)}/upload`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: clip.type, size: clip.blob.size, consent: true }) })
      const j = (await r.json().catch(() => ({}))) as { upload_url?: string; error?: string }
      if (!j.upload_url) throw new Error(j.error || 'Envoi impossible, réessaie')
      await new Promise<void>((ok, ko) => {
        const x = new XMLHttpRequest()
        x.open('PUT', j.upload_url!)
        x.setRequestHeader('content-type', clip.type)
        x.upload.onprogress = (e) => { if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100)) }
        x.onload = () => (x.status >= 200 && x.status < 300 ? ok() : ko(new Error('Envoi interrompu, réessaie')))
        x.onerror = () => ko(new Error('Envoi interrompu, réessaie'))
        x.send(clip.blob)
      })
      let done: Take | null = null
      for (let i = 0; i < 4 && !done; i += 1) {
        const d = await fetch(`/api/maquette/take/${encodeURIComponent(id)}/done`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
        if (d.ok) done = await d.json()
        else await new Promise((w) => setTimeout(w, 1500))
      }
      if (!done) throw new Error('La vidéo n’est pas arrivée, réessaie')
      setTake(done)
      setStep('sent')
    } catch (e) {
      setErr((e as Error).message || 'Envoi impossible, réessaie')
      setStep('review')
    }
  }

  const script = take?.script || []
  return (
    <main className="min-h-[100dvh] bg-[#0a0a0b] text-white">
      <style dangerouslySetInnerHTML={{ __html: '[data-chrome="header"],[data-chrome="header"] *,[data-chrome="footer"],[data-chrome="footer"] *{display:none!important}' }} />
      <input ref={file} type="file" accept="video/*" capture="user" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />

      {step === 'load' && <div className="flex min-h-[100dvh] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-[#dafc68]" /></div>}

      {step === 'missing' && (
        <div className="mx-auto max-w-md px-6 pt-24 text-center">
          <p className="text-xl font-semibold">Ce lien ne marche plus</p>
          <p className="mt-2 text-neutral-400">Retourne sur le site et scanne le nouveau QR code.</p>
          <a href="/" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#dafc68] px-5 py-3 font-bold text-black">Aller sur le site <ArrowRight className="h-4 w-4" /></a>
        </div>
      )}

      {step === 'intro' && take && (
        <div className="mx-auto max-w-md px-5 pb-32 pt-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#dafc68]">{take.handle ? `Pour @${take.handle}` : 'Empire'}</p>
          <h1 className="mt-1 text-[1.7rem] font-semibold leading-tight tracking-[-0.03em]">{take.title || 'Filme-toi'}</h1>
          <p className="mt-2 text-[14px] text-neutral-400">Lis ton script une fois, puis filme-toi face caméra. {MAX_SECONDS} secondes au plus.</p>
          {script.length > 0 && (
            <ol className="mt-5 space-y-2.5">
              {script.map((l, i) => (
                <li key={i} className="flex gap-3 rounded-2xl bg-white/[0.05] p-3.5 text-[15px] leading-snug">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#dafc68] text-[12px] font-bold text-black">{i + 1}</span>{l}
                </li>
              ))}
            </ol>
          )}
          {err && <p className="mt-4 text-[14px] text-red-300">{err}</p>}
          <div className="fixed inset-x-0 bottom-0 space-y-2 bg-gradient-to-t from-[#0a0a0b] via-[#0a0a0b] to-transparent px-5 pb-6 pt-10">
            <button type="button" onClick={openCamera} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#dafc68] py-4 text-[17px] font-bold text-black"><Camera className="h-5 w-5" /> Ouvrir la caméra</button>
            <button type="button" onClick={() => file.current?.click()} className="flex w-full items-center justify-center gap-2 py-2 text-[14px] text-neutral-400 underline underline-offset-4"><Upload className="h-4 w-4" /> Choisir une vidéo déjà filmée</button>
          </div>
        </div>
      )}

      {step === 'rec' && (
        <div className="fixed inset-0 bg-black">
          <video ref={live} muted playsInline className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
          {script.length > 0 && (
            <div className="absolute inset-x-0 top-0 max-h-[42%] overflow-y-auto bg-gradient-to-b from-black/85 via-black/60 to-transparent px-5 pb-10 pt-6">
              {script.map((l, i) => <p key={i} className="mb-2 text-[19px] font-semibold leading-snug text-white [text-shadow:0_1px_3px_rgba(0,0,0,.8)]">{l}</p>)}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 pb-10">
            <span className="rounded-full bg-black/60 px-3 py-1 text-[14px] font-semibold tabular-nums">{recording ? `● ${secs} sur ${MAX_SECONDS} secondes` : 'Prêt'}</span>
            {recording
              ? <button type="button" aria-label="Arrêter" onClick={stop} className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-red-500"><Square className="h-7 w-7 fill-white text-white" /></button>
              : <button type="button" aria-label="Filmer" onClick={start} className="h-20 w-20 rounded-full border-4 border-white bg-red-500" />}
          </div>
        </div>
      )}

      {(step === 'review' || step === 'send') && clip && (
        <div className="mx-auto max-w-md px-5 pb-10 pt-6">
          <video src={clip.url} controls playsInline className="mx-auto max-h-[52dvh] w-auto rounded-2xl bg-black" />
          <label className="mt-5 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-[14px] leading-snug text-neutral-200">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#dafc68]" />
            J’accepte qu’Empire garde cette vidéo pour la monter. Elle n’est publiée nulle part sans moi.
          </label>
          {err && <p className="mt-3 text-[14px] text-red-300">{err}</p>}
          <button type="button" disabled={!consent || step === 'send'} onClick={send} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#dafc68] py-4 text-[17px] font-bold text-black disabled:opacity-40">
            {step === 'send' ? <><Loader2 className="h-5 w-5 animate-spin" /> Envoi… {progress} %</> : <>Envoyer à Empire <ArrowRight className="h-5 w-5" /></>}
          </button>
          {step === 'review' && <button type="button" onClick={retake} className="mt-2 flex w-full items-center justify-center gap-2 py-2 text-[14px] text-neutral-400"><RotateCcw className="h-4 w-4" /> Refaire</button>}
        </div>
      )}

      {step === 'sent' && take && (
        <div className="mx-auto max-w-md px-6 pt-20 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#dafc68]"><Check className="h-7 w-7 text-black" strokeWidth={3} /></span>
          <p className="mt-5 text-2xl font-semibold tracking-[-0.02em]">Ta vidéo est arrivée</p>
          <p className="mt-2 text-[15px] text-neutral-400">Regarde ton ordinateur : elle y est. Pour qu’Empire la monte et la publie, choisis ton offre.</p>
          <a href={`/?take=${encodeURIComponent(take.id)}`} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#dafc68] px-5 py-3 font-bold text-black">Continuer sur ce téléphone <ArrowRight className="h-4 w-4" /></a>
        </div>
      )}
    </main>
  )
}
