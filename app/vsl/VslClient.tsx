'use client'

import { useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, Check, ArrowRight, ChevronDown, RotateCcw } from 'lucide-react'
import { trackAmplitude } from '@/lib/amplitude'
import { startFreeTrial, TRIAL_ENDED, TRIAL_TERMS_FR } from '@/lib/startTrial'
import { CTA_PRIMARY, CTA_SECONDARY, CtaPair } from '@/components/ui/cta'
import VideoEmailGate, { adoptEmailFromUrl, storedVideoEmail } from '@/components/VideoEmailGate'
import { AudioPlayerCard, TextVersionSection, ExitFormatsPopup } from '@/components/ListenReadFormats'
import { SCRIPT_SECTIONS, READ_MINUTES } from './vslScript'

// La VSL « L'équation de la visibilité avec l'IA » (29 min 30), hébergée sur
// le bucket public comme l'audio : le lecteur maison garde tout (porte email,
// reprise, suivi du temps regardé) sans le moindre habillage YouTube ou Loom.
const VIDEO_URL =
  'https://aaaaktbefgvyokfrzrmb.supabase.co/storage/v1/object/public/user-files/public-assets/vsl/v2/equation-visibilite.mp4'
const POSTER_URL =
  'https://aaaaktbefgvyokfrzrmb.supabase.co/storage/v1/object/public/user-files/public-assets/vsl/v2/poster.jpg'
const VIDEO_TITLE = 'L\u2019équation de la visibilité avec l\u2019IA'
const PROGRESS_MARKS = [25, 50, 75, 95]
// Lecture en accéléré par défaut (choix de Kevin, 20 novembre 2026) : la vidéo
// de 29 min 30 se regarde en ~24 min 30. Le spectateur peut toujours changer.
const DEFAULT_SPEED = 1.2
const SPEEDS = [1, 1.2, 1.5, 1.75, 2]
const speedLabel = (v: number) => `${String(v).replace('.', ',')}x`

// L'offre du live (app, /join/internet?offer=live) : 300 € de moins par mois
// pendant 3 mois, sur Growth ou Scale, pendant 72 h à partir de la première
// visite d'un email. L'email donné pour la vidéo part avec le lien, la page
// ne le redemande pas.
// Les boutons de l'offre n'apparaissent qu'après 10 min de vidéo
// réellement regardées (avancer dans la barre ne compte pas).
const WATCHED_KEY = 'empire_vsl_watched_v1'
// Mêmes portraits locaux que le hero de la home et /demo (public/creators).
const VSL_CREATORS = [
  { name: 'Alex Hormozi', img: '/creators/hormozi.jpg' },
  { name: 'Matt Gray', img: '/creators/gray.jpg' },
  { name: 'Ali Abdaal', img: '/creators/abdaal.webp' },
  { name: 'Justin Welsh', img: '/creators/welsh.webp' },
  { name: 'Dan Koe', img: '/creators/koe.webp' },
]
const WHAT_YOU_GET = [
  {
    title: 'Des idées prêtes à filmer',
    text: 'Chaque semaine, Empire te propose des sujets tirés de ton actu, de tes notes Telegram et de ce qui marche chez tes concurrents.',
  },
  {
    title: 'Les formats qui font des vues',
    text: 'Classement, Devine, Pour ou contre, Réagir à une vidéo, Citation, Actu : tu choisis, tu donnes ton avis, l\u2019app monte.',
  },
  {
    title: 'Publié partout, suivi jusqu\u2019à la vente',
    text: 'Un clic pour publier sur tes réseaux, et un lien qui compte les clics, les leads et les rendez-vous qu\u2019il t\u2019apporte.',
  },
]

const FAQ = [
  {
    trial: true,
    q: 'L\u2019essai est gratuit ?',
    a: 'Oui. Tu as 7 jours et 500 crédits pour créer tes premiers contenus. Si tu arrêtes avant, tu ne paies rien. L\u2019abonnement Growth (499 €/mois) démarre au 8e jour, ou plus tôt si tu utilises plus que tes 500 crédits : tu paies seulement quand tu veux aller au-delà.',
  },
  {
    trial: true,
    q: 'Pourquoi une carte pour un essai gratuit ?',
    a: 'Pour que tu ne sois jamais bloqué : si tu dépasses tes 500 crédits ou si tu restes après 7 jours, l\u2019abonnement démarre sans coupure. Tant que tu restes dans l\u2019essai, rien n\u2019est prélevé.',
  },
  {
    q: 'Ça me prend combien de temps ?',
    a: 'Environ 1 heure par semaine : tu choisis tes idées, tu donnes ton avis ou tu filmes une prise. Le texte, le montage et la publication sont faits pour toi.',
  },
  {
    q: 'Je dois passer devant la caméra ?',
    a: 'Non. Une actu devient un post LinkedIn illustré, une citation se pose sur une de tes vidéos, et une vidéo virale peut être refaite avec ton visage et ta voix. Ton avis suffit.',
  },
  {
    q: 'Je préfère en parler avant',
    a: 'Demande une démo : on regarde ta situation et on te dit si Empire est fait pour toi, sans engagement. Pour une question rapide, écris à kevin@empire-internet.com.',
  },
]

// L'email est demandé avant la lecture (choix de Kevin, 17 octobre 2026).
// La même porte email vaut pour les trois formats : vidéo, texte, audio.
const TIME_KEY = 'empire_vsl_time_v1'
const AUDIO_TIME_KEY = 'empire_vsl_audio_time_v1'
const TEXT_POS_KEY = 'empire_vsl_text_pos_v1'

// L'audio de la VSL (extrait de la vidéo, 64 kbit/s mono), hébergé sur le
// bucket public `user-files` comme les autres assets publics d'Empire.
const AUDIO_URL =
  'https://aaaaktbefgvyokfrzrmb.supabase.co/storage/v1/object/public/user-files/public-assets/vsl/v2/equation-visibilite-audio.mp3'

function readStore(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStore(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // navigation privée : la page marche sans
  }
}

function VideoPlayer({
  onPlayingChange,
  onWatched,
}: {
  onPlayingChange?: (playing: boolean) => void
  onWatched?: (seconds: number) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const sentRef = useRef<Set<number>>(new Set())
  const lastTimeRef = useRef<number | null>(null)
  const watchedRef = useRef(0)
  const onWatchedRef = useRef(onWatched)
  onWatchedRef.current = onWatched
  const unlockedRef = useRef(false)
  const [askEmail, setAskEmail] = useState(false)
  const [started, setStarted] = useState(false)
  const [startAt, setStartAt] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(DEFAULT_SPEED)
  const [speedOpen, setSpeedOpen] = useState(false)
  const [muted, setMuted] = useState(false)
  // iPhone Safari n'a pas l'API Fullscreen sur un élément : on retombe
  // alors sur un faux plein écran CSS, qui garde nos commandes (pas de barre).
  const [pseudoFull, setPseudoFull] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    unlockedRef.current = adoptEmailFromUrl('empire')
    watchedRef.current = Number(readStore(WATCHED_KEY)) || 0
    setStartAt(Number(readStore(TIME_KEY)) || 0)
  }, [])

  useEffect(() => {
    onPlayingChange?.(isPlaying)
  }, [isPlaying, onPlayingChange])

  const onLoadedMetadata = () => {
    const v = videoRef.current
    if (!v) return
    setDuration(v.duration || 0)
    if (startAt > 0 && startAt < (v.duration || Infinity) - 5) v.currentTime = startAt
    v.playbackRate = speed
    void v.play().catch(() => {})
  }

  const onTimeUpdate = () => {
    const v = videoRef.current
    if (!v) return
    const t = v.currentTime
    // Temps regardé : seulement l'avance normale de la lecture, jamais un saut.
    const prev = lastTimeRef.current
    lastTimeRef.current = t
    if (prev !== null && !v.paused) {
      const delta = t - prev
      if (delta > 0 && delta < 3) {
        watchedRef.current += delta
        writeStore(WATCHED_KEY, String(Math.floor(watchedRef.current)))
        onWatchedRef.current?.(watchedRef.current)
      }
    }
    setCurrent(t)
    if (v.duration) setDuration(v.duration)
    if (t > 0 && !v.ended) writeStore(TIME_KEY, String(Math.floor(t)))
    if (!v.duration) return
    const pct = (t / v.duration) * 100
    for (const mark of PROGRESS_MARKS) {
      if (pct >= mark && !sentRef.current.has(mark)) {
        sentRef.current.add(mark)
        trackAmplitude('vsl_video_progress', { percent: mark })
      }
    }
  }

  const onEnded = () => {
    setIsPlaying(false)
    trackAmplitude('vsl_video_progress', { percent: 100 })
    // Vue jusqu'au bout : la prochaine visite repart du début.
    writeStore(TIME_KEY, '0')
  }

  const start = () => {
    // L'email a pu être donné après le montage, via la porte texte ou audio.
    if (!unlockedRef.current) unlockedRef.current = Boolean(storedVideoEmail())
    if (!unlockedRef.current) {
      setAskEmail(true)
      trackAmplitude('vsl_email_gate_shown', { funnel: 'empire' })
      return
    }
    setStarted(true)
    trackAmplitude('vsl_video_played', startAt > 0 ? { resumed_at: startAt } : undefined)
  }

  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) void v.play().catch(() => {})
    else v.pause()
  }

  const chooseSpeed = (next: number) => {
    const v = videoRef.current
    if (v) v.playbackRate = next
    setSpeed(next)
    setSpeedOpen(false)
    trackAmplitude('vsl_speed_changed', { speed: next })
  }

  const seekBack = () => {
    const v = videoRef.current
    if (!v) return
    const to = Math.max(0, v.currentTime - 10)
    v.currentTime = to
    lastTimeRef.current = to
    writeStore(TIME_KEY, String(Math.floor(to)))
  }

  const toggleMute = () => {
    const v = videoRef.current
    if (!v) return
    v.muted = !muted
    setMuted(!muted)
  }

  const toggleFullscreen = () => {
    const el = containerRef.current
    if (!el) return
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
      return
    }
    if (pseudoFull) {
      setPseudoFull(false)
      return
    }
    if (typeof el.requestFullscreen === 'function') {
      el.requestFullscreen().catch(() => setPseudoFull(true))
    } else {
      setPseudoFull(true)
    }
  }

  // En faux plein écran, la page derrière ne défile pas.
  useEffect(() => {
    if (!pseudoFull) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [pseudoFull])

  const unlock = () => {
    unlockedRef.current = true
    setAskEmail(false)
    setStarted(true)
    trackAmplitude('vsl_video_played', startAt > 0 ? { resumed_at: startAt } : undefined)
  }

  return (
    <div
      ref={containerRef}
      className={pseudoFull
        ? 'fixed inset-0 z-[100] w-auto bg-black overflow-hidden'
        : 'relative w-full aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black shadow-[0_0_60px_-12px_rgb(var(--empire-rgb)_/_0.25)]'}
    >
      {started ? (
        <>
          <video
            ref={videoRef}
            src={VIDEO_URL}
            poster={POSTER_URL}
            playsInline
            preload="auto"
            onLoadedMetadata={onLoadedMetadata}
            onTimeUpdate={onTimeUpdate}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={onEnded}
            className="pointer-events-none absolute inset-0 h-full w-full bg-black object-contain"
          />
          {/* Couche cliquable : nos commandes, rien d'autre. */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Lecture'}
            className="absolute inset-0 z-10 w-full h-full"
          >
            {!isPlaying && <span className="absolute inset-0 bg-black/40" />}
            {!isPlaying && (
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-16 h-16 rounded-full bg-empire text-black shadow-xl">
                <Play className="w-7 h-7 ml-1" fill="currentColor" />
              </span>
            )}
          </button>
          <div className="absolute bottom-0 inset-x-0 z-10 px-3 pb-2 pt-6 bg-gradient-to-t from-black/80 to-transparent">
          {/* Pas de barre de progression ni de durée : le spectateur reste
              dans la vidéo au lieu de regarder ce qu'il lui reste. La reprise
              là où on s'était arrêté continue de marcher en coulisses. */}
          <div className="flex items-center justify-between gap-2">
            <div className="mr-auto flex items-center gap-1">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Lecture'}
                className="flex items-center justify-center w-9 h-9 rounded-full text-white hover:bg-white/10"
              >
                {isPlaying ? <Pause className="w-5 h-5" fill="currentColor" /> : <Play className="w-5 h-5" fill="currentColor" />}
              </button>
              {/* On peut revenir en arrière (revoir un passage), jamais avancer :
                  le lecteur reste sans barre ni saut vers l'avant. */}
              <button
                type="button"
                onClick={seekBack}
                aria-label="Revenir 10 secondes en arrière"
                className="relative flex items-center justify-center w-9 h-9 rounded-full text-white hover:bg-white/10"
              >
                <RotateCcw className="w-5 h-5" />
                <span className="absolute text-[8px] font-bold leading-none mt-px">10</span>
              </button>
            </div>
            <div className="flex items-center gap-1">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSpeedOpen((o) => !o)}
                  aria-label="Vitesse de lecture"
                  aria-expanded={speedOpen}
                  className={`h-9 min-w-[3.25rem] px-3 rounded-full text-sm font-bold transition ${speed !== 1 ? 'bg-empire text-black' : 'text-white bg-white/10 hover:bg-white/20'}`}
                >
                  {speedLabel(speed)}
                </button>
                {speedOpen && (
                  <div className="absolute bottom-full right-0 mb-2 flex flex-row rounded-xl border border-white/10 bg-[#111] p-1 shadow-xl">
                    {SPEEDS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => chooseSpeed(v)}
                        className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap ${v === speed ? 'bg-empire text-black' : 'text-white hover:bg-white/10'}`}
                      >
                        {speedLabel(v)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Activer le son' : 'Couper le son'}
                className="flex items-center justify-center w-9 h-9 rounded-full text-white hover:bg-white/10"
              >
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={pseudoFull ? 'Quitter le plein écran' : 'Plein écran'}
                className="flex items-center justify-center w-9 h-9 rounded-full text-white hover:bg-white/10"
              >
                {pseudoFull ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
          </div>
        </>
      ) : (
        <>
        <button
          type="button"
          onClick={start}
          aria-label="Lancer la vidéo"
          className="group absolute inset-0 w-full h-full"
        >
          <img
            src={POSTER_URL}
            alt={VIDEO_TITLE}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <span className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors" />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-20 h-20 rounded-full bg-empire text-black shadow-xl group-hover:scale-105 transition-transform">
            <Play className="w-9 h-9 ml-1" fill="currentColor" />
          </span>
          {startAt > 0 && (
            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-xs text-white">
              Reprendre là où tu t’es arrêté
            </span>
          )}
        </button>
        {askEmail && (
          <VideoEmailGate
            funnel="empire"
            title="Où on t’envoie la formule ?"
            subtitle="Ton email, et la vidéo démarre tout de suite."
            onUnlocked={unlock}
          />
        )}
        </>
      )}
    </div>
  )
}

// Pas d'attente : les deux choix sont visibles dès l'arrivée sur la page.
function Ctas({ location }: { location: string }) {
  const [loading, setLoading] = useState(false)

  const startTrial = () => {
    if (loading) return
    setLoading(true)
    trackAmplitude('vsl_trial_clicked', { location })
    void startFreeTrial()
  }

  return (
    <div className="w-full max-w-xl mx-auto">
      <CtaPair
        fr
        demoFirst
        primary={
          <a
            href="/join-us"
            onClick={() => trackAmplitude('empire_call_clicked', { source: `vsl_${location}` })}
            className={CTA_PRIMARY}
          >
            Réserver ma démo
            <ArrowRight className="w-5 h-5" />
          </a>
        }
        secondary={
          <button type="button" onClick={startTrial} disabled={loading} className={CTA_SECONDARY}>
            {loading ? 'Ouverture…' : 'Analyser mon compte'}
          </button>
        }
      />
      {/* La règle complète, plus petite, sous la ligne courte. */}
      <p className="mt-3 text-balance text-center text-xs leading-relaxed text-neutral-500">{TRIAL_TERMS_FR.replace(/(\d+e?) (?=jours?|crédits|€)/g, '$1\u00a0').replace(/ :/g, '\u00a0:')}</p>
    </div>
  )
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-white/10">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-4 py-4 text-left font-semibold text-white"
      >
        {q}
        <ChevronDown className={`w-5 h-5 shrink-0 text-neutral-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <p className="pb-4 text-neutral-400 text-sm leading-relaxed">{a}</p>}
    </div>
  )
}

export default function VslClient() {
  const [textOpen, setTextOpen] = useState(false)
  const [audioOpen, setAudioOpen] = useState(false)
  const [popupOpen, setPopupOpen] = useState(false)
  const [gateFor, setGateFor] = useState<'text' | 'audio' | null>(null)
  const [videoPlaying, setVideoPlaying] = useState(false)
  const [, setWatched] = useState(0)

  useEffect(() => {
    setWatched(Number(readStore(WATCHED_KEY)) || 0)
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const emp = params.get('emp')
    if (emp) sessionStorage.setItem('emp', emp)
    trackAmplitude('vsl_viewed', { has_emp: Boolean(emp) || undefined })
  }, [])

  const reveal = (kind: 'text' | 'audio') => {
    setGateFor(null)
    setPopupOpen(false)
    if (kind === 'text') {
      setTextOpen(true)
      trackAmplitude('vsl_text_opened')
    } else {
      setAudioOpen(true)
      trackAmplitude('vsl_audio_opened')
      requestAnimationFrame(() => {
        document.getElementById('version-audio')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }
  }

  // Même porte email que la vidéo : un email donné pour un format ouvre les trois.
  const pickFormat = (kind: 'text' | 'audio') => {
    if (!storedVideoEmail()) {
      setGateFor(kind)
      trackAmplitude('vsl_email_gate_shown', { funnel: 'empire', format: kind })
      return
    }
    reveal(kind)
  }

  // « Pas le temps ? Lis-la ou écoute-la » : la carte s'ouvre seulement au
  // clic sur le lien sous les boutons. Plus d'ouverture automatique en exit
  // intent (10 novembre 2026, Kevin : les popups détournent des boutons).
  const openFormats = () => {
    setPopupOpen(true)
    trackAmplitude('vsl_formats_link_clicked')
  }

  const closePopup = () => {
    setPopupOpen(false)
    setGateFor(null)
  }

  return (
    <main className="min-h-screen bg-black text-white overflow-x-hidden">
      <Script
        src="https://widget.senja.io/widget/a7bf7e4a-0f3b-4751-8190-849f83d16306/platform.js"
        strategy="lazyOnload"
      />
      <div className="absolute inset-x-0 top-0 h-[600px] bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,rgb(var(--empire-rgb)_/_0.10),transparent)] pointer-events-none" />

      <section className="relative pt-24 pb-10 md:pb-16">
        <div className="container max-w-4xl mx-auto px-4">
          <h1 className="text-center text-3xl sm:text-4xl md:text-5xl font-bold leading-tight mb-6">
            Dans 30 jours, tout ton marché te connaîtra après avoir regardé <span className="text-empire">cette vidéo</span>&nbsp;:
          </h1>

          {/* Largeur bornée par la hauteur d'écran : les boutons et la ligne
              d'essai restent au-dessus de la ligne de flottaison (ordinateur
              1280 × 720 compris). */}
          <div className="mx-auto w-full max-w-[max(18rem,calc((100svh-24rem)*16/9))] md:max-w-[max(18rem,calc((100svh-27rem)*16/9))]">
            <VideoPlayer onPlayingChange={setVideoPlaying} onWatched={setWatched} />
          </div>

          {audioOpen && (
            <div id="version-audio">
              <AudioPlayerCard
                src={AUDIO_URL}
                title={VIDEO_TITLE}
                storageKey={AUDIO_TIME_KEY}
                eventPrefix="vsl_audio"
                accent="empire"
                fallbackDuration="29:30"
              />
            </div>
          )}

          <div className="mt-6">
            <Ctas location="top" />
          </div>

          {/* Preuve sous les boutons : même pastille que la home et /demo. */}
          <div className="mt-6 flex justify-center">
            <div className="flex max-w-full items-center gap-3 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 pl-2 sm:gap-4">
              <div className="flex shrink-0 -space-x-2">
                {VSL_CREATORS.map((c) => (
                  <img key={c.name} src={c.img} alt={c.name} title={c.name} width={40} height={40} loading="lazy" className="h-9 w-9 rounded-full border-2 border-black bg-neutral-800 object-cover sm:h-10 sm:w-10" />
                ))}
              </div>
              <span className="text-left text-[11px] leading-snug text-neutral-300 sm:text-xs">
                Ils utilisent cette formule. <span className="text-neutral-500">Prête à utiliser pour toi.</span>
              </span>
            </div>
          </div>

          {!textOpen && !audioOpen && (
            <p className="mt-4 text-center text-sm text-neutral-400">
              Pas le temps de tout regarder ?{' '}
              <button type="button" onClick={openFormats} className="inline-flex min-h-11 items-center font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
                Lis-la ou écoute-la
              </button>
            </p>
          )}
        </div>
      </section>

      <ExitFormatsPopup
        open={popupOpen}
        accent="empire"
        title="Tu n’as pas le temps de regarder la vidéo en entier ?"
        subtitle="La même formule, dans le format qui te va."
        readTitle={`Lire la version texte (${READ_MINUTES} min)`}
        readSub="Le script complet, scannable : titres, chiffres, mêmes offres."
        listenTitle="Écouter en podcast"
        listenSub="L’audio continue téléphone verrouillé, et reprend où tu t’arrêtes."
        onPick={pickFormat}
        onClose={closePopup}
        gate={
          gateFor ? (
            <VideoEmailGate
              funnel="empire"
              title="Où on t’envoie la formule ?"
              subtitle={
                gateFor === 'text'
                  ? 'Ton email, et la version texte s’affiche tout de suite.'
                  : 'Ton email, et l’audio démarre tout de suite.'
              }
              cta={gateFor === 'text' ? 'Lire' : 'Écouter'}
              onUnlocked={() => reveal(gateFor)}
            />
          ) : undefined
        }
      />

      {textOpen && (
        <TextVersionSection
          sections={SCRIPT_SECTIONS}
          storageKey={TEXT_POS_KEY}
          eventPrefix="vsl_text"
          accent="empire"
          heading="La vidéo, en page écrite"
          intro={`Les mêmes idées, les mêmes chiffres, les mêmes offres, environ ${READ_MINUTES} minutes de lecture. Ta position est retenue : tu reprends où tu t’es arrêté.`}
          renderCta={(location) => <Ctas location={location} />}
        />
      )}

      <section className="relative py-12 md:py-16">
        <div className="container max-w-5xl mx-auto px-4">
          <h2 className="text-center text-2xl md:text-3xl font-bold mb-2">{TRIAL_ENDED ? 'Des sujets prêts, des formats qui font des vues, une publication suivie jusqu’à la vente' : 'Ce que tu testes pendant 7 jours'}</h2>
          <p className="text-center text-neutral-400 mb-8">La formule de la vidéo, appliquée pour toi</p>
          <div className="grid gap-4 md:grid-cols-3">
            {WHAT_YOU_GET.map((item, i) => (
              <div key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-empire text-black text-sm font-bold mb-4">{i + 1}</span>
                <h3 className="font-bold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-neutral-400 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative py-12 md:py-16 bg-gradient-to-b from-black via-[#0f0f0f] to-black">
        <div className="container max-w-5xl mx-auto px-4">
          <h2 className="text-center text-2xl md:text-3xl font-bold mb-2">Ce qu&apos;en disent les clients</h2>
          <p className="text-center text-neutral-400 mb-8">Des entrepreneurs qui publient avec Empire</p>
          <div
            className="senja-embed"
            data-id="a7bf7e4a-0f3b-4751-8190-849f83d16306"
            data-mode="shadow"
            data-lazyload="false"
            style={{ display: 'block', width: '100%' }}
          />
        </div>
      </section>

      <section className="relative py-12 md:py-16">
        <div className="container max-w-2xl mx-auto px-4">
          <h2 className="text-center text-2xl md:text-3xl font-bold mb-6">Questions fréquentes</h2>
          <div className="border-t border-white/10">
            {FAQ.filter((f) => !(TRIAL_ENDED && 'trial' in f)).map((f) => (
              <FaqItem key={f.q} q={f.q} a={f.a} />
            ))}
          </div>
        </div>
      </section>

      <section className="relative pb-20 pt-4">
        <div className="container max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-6">Prêt à appliquer la formule ?</h2>
          <Ctas location="bottom" />
        </div>
      </section>
    </main>
  )
}
