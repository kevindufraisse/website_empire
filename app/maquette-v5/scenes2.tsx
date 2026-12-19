'use client'

/**
 * MAQUETTE V5 : les scènes « Idées en vues » et « Vues en abonnés ».
 * Les vidéos, les photos et les vues affichées viennent du compte de Kevin (public/maquette-v5).
 * Les comptes de la veille sont ceux qu'il suit, avec leurs vues relevées le 4 décembre 2026.
 * Dans chaque scène, le curseur « Empire » fait le travail à l'écran.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Bookmark, Check, CircleHelp, Clapperboard, Copy, Eye, EyeOff, Heart, Home, Layers, ListChecks, ListOrdered, MessageCircle, Mic, Grid3x3, Image as ImageIcon, MoreVertical, MousePointer2, PenLine, Play, RotateCw, Scale, Scissors, Search, Send, SquarePlus, Type, Video } from 'lucide-react'
import { NetIcon, type Net } from '../maquette-v2/ui'
import { SocialIcons } from '@/components/ui/social-icons'
import { Aim, AppScreen, Avatar, Clip, Count, Cursor, Detect, Dots, Img, KEVIN, MediaLoading, Layer, Pill, Reel, Rise, Shimmer, Typed, card, ease, useAfter, useSeq, useSteps, type SceneProps } from './phone'
import { realJob, useProfile, thresholdFor, shortCaption, captionedPosts, useCompetitors, fmtStat, scoreFor, unitOf, ladderFor, useInsight, useViral } from './profile'

const A = '/maquette-v5'
const fr = (n: number) => n.toLocaleString('fr-FR').replace(/ /g, ' ')

/** Une icône de réseau lisible sur écran clair. Les logos blancs (threads, twitter, tiktok) restent sur fond noir ; les logos colorés passent sur fond blanc pour ne pas être étouffés. */
export type NetLike = Net | 'substack'
export function NetDot({ n, size = 26 }: { n: NetLike; size?: number }) {
  const whiteOnDark = n === 'threads' || n === 'twitter' || n === 'tiktok'
  const extra = n === 'substack'
  const Icon = extra ? SocialIcons.substack : null
  return (
    <span style={{ width: size, height: size }} className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg [&>span]:bg-transparent ${whiteOnDark ? 'bg-[#111]' : 'bg-white ring-1 ring-black/[0.08]'}`}>
      {extra && Icon ? <Icon /> : <NetIcon n={n as Net} />}
    </span>
  )
}

export function Tick({ delay = 0 }: { delay?: number }) {
  return (
    <span className="relative flex h-[18px] w-[18px] shrink-0">
      <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: [0.6, 2.4], opacity: [0.7, 0] }} transition={{ duration: 0.6, delay: delay + 0.08, ease: 'easeOut' }} className="absolute inset-0 rounded-full bg-empire" />
      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 22, delay }} className="relative flex h-[18px] w-[18px] items-center justify-center rounded-full bg-empire"><Check size={11} strokeWidth={3} /></motion.span>
    </span>
  )
}

export function Label({ children }: { children: ReactNode }) {
  return <p className="pt-1 text-[11px] font-semibold text-neutral-500">{children}</p>
}

export function Big({ children, sub }: { children: ReactNode; sub: string }) {
  return <Rise className="rounded-2xl bg-[#111] px-4 py-3 text-white"><p className="whitespace-nowrap text-[26px] font-semibold leading-none tracking-tight text-empire">{children}</p><p className="mt-1 text-[11.5px] text-neutral-300">{sub}</p></Rise>
}

/* ------------------------------------------------------------------ */
/* Idées en vues                                                       */
/* ------------------------------------------------------------------ */

/** Copier un reel : tu partages un reel Instagram à Empire, il relève son montage, et ta version le suit plan par plan. */
/** Les plans du reel d'origine (secondes), relevés sur les deux vidéos : mêmes coupes à 5,2 s, 8,6 s et 12,4 s. */
const PLANS: { at: number; name: string }[] = [
  { at: 0, name: 'Image en haut' },
  { at: 5.2, name: 'Face caméra' },
  { at: 8.64, name: 'Schéma en haut' },
  { at: 12.4, name: 'Face caméra' },
]
const CUTS = PLANS.slice(1).map((p) => p.at)
const COPY_LEN = 15
const stamp = (sec: number) => `0:${String(Math.floor(sec)).padStart(2, '0')}`
/**
 * La table de montage : l'original en haut, ta version dessous. Trois agents travaillent juste devant la tête de lecture :
 * l'un coupe aux mêmes instants que l'original, l'autre pose les illustrations, le dernier écrit les sous-titres.
 */
const LEAD = 1.1
const OVERLAYS: { at: number; end: number; name: string }[] = [{ at: 0, end: 5.2, name: 'Image' }, { at: 8.64, end: 12.4, name: 'Schéma' }]
const SUBS = Array.from({ length: 17 }, (_, i) => ({ at: 0.25 + i * 0.86, w: 3.4 + ((i * 7) % 4) * 0.55 }))
const WAVE = Array.from({ length: 64 }, (_, i) => 4 + ((i * 37) % 11) + (i % 5 === 0 ? 5 : 0))
const pct = (sec: number) => `${Math.max(0, Math.min(100, (sec / COPY_LEN) * 100))}%`
const AGENT_SKIN = { lime: 'bg-empire text-black', white: 'bg-white text-black', dark: 'bg-[#111] text-empire ring-1 ring-empire' } as const
type AgentTone = keyof typeof AGENT_SKIN
/** L'agent sur sa piste : un curseur et sa pastille, qui avance devant la tête de lecture. */
function AgentTag({ at, top, icon, tone, busy }: { at: number; top: number; icon: ReactNode; tone: AgentTone; busy: boolean }) {
  const done = at >= COPY_LEN
  return (
    <span style={{ left: pct(at), top, transition: 'left 0.28s linear' }} className="pointer-events-none absolute z-20">
      <MousePointer2 size={12} className={`${tone === 'white' ? 'fill-white' : 'fill-empire'} text-black/50 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]`} />
      <motion.span animate={{ scale: busy ? 1.35 : 1 }} transition={{ type: 'spring', stiffness: 500, damping: 16 }} className={`absolute left-[8px] top-[8px] flex h-[14px] w-[14px] items-center justify-center rounded-full shadow-[0_2px_5px_rgba(0,0,0,0.5)] ${AGENT_SKIN[tone]}`}>{done ? <Check size={8} strokeWidth={3.5} /> : icon}</motion.span>
    </span>
  )
}
/** Le même agent, nommé dans l'en-tête : il s'allume quand il agit. */
function AgentChip({ name, icon, tone, busy }: { name: string; icon: ReactNode; tone: AgentTone; busy: boolean }) {
  return (
    <span className={`flex items-center gap-1 rounded-full py-[2px] pl-[3px] pr-1.5 text-[9px] font-semibold transition-colors duration-200 ${busy ? 'bg-white/20 text-white' : 'bg-white/[0.07] text-white/70'}`}>
      <span className={`flex h-[13px] w-[13px] items-center justify-center rounded-full ${AGENT_SKIN[tone]}`}>{icon}</span>{name}
    </span>
  )
}
function Editor({ t }: { t: number }) {
  const lt = t + LEAD
  const cuts = CUTS.filter((c) => lt >= c).length
  const cutting = CUTS.some((c) => lt >= c && lt < c + 0.75)
  const placing = OVERLAYS.some((o) => lt >= o.at && lt < o.at + 0.9)
  const track = 'relative overflow-hidden rounded-[5px] bg-white/[0.06]'
  const tag = 'absolute left-1 top-[2px] z-10 rounded-[3px] bg-black/65 px-1 text-[7px] font-semibold leading-[11px]'
  return (
    <Rise delay={0.5} className="absolute inset-x-2.5 top-[326px] rounded-2xl bg-[#17171a] p-2 ring-1 ring-white/10">
      <div className="flex items-center gap-1.5 text-[10px]">
        <span className="flex items-center gap-1 font-semibold text-white/85"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-empire opacity-70" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-empire" /></span>3 agents montent ta version</span>
        <span className="ml-auto font-semibold tabular-nums text-white/55">{stamp(t)} <span className="text-white/30">/ 0:15</span></span>
      </div>

      <div className="mt-1.5 flex items-center gap-1">
        <AgentChip name="Coupe" icon={<Scissors size={8} />} tone="lime" busy={cutting} />
        <AgentChip name="Illustration" icon={<ImageIcon size={8} />} tone="white" busy={placing} />
        <AgentChip name="Sous-titres" icon={<Type size={8} />} tone="dark" busy={t > 0.3 && lt < COPY_LEN} />
      </div>

      <div className="relative mt-2">
        {/* La règle */}
        <div className="flex h-[9px] items-end justify-between px-px">{Array.from({ length: 16 }).map((_, i) => <i key={i} className={`block w-px bg-white/25 ${i % 5 === 0 ? 'h-[7px]' : 'h-[4px]'}`} />)}</div>

        {/* L'original : ses coupes sont déjà là, c'est le modèle. */}
        <div className={`${track} mt-1 h-[26px]`}>
          <span className={tag}>Original</span>
          <img src={`${A}/strip-source.jpg`} alt="" className="h-full w-full object-fill opacity-55" />
          {CUTS.map((c) => <i key={c} style={{ left: pct(c) }} className="absolute inset-y-0 -ml-px w-[2.5px] bg-[#17171a]" />)}
        </div>

        {/* Les illustrations, posées au-dessus de ta vidéo. */}
        <div className={`${track} mt-[5px] h-[15px] !bg-transparent`}>
          {OVERLAYS.map((o) => lt >= o.at && (
            <motion.span key={o.at} initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }} transition={{ duration: 0.45, ease }} style={{ left: pct(o.at), width: `calc(${pct(o.end - o.at)} - 2.5px)`, originX: 0 }} className="absolute inset-y-0 flex items-center gap-1 rounded-[4px] bg-white px-1 text-[7.5px] font-bold text-black"><ImageIcon size={8} /> {o.name}</motion.span>
          ))}
        </div>

        {/* Ta vidéo : une prise d'un seul tenant, que l'agent coupe aux mêmes instants. */}
        <div className={`${track} mt-[3px] h-[34px] ring-1 ring-empire/40`}>
          <span className={`${tag} !bg-empire text-black`}>Ta version</span>
          <img src={`${A}/strip-moi.jpg`} alt="" className="h-full w-full object-fill" />
          {CUTS.map((c) => lt >= c && (
            <span key={c} style={{ left: pct(c) }} className="absolute inset-y-0 -ml-px w-[2.5px] bg-[#17171a]">
              <motion.i initial={{ opacity: 1, scaleY: 1.6 }} animate={{ opacity: 0, scaleY: 1 }} transition={{ duration: 0.7 }} className="absolute inset-y-0 -left-px w-[4px] bg-empire shadow-[0_0_10px_2px_rgba(218,252,104,0.8)]" />
              <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: [0, 1.25, 1, 0], rotate: 0 }} transition={{ duration: 1.1, times: [0, 0.2, 0.75, 1] }} className="absolute left-1/2 top-1/2 flex h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-empire text-black shadow-lg"><Scissors size={10} strokeWidth={2.6} /></motion.span>
            </span>
          ))}
        </div>

        {/* Les sous-titres */}
        <div className={`${track} mt-[3px] h-[10px] !bg-transparent`}>
          {SUBS.map((b) => lt >= b.at && <motion.i key={b.at} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.25 }} style={{ left: pct(b.at), width: `${b.w}%`, originX: 0 }} className="absolute inset-y-[1px] rounded-[3px] bg-empire/85" />)}
        </div>

        {/* Ta voix */}
        <div className={`${track} mt-[3px] flex h-[20px] items-center justify-between px-[2px]`}>
          {WAVE.map((h, i) => <i key={i} style={{ height: h }} className={`block w-[1.5px] rounded-full transition-colors duration-200 ${i / WAVE.length < t / COPY_LEN ? 'bg-empire' : 'bg-white/30'}`} />)}
        </div>

        {/* La tête de lecture, sur toutes les pistes */}
        <span style={{ left: pct(t), transition: 'left 0.28s linear' }} className="pointer-events-none absolute -top-0.5 bottom-0 z-10 -ml-px w-[1.5px] bg-white"><i className="absolute -left-[3.5px] -top-[1px] block h-0 w-0 border-x-[4px] border-t-[6px] border-x-transparent border-t-white" /></span>

        {/* Les trois agents, un par piste, juste devant la tête de lecture */}
        <AgentTag at={lt + 0.5} top={45} icon={<ImageIcon size={8} />} tone="white" busy={placing} />
        <AgentTag at={lt} top={72} icon={<Scissors size={8} />} tone="lime" busy={cutting} />
        <AgentTag at={lt - 0.45} top={97} icon={<Type size={8} />} tone="dark" busy={false} />
      </div>

      <p className="mt-2.5 flex items-baseline justify-between whitespace-nowrap text-[11px] text-white/55">Même montage, tes mots<b className="font-semibold tabular-nums text-empire">{cuts} coupe{cuts > 1 ? 's' : ''} sur {CUTS.length}</b></p>
    </Rise>
  )
}
export const D_COPY = [3600, 2400, 14200]
export function CopyScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_COPY, play, onDone)
  // Avec son compte : sa photo et son @ sur « ta version », et dans l'onglet profil d'Instagram.
  const profile = useProfile()
  const side = s >= 2
  const src = useRef<HTMLVideoElement>(null)
  const mine = useRef<HTMLVideoElement>(null)
  const [t, setT] = useState(0)
  const started = useRef(false)
  // Tant qu'une vidéo n'a pas sa première image : un chargement animé, jamais un écran noir.
  const [srcReady, setSrcReady] = useState(false)
  const [mineReady, setMineReady] = useState(false)
  // Sur Instagram : tu touches « Envoyer », la feuille de partage monte, tu choisis Empire.
  const sheet = useAfter(s === 0 && play, 1500)
  const sent = useAfter(s === 0 && play, 2800)
  // Quand les deux sont à l'écran, ils repartent ensemble de zéro.
  useEffect(() => {
    if (s !== 2) return
    for (const v of [src.current, mine.current]) { if (v) { v.currentTime = 0; v.play().catch(() => {}) } }
  }, [s])
  // L'original mène : dès que ta version joue, puis à chaque écart, elle se recale sur lui.
  const align = () => {
    const a = src.current, b = mine.current
    if (!a || !b || b.readyState < 2) return
    if (Math.abs(a.currentTime - b.currentTime) > 0.18) b.currentTime = a.currentTime
  }
  const cut = side && CUTS.some((c) => t >= c && t < c + 0.7)
  const passed = side ? CUTS.filter((c) => t >= c).length : 0
  const now = side ? passed : -1
  return (
    <div className="absolute inset-0 bg-[#0d0d0e] text-white">
      <motion.div initial={false} animate={s === 0 ? { left: 0, top: 30, width: 286, borderRadius: 0 } : side ? { left: 12, top: 70, width: 127, borderRadius: 16 } : { left: 53, top: 62, width: 180, borderRadius: 16 }} transition={{ duration: 0.8, ease }} className={`absolute overflow-hidden transition-shadow duration-200 ${s === 0 ? '' : cut ? 'ring-2 ring-empire' : 'ring-2 ring-white/15'}`}>
        {!srcReady && <MediaLoading />}
        <video ref={src} src={`${A}/copie-source.mp4`} poster="/demo/leadmagnet-source-20261104.jpg" autoPlay muted loop playsInline onLoadedData={() => setSrcReady(true)} onTimeUpdate={(e) => { setT(e.currentTarget.currentTime); align() }} className="aspect-[9/16] w-full object-cover" />
        {s === 1 && <motion.span initial={{ top: '0%' }} animate={{ top: ['0%', '100%', '0%'] }} transition={{ duration: 2, ease: 'easeInOut' }} className="absolute inset-x-0 h-0.5 bg-empire shadow-[0_0_12px_2px_rgba(218,252,104,0.7)]" />}
        {side && <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1 text-[9px] font-semibold tabular-nums">{stamp(t)}</span>}
      </motion.div>

      {/* L'écran Instagram : le reel comme tu le vois dans l'app, avant de le partager. */}
      <AnimatePresence>
        {s === 0 && (
          <motion.div key="ig" exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0">
            <div className="absolute inset-x-0 top-[30px] h-24 bg-gradient-to-b from-black/55 to-transparent" />
            <div className="absolute inset-x-0 top-[330px] h-[208px] bg-gradient-to-t from-black/70 to-transparent" />
            <p className="absolute left-3.5 top-[40px] text-[18px] font-bold tracking-tight">Reels</p>
            <div className="absolute right-2.5 top-[318px] flex w-6 flex-col items-center gap-[18px]"><Heart size={24} /><MessageCircle size={24} /><Send size={24} /><Bookmark size={24} /></div>
            <div className="absolute bottom-[84px] left-3 right-12">
              <div className="flex items-center gap-2"><span className="rounded-full p-[1.5px] ring-2 ring-[#e1306c]"><Avatar name="createur" size={26} /></span><p className="text-[12.5px] font-semibold">un.createur</p><span className="rounded-md border border-white/70 px-2 py-0.5 text-[10.5px] font-semibold">Suivre</span></div>
              <p className="mt-2 text-[12px] leading-snug text-white/90">Un reel qui a percé. Tu veux le même, avec toi.</p>
            </div>
            <div className="absolute inset-x-0 bottom-0 flex h-[68px] items-start justify-around bg-black px-6 pt-3.5"><Home size={19} /><Search size={19} /><SquarePlus size={19} /><Clapperboard size={19} /><Img src={profile?.photo} fallback={KEVIN} className="h-[20px] w-[20px] rounded-full object-cover" /></div>
            <AnimatePresence>
              {sheet && (
                <motion.div key="share" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.45, ease }} className="absolute inset-x-0 bottom-0 h-[268px] rounded-t-[22px] bg-white text-[#17191c] shadow-[0_-14px_40px_rgba(0,0,0,0.4)]">
                  <span className="mx-auto mt-2 block h-1 w-9 rounded-full bg-neutral-300" />
                  <p className="mt-2.5 text-center text-[12.5px] font-semibold">Partager</p>
                  <div className="mx-3.5 mt-2.5 rounded-xl bg-neutral-100 px-3 py-2 text-[11.5px] text-neutral-400">Rechercher</div>
                  <div className="absolute inset-x-0 top-[118px] flex justify-between px-4 text-center text-[10px]">
                    <div className="w-[52px]">
                      <span className={`relative mx-auto flex h-[46px] w-[46px] items-center justify-center rounded-[13px] bg-[#111] text-[20px] font-black text-empire transition-shadow duration-200 ${sent ? 'ring-[3px] ring-empire ring-offset-2' : ''}`}>E{sent && <span className="absolute -right-1.5 -top-1.5"><Tick /></span>}</span>
                      <p className="mt-1.5 font-semibold">{sent ? 'Envoyé' : 'Empire'}</p>
                    </div>
                    {([['Copier le lien', Copy], ['Messages', MessageCircle], ['Story', SquarePlus]] as [string, typeof Copy][]).map(([name, Icon]) => (
                      <div key={name} className="w-[52px]"><span className="mx-auto flex h-[46px] w-[46px] items-center justify-center rounded-full bg-neutral-100 text-neutral-600"><Icon size={19} /></span><p className="mt-1.5 leading-tight text-neutral-500">{name}</p></div>
                    ))}
                  </div>
                  <p className="absolute inset-x-0 bottom-5 text-center text-[11.5px] text-neutral-500">{sent ? <b className="font-semibold text-[#17191c]">Empire a reçu le reel.</b> : 'Tu l’envoies à Empire, comme à un ami.'}</p>
                </motion.div>
              )}
            </AnimatePresence>
            {!sheet && <Cursor tone="person" label="Toi" side="left" path={[[150, 250], [264, 414]]} duration={1} delay={0.4} />}
            {sheet && <Cursor tone="person" label="Toi" path={[[264, 414], [40, 479]]} duration={0.9} delay={0.35} />}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.p initial={false} animate={side ? { left: 12, top: 302, width: 127, opacity: 1 } : { left: 53, top: 388, width: 180, opacity: s === 0 ? 0 : 1 }} transition={{ duration: 0.8, ease }} className="absolute text-center text-[11.5px] font-semibold text-white/70">{side ? 'L’original' : 'Le reel que tu as partagé'}</motion.p>

      {s === 1 && (
        <div className="absolute inset-x-0 top-[420px] flex flex-col items-center gap-1.5">
          <Rise className="text-[11.5px] text-white/60">Empire relève son montage, plan par plan</Rise>
          <div className="flex gap-1.5">{['Accroche', 'Rythme', 'Coupes'].map((k, i) => <Rise key={k} delay={0.4 + i * 0.45}><Pill><Check size={11} /> {k}</Pill></Rise>)}</div>
        </div>
      )}
      {s === 1 && <Detect box={[61, 70, 164, 112]} label="Illustration" delay={0.2} />}
      {s === 1 && <Detect box={[88, 228, 112, 118]} label="Accroche" delay={0.8} />}
      {s === 1 && <Cursor path={[[240, 520], [150, 120], [120, 330], [150, 230]]} duration={2} click={false} />}

      <AnimatePresence>
        {side && (
          <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease, delay: 0.25 }} className={`absolute left-[147px] top-[70px] w-[127px] overflow-hidden rounded-2xl ring-2 transition-shadow duration-200 ${cut ? 'ring-empire' : 'ring-white/15'}`}>
            {!mineReady && <MediaLoading />}
            <video ref={mine} onLoadedData={() => setMineReady(true)} src={`${A}/copie-moi.mp4`} poster="/demo/leadmagnet-result-20261104.jpg" autoPlay muted loop playsInline preload="auto" onPlaying={() => { if (started.current) return; started.current = true; const a = src.current; if (a) a.currentTime = 0; const b = mine.current; if (b && b.currentTime > 0.2) b.currentTime = 0 }} className="aspect-[9/16] w-full object-cover" />
            <span className="absolute left-1.5 top-1.5 rounded bg-empire px-1 text-[9px] font-semibold tabular-nums text-black">{stamp(t)}</span>
            {profile && (
              <span className="absolute inset-x-1.5 bottom-1.5 flex min-w-0 items-center gap-1 rounded-full bg-black/70 py-[3px] pl-[3px] pr-1.5 text-[9px] font-semibold text-white backdrop-blur">
                <Avatar name={profile.handle} src={profile.photo} fallback={KEVIN} size={14} /><span className="truncate">@{profile.handle}</span>
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {side && <Rise delay={0.4} className="absolute left-[147px] top-[302px] w-[127px] text-center text-[11.5px] font-semibold text-empire">Ta version</Rise>}
      <AnimatePresence>
        {cut && <motion.span key={passed} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="absolute left-1/2 top-[170px] z-10 -ml-[40px] w-[80px] rounded-full bg-empire py-1 text-center text-[10px] font-bold text-black shadow-lg">Même coupe</motion.span>}
      </AnimatePresence>

      {side && <Editor t={t} />}
    </div>
  )
}

/** Cloner un reel : le reel d'origine joue, Empire le recolle avec toi dedans. */
export const D_CLONE = [2400, 1700, 3200]
export function CloneScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_CLONE, play, onDone)
  // Avec son compte : sa photo sert de visage de référence, et le clone sort signé de son @.
  const profile = useProfile()
  return (
    <div className="absolute inset-0 bg-black">
      <div className="absolute inset-x-0 top-[30px] aspect-[9/16] overflow-hidden">
        <Clip src={`${A}/clone-api-avant.mp4`} poster={`${A}/clone-api-avant.jpg`} />
        <motion.div className="absolute inset-0" initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: s >= 1 ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)' }} transition={{ duration: 1.6, ease: 'easeInOut' }}>
          <Clip src={`${A}/clone-api.mp4`} poster={`${A}/clone-api.jpg`} />
        </motion.div>
        {s === 1 && <motion.span initial={{ left: '0%' }} animate={{ left: '100%' }} transition={{ duration: 1.6, ease: 'easeInOut' }} className="absolute inset-y-0 w-[3px] bg-empire shadow-[0_0_18px_4px_rgba(218,252,104,0.65)]" />}
        {s === 0 && <Detect box={[30, 104, 104, 134]} label="Visage détecté" delay={0.5} tone="white" />}
        {s === 2 && <Detect box={[24, 96, 104, 142]} label="Ton visage" delay={0.2} />}
        {s >= 1 && (
          <Rise delay={0.3} className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/70 px-2.5 py-1.5 text-[10px] font-semibold text-white backdrop-blur">
            <span className="flex h-4 items-center gap-[2px]">{[6, 12, 8, 14, 9, 13, 7, 11].map((h, i) => <motion.i key={i} animate={{ height: [h, h * 0.35, h] }} transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.08 }} style={{ height: h }} className="block w-[2px] rounded-full bg-empire" />)}</span>
            Ta voix
          </Rise>
        )}
        {profile?.photo && s >= 1 && (
          <Rise delay={0.2} className="absolute right-3 top-12 flex flex-col items-center gap-1 rounded-xl bg-black/70 p-1.5 text-[9px] font-semibold text-white backdrop-blur">
            <Avatar name={profile.handle} src={profile.photo} fallback={KEVIN} size={38} />Ta photo
          </Rise>
        )}
        {profile && s === 2 && (
          <Rise delay={0.5} className="absolute bottom-3 right-3 flex max-w-[118px] items-center gap-1 rounded-full bg-black/70 py-1 pl-1 pr-2 text-[10px] font-semibold text-white backdrop-blur">
            <Avatar name={profile.handle} src={profile.photo} fallback={KEVIN} size={16} /><span className="truncate">@{profile.handle}</span>
          </Rise>
        )}
        <div className="absolute inset-x-0 top-3 flex justify-center">
          <AnimatePresence mode="wait">
            {s === 0 && <motion.span key="a" exit={{ opacity: 0 }}><Pill dark>Le reel d’origine</Pill></motion.span>}
            {s === 1 && <motion.span key="b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><Pill dark>Empire te met dans le reel…</Pill></motion.span>}
            {s === 2 && <motion.span key="c" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}><Pill><Check size={12} /> Le même reel, avec toi</Pill></motion.span>}
          </AnimatePresence>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-[68px] items-center gap-2 px-3">
        {s === 0 ? (
          <>
            <span className="min-w-0 flex-1 truncate rounded-full bg-white/10 px-3 py-2 text-[11px] text-white/70">instagram.com/reel/DgZ8oEJ…</span>
            <span data-cur="clone-btn" className="shrink-0 rounded-full bg-empire px-3.5 py-2 text-[11.5px] font-semibold text-black">Cloner</span>
          </>
        ) : (
          <p className="w-full text-center text-[11.5px] leading-snug text-white/65">{s === 1 ? 'Ton visage et ta voix remplacent les siens.' : 'Tu n’as pas allumé la caméra.'}</p>
        )}
      </div>
      {s === 0 && <Aim to="clone-btn" from={[70, 330]} duration={1.2} delay={0.7} side="left" />}
    </div>
  )
}

/** Formats : tu envoies une idée en message, Empire te rend trois reels possibles et dit pourquoi ils marchent. */
const tile = 'h-[78px] w-[52px] shrink-0 overflow-hidden rounded-lg bg-[#141414] p-[5px]'
function MiniTier() {
  const rows: [string, string, number][] = [['S', '#ff7f7f', 1], ['A', '#ffbf7f', 3], ['B', '#ffdf7f', 2], ['C', '#bfff7f', 2], ['D', '#7fbfff', 1]]
  return (
    <div className={`${tile} flex flex-col justify-center gap-[3px]`}>
      {rows.map(([l, c, n]) => (
        <div key={l} className="flex h-[10px] items-center gap-[2px]">
          <span style={{ background: c }} className="flex h-full w-[10px] items-center justify-center rounded-[2px] text-[6.5px] font-black text-black">{l}</span>
          {Array.from({ length: n }).map((_, i) => <span key={i} className="h-[8px] w-[8px] rounded-[2px] bg-white/25" />)}
        </div>
      ))}
    </div>
  )
}
function MiniFaq() {
  return (
    <div className={`${tile} flex flex-col`}>
      <div className="overflow-hidden rounded-[4px]"><span className="block h-[7px] bg-empire" /><span className="flex h-[22px] items-center justify-center bg-white text-[15px] font-black leading-none text-black">?</span></div>
      <div className="mt-auto space-y-[3px]"><i className="block h-[3px] rounded-full bg-white/30" /><i className="block h-[3px] w-4/5 rounded-full bg-white/30" /><i className="block h-[3px] w-3/5 rounded-full bg-white/30" /></div>
    </div>
  )
}
function MiniReaction() {
  return (
    <div className={`${tile} flex flex-col gap-[4px]`}>
      <div className="flex flex-1 items-center justify-center rounded-[4px] bg-white/15"><Play size={12} className="fill-white text-white" /></div>
      <div className="flex flex-1 items-center justify-center gap-[2px] rounded-[4px] bg-empire">{[5, 10, 14, 8, 12, 6].map((h, i) => <i key={i} style={{ height: h }} className="block w-[2px] rounded-full bg-black" />)}</div>
    </div>
  )
}
type Fmt3 = { id: string; name: string; what: string; why: string; est: number; thumb: ReactNode }
const FORMATS: Fmt3[] = [
  { id: 'reaction', name: 'Réaction', what: 'Tu réagis à une vidéo sur LEGO', why: 'Une vidéo que les gens regardent déjà.', est: 40000, thumb: <MiniReaction /> },
  { id: 'tier', name: 'Top du pire au meilleur', what: 'Les paris de LEGO, classés', why: 'On reste pour voir qui finit premier.', est: 18000, thumb: <MiniTier /> },
  { id: 'faq', name: 'Fausse FAQ', what: 'Pourquoi LEGO a failli couler ?', why: 'La question que tout le monde se pose.', est: 9000, thumb: <MiniFaq /> },
]
/** Avec le compte du visiteur, l'idée est son post : les trois formats parlent de son sujet, pas de LEGO. */
const MINE_WHAT: Record<string, string> = { reaction: 'Tu réagis à une vidéo sur ton sujet', tier: 'Ton sujet, du pire au meilleur', faq: 'La question que ton post fait naître' }
/** Le bandeau posé sur chaque reel : quel format, et le fait qu'il est monté sans toi. */
function FormatTag({ n, name }: { n: number; name: string }) {
  return (
    <>
      <div className="absolute inset-x-0 top-3 z-10 flex justify-center"><Rise delay={0.2}><Pill dark><b className="text-empire">{n}/3</b> {name}</Pill></Rise></div>
      <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center"><Rise delay={1.5}><Pill><Check size={12} strokeWidth={3} /> Tu as parlé 20 secondes. Monté tout seul.</Pill></Rise></div>
    </>
  )
}
/** Le classement, comme Empire le monte : la grille en haut qui se remplit, toi en dessous. */
const TIER_ROWS: [string, string][] = [['S', '#ff7f7f'], ['A', '#ffbf7f'], ['B', '#ffdf7f'], ['C', '#bfff7f'], ['D', '#7fbfff'], ['F', '#c9c9c9']]
const TIER_ITEMS: [string, string][] = [['Vêtements', 'F'], ['Bijoux', 'F'], ['Magazines', 'D'], ['Briques', 'A'], ['Licences', 'S']]
function TierReel({ placed }: { placed: number }) {
  const current = TIER_ITEMS[Math.min(placed, TIER_ITEMS.length - 1)][0]
  return (
    <div className="absolute inset-0 flex flex-col bg-[#161618]">
      <div className="flex h-1/2 flex-col px-2 pb-1.5 pt-10">
        <p className="pb-1 text-center text-[9.5px] font-bold text-white">Les paris de LEGO : du pire au meilleur</p>
        <div className="flex flex-1 flex-col gap-[2px]">
          {TIER_ROWS.map(([l, c]) => (
            <div key={l} className="flex flex-1 items-center gap-1 bg-[#2a2a2d]">
              <span style={{ background: c }} className="flex h-full w-[22px] shrink-0 items-center justify-center text-[11px] font-black text-black">{l}</span>
              {TIER_ITEMS.map(([name, tier], i) => tier === l && placed > i && (
                <motion.span key={name} initial={{ scale: 0, y: 18 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 20 }} className="rounded-[4px] bg-white px-1.5 py-[2px] text-[9px] font-bold text-black">{name}</motion.span>
              ))}
            </div>
          ))}
        </div>
        <div className="mx-auto mt-1.5 flex h-[26px] w-[150px] items-center gap-2 rounded-md bg-[#2a2a2d] px-2">
          <span className="text-[7.5px] font-bold tracking-wide text-[#ffd84d]">QUEL TIER ?</span>
          <motion.span key={current} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="text-[11px] font-bold text-white">{placed >= TIER_ITEMS.length ? 'Classé' : current}</motion.span>
        </div>
      </div>
      <div className="relative h-1/2 w-full"><Clip src={`${A}/tier-face.mp4`} poster={`${A}/tier-face.jpg`} /></div>
    </div>
  )
}
/** Le curseur de la personne coche les trois formats, l'un après l'autre. */
function FormatCursor({ n }: { n: number }) {
  if (n >= 3) return null
  return <Aim key={n} to={`fmtc-${n}`} from={n === 0 ? [200, 470] : `fmtc-${n - 1}`} tone="person" label="Toi" side="left" duration={n === 0 ? 0.7 : 0.45} delay={n === 0 ? 1.58 : 0.15} />
}
const FORMAT_STEPS = ['Filmé', 'Monté', 'Publié']
export const D_FORMATS = [2200, 5600, 4200, 5200, 4000, 5200]
export function FormatsScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_FORMATS, play, onDone)
  const picked = useSeq(s === 1 && play, [2300, 3050, 3800])
  const placed = useSeq(s === 3 && play, [700, 1500, 2300, 3100, 3900])
  // Avec son compte : l'idée envoyée est son post le plus vu qui a une légende. Sinon, le vocal sur LEGO.
  const profile = useProfile()
  const idea = profile ? captionedPosts(profile.posts)[0] ?? null : null
  const formats = idea ? FORMATS.map((f) => ({ ...f, what: MINE_WHAT[f.id] ?? f.what })) : FORMATS
  return (
    <AnimatePresence initial={false}>
      {s < 2 ? (
        <Layer id="chat" className="flex flex-col bg-[#efeae2]">
          <div className="flex items-center gap-2 bg-white px-3 pb-2 pt-10 shadow-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#111] text-[12px] font-black text-empire">E</span>
            <div><p className="text-[12.5px] font-semibold leading-none">Empire</p><p className="mt-0.5 text-[9.5px] text-neutral-500">ton assistant, sur Telegram</p></div>
          </div>
          <div className="flex flex-1 flex-col gap-2 p-2.5">
            <Rise className="ml-auto w-[86%] rounded-2xl rounded-br-md bg-[#d9fdd3] p-2.5 shadow-sm">
              {idea ? (
                <div className="flex items-center gap-2">
                  <Img src={idea.thumb} fallback={`${A}/reac-lego.jpg`} className="h-[38px] w-[30px] shrink-0 rounded-md object-cover" />
                  <div className="min-w-0"><p className="text-[11px] font-semibold leading-tight">Ton post le plus vu</p><p className="text-[10px] tabular-nums text-neutral-500">{fmtStat(idea, profile)} sur ton compte</p></div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#111] text-white"><Mic size={12} /></span>
                  <span className="flex h-5 flex-1 items-center gap-[2px]">{Array.from({ length: 26 }).map((_, i) => <motion.i key={i} className="block w-[2px] rounded-full bg-black/45" initial={{ height: 3 }} animate={{ height: [3, 5 + ((i * 7) % 12), 4 + ((i * 5) % 9)] }} transition={{ duration: 0.9, delay: i * 0.03, repeat: 1 }} />)}</span>
                  <span className="text-[9.5px] text-neutral-500">0:12</span>
                </div>
              )}
              <p className="mt-1.5 line-clamp-3 text-[12.5px] leading-snug">{idea ? shortCaption(idea.caption, 110) : 'LEGO a failli couler. Ce qui l’a sauvé, c’est les histoires, pas les briques.'}</p>
            </Rise>
            {s === 0 && <Rise delay={1.1} className="flex w-fit items-center gap-2 rounded-2xl rounded-bl-md bg-white px-3 py-2.5 shadow-sm"><Dots /><span className="text-[10.5px] text-neutral-500">Empire cherche tes formats</span></Rise>}
            {s === 1 && (
              <Rise className="w-full rounded-2xl rounded-bl-md bg-white p-2.5 shadow-sm">
                <p className="text-[12px] font-semibold">{idea ? 'Ton post, en trois formats. Tu prends lesquels ?' : 'Ton idée, en trois formats. Tu prends lesquels ?'}</p>
                <div className="mt-2 space-y-1.5">
                  {formats.map((f, i) => {
                    const on = picked > i
                    return (
                      <Rise key={f.id} cur={`fmt-${i}`} delay={0.3 + i * 0.3} className={`relative flex items-center gap-2.5 rounded-xl p-1.5 transition duration-200 ${on ? 'bg-empire' : 'bg-[#f4f4f0]'}`}>
                        <span className="relative shrink-0 overflow-hidden rounded-lg">{f.thumb}<Shimmer delay={0.5 + i * 0.3} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold leading-tight">{f.name}{i === 0 && <span className="rounded-full bg-[#111] px-1.5 py-[1px] text-[9px] font-semibold text-empire">Conseillé</span>}</p>
                          <p className="mt-0.5 truncate text-[10.5px] leading-snug text-neutral-700">{f.what}</p>
                          <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold tabular-nums"><Eye size={11} /> ≈ <Count to={f.est} ms={700} delay={600 + i * 300} /> vues</p>
                        </div>
                        <span data-cur={`fmtc-${i}`} className={`absolute right-2 top-2 flex h-[20px] w-[20px] items-center justify-center rounded-full border-2 transition duration-200 ${on ? 'border-[#111] bg-[#111] text-empire' : 'border-neutral-300 bg-white text-transparent'}`}><Check size={12} strokeWidth={3.5} /></span>
                      </Rise>
                    )
                  })}
                </div>
              </Rise>
            )}
            {s === 1 && picked >= 3 && <Rise delay={0.25} className="w-fit max-w-[92%] rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[12px] leading-snug shadow-sm">Les trois. Tu parles <b>20 secondes</b> par format, je monte et je publie.</Rise>}
          </div>
          {s === 1 && play && <FormatCursor n={picked} />}
        </Layer>
      ) : s === 2 ? (
        <Layer id="reaction">
          <Reel src={`${A}/reac-lego.jpg`} video={`${A}/reac-lego.mp4`}><FormatTag n={1} name="Réaction" /></Reel>
        </Layer>
      ) : s === 3 ? (
        <Layer id="tier">
          <Reel src={`${A}/tier-face.jpg`}><TierReel placed={placed} /><FormatTag n={2} name="Top du pire au meilleur" /></Reel>
        </Layer>
      ) : s === 4 ? (
        <Layer id="faq">
          <Reel src={`${A}/faq-face.jpg`} video={`${A}/faq-face.mp4`}>
            <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} className="absolute left-[10%] right-[10%] top-[12%] overflow-hidden rounded-xl bg-white shadow-lg">
              <p className="bg-[#1c1c1e] py-1.5 text-center text-[10.5px] font-bold text-white">Posez-moi une question</p>
              <p className="flex min-h-[50px] items-center justify-center px-3 py-2 text-center text-[13.5px] font-bold leading-tight text-black">Pourquoi LEGO a failli couler ?</p>
            </motion.div>
            <FormatTag n={3} name="Fausse FAQ" />
          </Reel>
        </Layer>
      ) : (
        <Layer id="bilan">
          <AppScreen title="Tes 3 reels">
            <Label>Une idée, trois formats. Publiés sans montage</Label>
            <div className={`${card} divide-y divide-black/[0.05]`}>
              {FORMATS.map((f, i) => (
                <motion.div key={f.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease, delay: 0.15 + i * 0.25 }} className="flex items-center gap-2.5 p-2.5">
                  <span className="shrink-0 overflow-hidden rounded-lg">{f.thumb}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold leading-tight">{f.name}</p>
                    <div className="mt-1.5 flex items-center gap-1">
                      {FORMAT_STEPS.map((st, k) => <motion.span key={st} initial={{ backgroundColor: '#f1f1ec', color: '#a3a3a3' }} animate={{ backgroundColor: '#dafc68', color: '#000000' }} transition={{ duration: 0.25, delay: 0.9 + i * 0.25 + k * 0.7 }} className="rounded-full px-2 py-[3px] text-[10px] font-semibold">{st}</motion.span>)}
                    </div>
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.6 + i * 0.25 }} className="mt-1.5 flex items-center gap-1"><NetDot n="instagram" size={16} /><NetDot n="tiktok" size={16} /><NetDot n="youtube" size={16} /></motion.div>
                  </div>
                </motion.div>
              ))}
            </div>
            <Big sub="avec une idée et une minute de tournage"><Count to={3} ms={600} delay={2700} /> reels publiés</Big>
          </AppScreen>
        </Layer>
      )}
    </AnimatePresence>
  )
}

/** Veille : tu suis qui tu veux. Un clic sur ce qui a pris, tu choisis le format, ça part dans ta liste, tu lances. */
const V = `${A}/veille`
const FOLLOWED: { n: Net; who: string; img?: string }[] = [
  { n: 'instagram', who: '@ninon.ia_officiel', img: `${V}/ninon.jpg` },
  { n: 'instagram', who: '@billionsofficiel', img: `${V}/billions.jpg` },
  { n: 'instagram', who: '@siliconcarne_', img: `${V}/silicon.jpg` },
  { n: 'linkedin', who: 'Justin Welsh', img: `${V}/welsh.jpg` },
  { n: 'linkedin', who: 'Matt Gray', img: `${V}/gray.jpg` },
  { n: 'twitter', who: 'Alex Hormozi', img: `${V}/hormozi.jpg` },
]
/** La photo du compte, avec le logo du réseau posé dessus. */
function Who({ n, who, img, size = 30 }: { n: Net; who: string; img?: string; size?: number }) {
  return (
    <span className="relative shrink-0" style={{ width: size, height: size }}>
      <Avatar name={who.replace('@', '')} src={img} size={size} />
      <span className="absolute -bottom-1 -right-1 rounded-[6px] ring-2 ring-white"><NetDot n={n} size={Math.round(size * 0.5)} /></span>
    </span>
  )
}
const WATCH: { n: Net; who: string; img: string; hook?: string; views?: number; hot?: boolean }[] = [
  { n: 'instagram', who: '@ninon.ia_officiel', img: `${V}/ninon.jpg`, hook: 'Manifester ne devrait jamais vouloir dire être fiché.', views: 1503738, hot: true },
  { n: 'instagram', who: '@billionsofficiel', img: `${V}/billions.jpg`, hook: 'LEGO était voué à l’échec. Une seule décision a tout changé.', views: 39395 },
  { n: 'linkedin', who: 'Justin Welsh', img: `${V}/welsh.jpg` },
]
/** Ce que tu as envoyé toi-même à Empire : un vocal, une note. */
const IDEAS: { vocal: boolean; text: string; meta: string; thumb?: string }[] = [
  { vocal: true, text: 'Les marques qui ont failli couler avant de tout gagner.', meta: 'Vocal · 0:14 · hier' },
  { vocal: false, text: 'Pourquoi je réponds à chaque nouvel abonné.', meta: 'Note · lundi' },
]

/** Les formats, dessinés : on voit ce que la vidéo va donner avant de choisir. */
const art = 'relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#141414]'
function ArtReaction({ face }: { face?: string }) {
  return <div className={art}><img src={face || `${A}/reac-lego.jpg`} alt="" className="h-full w-full object-cover object-top" /></div>
}
function ArtTier({ face }: { face?: string }) {
  const rows: [string, string, number][] = [['S', '#ff7f7f', 1], ['A', '#ffbf7f', 3], ['B', '#ffdf7f', 2], ['C', '#bfff7f', 1]]
  return (
    <div className={`${art} flex flex-col`}>
      <div className="flex flex-1 flex-col justify-center gap-[3px] px-[5px] pt-[5px]">
        {rows.map(([l, c, n]) => (
          <div key={l} className="flex h-[11px] items-center gap-[2px] bg-white/[0.08]">
            <span style={{ background: c }} className="flex h-full w-[12px] items-center justify-center text-[7px] font-black text-black">{l}</span>
            {Array.from({ length: n }).map((_, i) => <span key={i} className="h-[8px] w-[11px] rounded-[2px] bg-white" />)}
          </div>
        ))}
      </div>
      <img src={face || `${A}/tier-face.jpg`} alt="" className="h-[42%] w-full object-cover object-top" />
    </div>
  )
}
function ArtFaq({ face }: { face?: string }) {
  return (
    <div className={art}>
      <img src={face || `${A}/faq-face.jpg`} alt="" className="h-full w-full object-cover object-[center_14%]" />
      {face && <div className="absolute inset-x-[6px] top-[10px] overflow-hidden rounded-[5px] shadow"><span className="block bg-zinc-800 py-[2px] text-center text-[5.5px] font-semibold text-white">Pose-moi une question</span><span className="block bg-white px-1 py-[3px] text-center text-[6.5px] font-bold leading-tight text-black">Tu fais comment ?</span></div>}
    </div>
  )
}
function ArtClone({ face }: { face?: string }) {
  return (
    <div className={`${art} flex`}>
      <img src={face || `${A}/clone-api-avant.jpg`} alt="" className="h-full w-1/2 object-cover" />
      <img src={`${A}/clone-api.jpg`} alt="" className="h-full w-1/2 object-cover" />
      <span className="absolute left-1/2 top-1/2 flex h-[22px] w-[22px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-empire text-black shadow-[0_2px_6px_rgba(0,0,0,0.4)]"><Copy size={11} strokeWidth={2.6} /></span>
    </div>
  )
}
function ArtSides({ face }: { face?: string }) {
  return (
    <div className={`${art} flex flex-col`}>
      <div className="flex flex-1 gap-[3px] px-[5px] pt-[6px]">
        {([['Pour', '#bfff7f', 3], ['Contre', '#ff7f7f', 2]] as [string, string, number][]).map(([l, c, n]) => (
          <div key={l} className="flex flex-1 flex-col gap-[3px]">
            <span style={{ background: c }} className="rounded-[3px] py-[2px] text-center text-[6.5px] font-black text-black">{l}</span>
            {Array.from({ length: n }).map((_, i) => <span key={i} className="h-[9px] rounded-[2px] bg-white" />)}
          </div>
        ))}
      </div>
      <img src={face || `${A}/tier-face.jpg`} alt="" className="h-[40%] w-full object-cover object-top" />
    </div>
  )
}
function ArtPost() {
  return (
    <div className={`${art} bg-white p-[6px] ring-1 ring-black/10`}>
      <div className="flex items-center gap-1"><img src={KEVIN} alt="" className="h-[11px] w-[11px] rounded-full object-cover" /><i className="block h-[3px] w-8 rounded-full bg-neutral-300" /></div>
      <div className="mt-[5px] space-y-[3px]"><i className="block h-[3px] rounded-full bg-neutral-800" /><i className="block h-[3px] w-4/5 rounded-full bg-neutral-300" /></div>
      <img src={`${A}/shoot-cafe.jpg`} alt="" className="mt-[5px] h-[56%] w-full rounded-[5px] object-cover" />
    </div>
  )
}
function ArtQuote() {
  return (
    <div className={art}>
      <img src={`${A}/tier-face.jpg`} alt="" className="h-full w-full object-cover" />
      <div className="absolute inset-x-[7px] top-[9px] rounded-[6px] bg-white px-1.5 py-[5px] text-center shadow-[0_2px_6px_rgba(0,0,0,0.4)]"><span className="block text-[7.5px] font-bold leading-tight text-black">« Ce qui ne tue pas rend plus fort. »</span><span className="mt-[2px] block text-[6px] text-neutral-500">Nietzsche</span></div>
    </div>
  )
}
type SheetFormat = { name: string; what: string; art: ReactNode }
const F_REACTION: SheetFormat = { name: 'Réaction', what: 'Tu réagis à la vidéo', art: <ArtReaction /> }
const F_TIER: SheetFormat = { name: 'Top', what: 'Du pire au meilleur', art: <ArtTier /> }
const F_FAQ: SheetFormat = { name: 'Fausse FAQ', what: 'Tu réponds à une question', art: <ArtFaq /> }
const F_CLONE: SheetFormat = { name: 'Clone', what: 'Refait avec ton visage', art: <ArtClone /> }
const F_SIDES: SheetFormat = { name: 'Pour ou contre', what: 'Tu tranches, case par case', art: <ArtSides /> }
const F_POST: SheetFormat = { name: 'Post illustré', what: 'Écrit et illustré, sans filmer', art: <ArtPost /> }
const F_QUOTE: SheetFormat = { name: 'Citation', what: 'Une phrase, ton avis', art: <ArtQuote /> }
/** Les formats pour le reel d'un concurrent : chaque vignette montre la personne de ce reel, pas le visiteur. */
const reelSheet = (face?: string): SheetFormat[] => face ? [
  { ...F_REACTION, art: <ArtReaction face={face} /> },
  { ...F_CLONE, art: <ArtClone face={face} /> },
  { ...F_TIER, art: <ArtTier face={face} /> },
  { ...F_FAQ, art: <ArtFaq face={face} /> },
  { ...F_SIDES, art: <ArtSides face={face} /> },
  F_POST,
] : [F_REACTION, F_CLONE, F_TIER, F_FAQ, F_SIDES, F_POST]
const IDEA_SHEET = [F_TIER, F_FAQ, F_REACTION, F_SIDES, F_QUOTE, F_POST]

/** La fenêtre qui monte du bas : les formats possibles pour cette idée, en images. */
function FormatSheet({ from, formats, picked }: { from: ReactNode; formats: SheetFormat[]; picked: boolean }) {
  return (
    <>
      <motion.div key="veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0 z-20 bg-black/45" />
      <motion.div key="sheet" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.45, ease }} className="absolute inset-x-0 bottom-0 z-20 rounded-t-[26px] bg-white px-3 pb-4 pt-2 shadow-[0_-12px_40px_rgba(0,0,0,0.3)]">
        <span className="mx-auto block h-1 w-9 rounded-full bg-neutral-300" />
        <p className="mt-2.5 text-[15px] font-bold tracking-tight">Choisis un format</p>
        <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-neutral-500">{from}</div>
        <div className="mt-2.5 grid grid-cols-3 gap-x-2 gap-y-2.5">
          {formats.map((f, i) => {
            const on = picked && i === 0
            return (
              <motion.div key={f.name} data-cur={`sheet-${i}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease, delay: 0.2 + i * 0.07 }} className="relative">
                <div className={`rounded-[14px] p-[3px] transition duration-200 ${on ? 'bg-empire' : 'bg-transparent'}`}>{f.art}</div>
                {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }} className="absolute right-1.5 top-1.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#111] text-empire"><Check size={11} strokeWidth={3.5} /></motion.span>}
                <p className="mt-1 px-0.5 text-[11px] font-semibold leading-tight">{f.name}</p>
                <p className="px-0.5 text-[9px] leading-tight text-neutral-500">{f.what}</p>
              </motion.div>
            )
          })}
        </div>
      </motion.div>
    </>
  )
}
function InList({ label }: { label: string }) {
  return <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }} className="absolute -top-2 right-3 flex items-center gap-1 rounded-full bg-empire px-2 py-0.5 text-[9px] font-semibold text-black"><Check size={9} strokeWidth={3} /> {label}</motion.span>
}
export const D_WATCH = [2600, 4400, 2200, 4600, 4200]
export function WatchScene({ play, onDone }: SceneProps) {
  // On arrive directement sur ce qui a pris : les étapes gardent leurs anciens numéros, à partir de 1.
  const s = useSteps(D_WATCH, play, onDone) + 1
  // Les clics, dans l'ordre : le reel, « Réaction », l'onglet « Tes idées », le vocal, « Classement », « Lancer ».
  const open1 = useAfter(s === 2, 1300)
  const pick1 = useAfter(s === 2, 3150)
  const close1 = useAfter(s === 2, 3850)
  const tab2 = useAfter(s === 3, 1250)
  const open2 = useAfter(s === 4, 1150)
  const pick2 = useAfter(s === 4, 3000)
  const close2 = useAfter(s === 4, 3700)
  const go = useAfter(s === 5, 1500)
  const ideas = (s === 3 && tab2) || s >= 4
  const sheet1 = s === 2 && open1 && !close1
  const sheet2 = s === 4 && open2 && !close2
  const got1 = s > 2 || (s === 2 && close1)
  const got2 = s > 4 || (s === 4 && close2)
  const count = (got1 ? 1 : 0) + (got2 ? 1 : 0)
  const sent = s === 5 && go
  // Avec son compte : « Tes idées », ce sont ses deux posts les plus vus, légende et vues réelles. Sinon, le vocal et la note de l'exemple.
  const profile = useProfile()
  const mine = profile ? captionedPosts(profile.posts).slice(0, 2) : []
  const ideaList = mine.length ? mine.map((p) => ({ vocal: false, text: shortCaption(p.caption, 80), meta: `Ton post · ${fmtStat(p, profile)}`, thumb: p.thumb })) : IDEAS
  const firstThumb = ideaList[0].thumb
  // Ses vrais concurrents dès qu'ils sont trouvés (2 au moins) : leur reel qui a le plus pris, avec ses vraies vues.
  const comp = useCompetitors()
  const real = !comp.example && comp.list.length >= 2
  const watch = real
    ? comp.list.slice(0, 3).map((c, i) => ({ n: c.net as Net, who: `@${c.handle}`, img: c.photo || undefined, hook: shortCaption(c.best.caption, 72) || 'Son reel le plus vu ce mois-ci', views: c.best.views, hot: i === 0 }))
    : WATCH
  // La personne du reel choisi : la vignette de son reel (son visage en grand), sinon sa photo.
  const reelFace = real ? comp.list[1]?.photo || comp.list[1]?.best.thumb || undefined : undefined
  const followed = real ? comp.list.slice(0, 6).map((c) => ({ n: c.net as Net, who: `@${c.handle}`, img: c.photo || undefined })) : FOLLOWED
  return (
    <AppScreen title="Veille">
      {s === 0 ? null : (
        <>
          {/* Deux sources : ce que sortent tes concurrents, et ce que tu envoies toi-même. */}
          <div className="relative flex rounded-xl bg-black/[0.06] p-[3px]">
            {(['Tes concurrents', 'Tes idées'] as const).map((t, k) => {
              const on = (k === 1) === ideas
              return (
                <span key={t} data-cur={`tab-${k}`} className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-[9px] py-1.5 text-[11.5px] font-semibold transition-colors duration-200 ${on ? 'text-[#111]' : 'text-neutral-500'}`}>
                  {on && <motion.span layoutId="watch-tab" transition={{ duration: 0.3, ease }} className="absolute inset-0 rounded-[9px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.12)]" />}
                  <span className="relative">{t}</span><span className={`relative rounded-full px-1.5 text-[9.5px] tabular-nums ${on ? 'bg-[#111] text-empire' : 'bg-black/10 text-neutral-500'}`}>{k === 0 ? watch.length : ideaList.length}</span>
                </span>
              )
            })}
          </div>
          {!ideas ? (
            <>
              <div className="flex items-center justify-between pt-1"><p className="whitespace-nowrap text-[11px] font-semibold text-neutral-500">Ce qui a pris ce matin</p><span className="flex items-center gap-1.5 whitespace-nowrap text-[10px] text-neutral-500"><span className="flex -space-x-1.5">{followed.map((f) => <span key={f.who} className="rounded-full ring-2 ring-[#f4f4f0]"><Avatar name={f.who.replace('@', '')} src={f.img} size={16} /></span>)}</span>{followed.length} suivis</span></div>
              {watch.map((r, i) => (
                <motion.div key={r.who} data-cur={`watch-${i}`} initial={{ opacity: 0, x: s === 1 ? 36 : 0 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, ease, delay: s === 1 ? 0.15 + i * 0.3 : 0 }} className={`${card} relative p-3`}>
                  <div className="flex items-center gap-2.5">
                    <Who n={r.n} who={r.who} img={r.img} size={26} /><p className="min-w-0 truncate text-[12px] font-semibold">{r.who}</p>
                    <p className="ml-auto flex shrink-0 items-center gap-1.5 text-[11px] font-semibold tabular-nums">{r.views ? <><Count to={r.views} delay={500 + i * 300} /> vues</> : <span className="font-medium text-neutral-500">Post LinkedIn</span>}</p>
                    {r.hot && <span className="absolute -top-2 left-3 rounded-full bg-[#111] px-2 py-0.5 text-[9px] font-semibold text-empire">En tête ce matin</span>}
                    {i === 1 && got1 && <InList label="Réaction, dans ta liste" />}
                  </div>
                  {r.hook
                    ? <p className="mt-2 text-[12.5px] leading-snug text-neutral-700">{r.hook}</p>
                    : <div className="mt-2.5 space-y-1.5"><span className="block h-2 w-full rounded-full bg-neutral-200" /><span className="block h-2 w-[86%] rounded-full bg-neutral-200" /><span className="block h-2 w-[58%] rounded-full bg-neutral-200" /></div>}
                </motion.div>
              ))}
            </>
          ) : (
            <>
              <p className="truncate pt-1 text-[11px] font-semibold text-neutral-500">{mine.length && profile ? `Tes posts qui ont pris, sur @${profile.handle}` : 'Ce que tu as envoyé à Empire'}</p>
              {ideaList.map((d, i) => (
                <Rise key={d.text} cur={`idea-${i}`} delay={0.1 + i * 0.18} className={`${card} relative flex items-start gap-2.5 p-3`}>
                  {d.thumb
                    ? <Img src={d.thumb} fallback={`${A}/reac-lego.jpg`} className="h-[34px] w-[27px] shrink-0 rounded-md object-cover" />
                    : <span className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full ${d.vocal ? 'bg-[#111] text-empire' : 'bg-black/[0.07] text-[#111]'}`}>{d.vocal ? <Mic size={13} /> : <PenLine size={13} />}</span>}
                  <div className="min-w-0"><p className="line-clamp-2 text-[12.5px] font-medium leading-snug">{d.text}</p><p className="mt-0.5 text-[10.5px] text-neutral-500">{d.meta}</p></div>
                  {i === 0 && got2 && <InList label="Top du pire au meilleur, dans ta liste" />}
                </Rise>
              ))}
            </>
          )}
        </>
      )}

      {/* Ma liste, posée en bas de l'écran : ce que tu choisis s'y range, puis tu lances tout d'un coup. */}
      <AnimatePresence>
        {s >= 1 && (
          <motion.div key="list" layout initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease, layout: { duration: 0.35 } }} className="absolute inset-x-2.5 bottom-2.5 z-10 overflow-hidden rounded-[20px] bg-[#111] p-2.5 text-white shadow-[0_14px_34px_rgba(0,0,0,0.3)]">
            {sent && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mb-2.5 space-y-2 border-b border-white/10 pb-2.5">
                {([['Réaction à @billionsofficiel', 'Prête à filmer, le reel t’attend'], [firstThumb ? 'Top, d’après ton post' : 'Top, d’après ton vocal', 'La grille est prête, tu classes']] as [string, string][]).map(([title, sub], k) => (
                  <Rise key={title} delay={0.2 + k * 0.35} className="flex items-center gap-2.5">
                    {k === 0 ? <Avatar name="b" src={watch[1]?.img} size={28} /> : firstThumb ? <Img src={firstThumb} fallback={`${A}/reac-lego.jpg`} className="h-7 w-7 shrink-0 rounded-full object-cover" /> : <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-empire text-black"><Mic size={13} /></span>}
                    <div className="min-w-0"><p className="truncate text-[12px] font-semibold leading-tight">{title}</p><p className="truncate text-[10.5px] text-white/55">{sub}</p></div>
                    <span className="ml-auto"><Tick delay={0.5 + k * 0.35} /></span>
                  </Rise>
                ))}
              </motion.div>
            )}
            <motion.div layout="position" className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10"><ListChecks size={16} /></span>
              <p className="text-[12.5px] font-semibold leading-tight">Ma liste<span className="block text-[10.5px] font-normal text-white/55">{count === 0 ? 'Vide pour l’instant' : `${count} contenu${count > 1 ? 's' : ''}`}</span></p>
              <span className="ml-auto flex items-center gap-2">
                <span className="flex -space-x-1.5">
                  {got1 && <motion.span initial={{ scale: 0, y: -40 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }} className="rounded-full ring-2 ring-[#111]"><Avatar name="b" src={watch[1]?.img} size={22} /></motion.span>}
                  {got2 && <motion.span initial={{ scale: 0, y: -40 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }} className="flex h-[22px] w-[22px] items-center justify-center overflow-hidden rounded-full bg-empire text-black ring-2 ring-[#111]">{firstThumb ? <Img src={firstThumb} fallback={`${A}/reac-lego.jpg`} className="h-full w-full object-cover" /> : <Mic size={11} />}</motion.span>}
                </span>
                <motion.span key={sent ? 'ok' : `n${count}`} data-cur="list-go" initial={{ scale: 0.85 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }} className={`flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors duration-300 ${count > 0 ? 'bg-empire text-black' : 'bg-white/10 text-white/50'}`}>{sent ? <><Check size={12} strokeWidth={3} /> Lancé</> : 'Lancer'}</motion.span>
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sheet1 && <FormatSheet key="s1" from={<><Who n={watch[1]?.n ?? 'instagram'} who={watch[1]?.who ?? '@billionsofficiel'} img={watch[1]?.img} size={16} /> Le reel de {watch[1]?.who ?? '@billionsofficiel'}</>} formats={reelSheet(reelFace)} picked={pick1} />}
        {sheet2 && <FormatSheet key="s2" from={firstThumb ? <><Img src={firstThumb} fallback={`${A}/reac-lego.jpg`} className="h-4 w-4 rounded-[4px] object-cover" /> Ton post à {fmtStat(mine[0], profile)}</> : <><Mic size={11} /> Ton vocal d’hier</>} formats={IDEA_SHEET} picked={pick2} />}
      </AnimatePresence>

      {/* Un seul curseur à la fois, celui de la personne : c'est elle qui choisit. */}
      {s === 2 && !open1 && <Aim key="a1" to="watch-1" from={[236, 470]} tone="person" label="Toi" duration={1.0} delay={0.3} />}
      {s === 2 && open1 && !close1 && <Aim key="a2" to="sheet-0" from="watch-1" tone="person" label="Toi" duration={0.8} delay={1.05} />}
      {s === 3 && <Aim key="a3" to="tab-1" from="watch-1" tone="person" label="Toi" side="left" duration={0.9} delay={0.35} />}
      {s === 4 && !open2 && <Aim key="a4" to="idea-0" from="tab-1" tone="person" label="Toi" duration={0.7} delay={0.45} />}
      {s === 4 && open2 && !close2 && <Aim key="a5" to="sheet-0" from="idea-0" tone="person" label="Toi" duration={0.8} delay={1.05} />}
      {s === 5 && <Aim key="a6" to="list-go" from={[110, 400]} tone="person" label="Toi" side="left" duration={1} delay={0.45} />}
    </AppScreen>
  )
}

/* ------------------------------------------------------------------ */
/* Vues en abonnés                                                     */
/* ------------------------------------------------------------------ */

/** 7 réseaux : Empire publie la vidéo, puis écrit le texte pour chaque réseau, en cascade. Vues réelles du post Squeezie. */
const LI_TEXT = 'Squeezie a mis 700 000 € dans une seule vidéo YouTube. C’est plus cher qu’une pub à la télévision.'
const NETS: { n: Net; name: string; kind: string; views: number }[] = [
  { n: 'threads', name: 'Threads', kind: 'texte réécrit', views: 120931 },
  { n: 'linkedin', name: 'LinkedIn', kind: 'texte réécrit', views: 40000 },
  { n: 'instagram', name: 'Instagram', kind: 'vidéo', views: 9592 },
  { n: 'facebook', name: 'Facebook', kind: 'vidéo', views: 3200 },
  { n: 'tiktok', name: 'TikTok', kind: 'vidéo', views: 1173 },
  { n: 'twitter', name: 'X', kind: 'texte réécrit', views: 189 },
  { n: 'youtube', name: 'YouTube', kind: 'vidéo', views: 42 },
]
/** Une étape finie de la cascade : une ligne avec les réseaux servis. */
function DoneLine({ nets, label }: { nets: Net[]; label: string }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }} className={`${card} flex items-center gap-2 px-2.5 py-2`}>
      <span className="flex -space-x-1">{nets.map((n) => <NetDot key={n} n={n} size={20} />)}</span>
      <p className="text-[11.5px] font-semibold">{label}</p>
      <span className="ml-auto"><Tick delay={0.15} /></span>
    </motion.div>
  )
}
/** Un des deux sens de départ : une vidéo qui devient des textes, ou un texte qui devient une vidéo. */
function Way({ n, title, done, children }: { n: number; title: string; done?: boolean; children?: ReactNode }) {
  return (
    <motion.div layout transition={{ duration: 0.4, ease }} className={`${card} overflow-hidden p-2.5`}>
      <motion.div layout="position" className="flex items-center gap-2">
        <span className={`flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold ${done ? 'bg-empire text-black' : 'bg-[#111] text-empire'}`}>{done ? <Check size={11} strokeWidth={3} /> : n}</span>
        <p className="text-[12.5px] font-semibold">{title}</p>
      </motion.div>
      {children && <div className="mt-2.5">{children}</div>}
    </motion.div>
  )
}
const TEXTS_OUT: [NetLike, string][] = [['linkedin', 'LinkedIn'], ['threads', 'Threads et X'], ['substack', 'Newsletter']]
/** Les reels qu'Empire passe en revue avant de garder celui qui illustre ton texte. */
const FOUND = [`${A}/clone-api-avant.jpg`, `${A}/clone-flamant-avant.jpg`, `${A}/squeezie-raw.jpg`]
export const D_NETS = [3600, 6000, 2400, 3400, 5000]
/** Les mots forts d'un post (noms propres, mots longs) : de quoi chercher les reels qui parlent du même sujet. */
const STOP = new Set(['avec', 'dans', 'pour', 'plus', 'cette', 'mais', 'vous', 'nous', 'leur', 'tout', 'tous', 'sont', 'était', 'être', 'avoir', 'comme', 'quand', 'parce', 'aussi', 'très', 'même', 'faire', 'fait', 'depuis', 'encore', 'après', 'avant', 'chez', 'entre', 'sans', 'mon', 'mes', 'ton', 'tes', 'son', 'ses'])
function keywordsOf(text: string) {
  // Pas de mots à apostrophe (« C'est », « P'tite ») ni de petits mots : les mots les plus longs du post, dans l'ordre.
  const words = (text.normalize('NFC').match(/[\p{L}\p{N}-]{5,}/gu) || []).filter((w) => !STOP.has(w.toLowerCase()) && !/['’]/.test(w))
  const top = [...new Set(words.map((w) => w.toLowerCase()))].sort((x, y) => y.length - x.length).slice(0, 3)
  return words.filter((w) => top.includes(w.toLowerCase())).filter((w, i, l) => l.findIndex((x) => x.toLowerCase() === w.toLowerCase()) === i).join(' ')
}
export function NetworksScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_NETS, play, onDone)
  // Avec son compte : c'est son post le plus vu qui entre dans la machine. Sinon, un reel de Kevin.
  const profile = useProfile()
  const top = profile?.posts[0] ?? null
  // Un compte LinkedIn (posts écrits) : l'animation part du texte, qui devient une vidéo. Jamais « ta vidéo devient des textes » sur un texte.
  const textFirst = !!profile && (profile.net === 'linkedin' || !!top?.textOnly)
  const lookFor = textFirst ? s <= 1 : s === 1
  const scan = useSeq(lookFor && play, [900, 1500, 2100])
  const found = useAfter(lookFor && play, 2900)
  // Le texte qui devient une vidéo : son post refait, et son sujet (« Squeezie ») d'après Empire.
  // Les reels montrés sont les vrais reels les plus vus sur ce sujet, pas des images au hasard.
  const ins = useInsight()
  const textPost = profile ? (captionedPosts(profile.posts).find((p) => p.id === ins.postId) || captionedPosts(profile.posts)[0] || null) : null
  const liText = textPost?.caption ? shortCaption(textPost.caption, 150) : LI_TEXT
  // Les reels cherchés : sur le sujet qu'Empire a lu, sinon sur les mots forts de son post (jamais des images au hasard).
  const subject = profile ? ((ins.value?.subject || '').trim() || keywordsOf(liText)) : 'Squeezie'
  const viral = useViral(subject || null)
  const found3 = (viral || []).slice(0, 3)
  const pick = found3[0]
  if (s === 4) {
    return (
      <div className="absolute inset-0 overflow-hidden bg-black text-white">
        <img src={top?.thumb ?? `${A}/t-squeezie.jpg`} alt="" className="absolute inset-0 h-full w-full scale-150 object-cover opacity-60 blur-2xl" />
        <div className="absolute inset-0 bg-black/45" />
        <div className="relative px-3 pt-12">
          <p className="text-center text-[11.5px] font-medium text-white/70">samedi 3 octobre</p>
          <p className="text-center text-[50px] font-semibold leading-none tracking-tight">9:41</p>
          <div className="mt-4 space-y-[5px]">
            {NETS.map((v, i) => (
              <motion.div key={v.n} initial={{ opacity: 0, y: 26, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.2 + i * 0.26 }} className="flex items-center gap-2.5 rounded-[16px] bg-white/[0.16] px-2.5 py-[6px] backdrop-blur-md">
                <NetDot n={v.n} size={26} />
                <div className="min-w-0"><p className="text-[11.5px] font-semibold leading-tight">{v.name}</p><p className="truncate text-[10px] leading-tight text-white/65">{v.kind === 'vidéo' ? 'Ta vidéo est en ligne' : 'Ton post réécrit est en ligne'}</p></div>
                <span className="ml-auto whitespace-nowrap text-[11.5px] font-semibold tabular-nums"><Count to={v.views} delay={700 + i * 260} ms={1300} /> vues</span>
              </motion.div>
            ))}
          </div>
          <Rise delay={2.3} className="mt-2 rounded-2xl bg-empire px-4 py-2.5 text-black"><p className="whitespace-nowrap text-[24px] font-semibold leading-none tracking-tight"><Count to={175127} ms={1500} delay={2400} /> vues</p><p className="mt-1 text-[11px] font-medium text-black/70">sur une seule idée, validée une fois</p></Rise>
        </div>
      </div>
    )
  }
  return (
    <AppScreen title="Multidiffusion">
      {s <= 1 && (
        <>
          <Label>{textFirst ? 'Tu pars de ton post' : 'Tu pars d’une vidéo ou d’un texte'}</Label>
          {!textFirst && <Way n={1} title="Ta vidéo devient des textes" done={s === 1}>
            {s === 0 && (
              <div className="flex items-center gap-2.5">
                <div className="relative h-[142px] w-[80px] shrink-0 overflow-hidden rounded-xl">{top ? <img src={top.thumb} alt="" className="h-full w-full object-cover" /> : <Clip src={`${A}/reac-lego.mp4`} poster={`${A}/reac-lego.jpg`} />}</div>
                <motion.span animate={{ x: [0, 4, 0] }} transition={{ duration: 1, repeat: Infinity }} className="text-neutral-400"><ArrowRight size={16} /></motion.span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  {TEXTS_OUT.map(([n, name], i) => (
                    <Rise key={n} delay={0.6 + i * 0.6} className="flex items-center gap-2 rounded-xl bg-[#f4f4f0] px-2 py-2">
                      <NetDot n={n} size={20} /><p className="min-w-0 flex-1 whitespace-nowrap text-[11.5px] font-semibold">{name}</p><Tick delay={1 + i * 0.6} />
                    </Rise>
                  ))}
                </div>
              </div>
            )}
          </Way>}
          {s === 0 && !textFirst && <Rise delay={2.6} className="text-center text-[11.5px] text-neutral-500">Empire écoute ton reel et écrit avec tes mots.</Rise>}
          {(s === 1 || textFirst) && (
            <Way n={textFirst ? 1 : 2} title="Ton texte devient une vidéo">
              <div className="flex items-start gap-2"><NetDot n="linkedin" size={20} /><p className="line-clamp-3 text-[12.5px] leading-snug">{liText}</p></div>
              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold">{found && (pick || !profile) ? <><Tick /> Le reel le plus vu sur {subject || 'ton sujet'}</> : <><Dots /> <span className="text-neutral-500">{subject ? <>Empire cherche les reels les plus vus sur <b className="text-[#111]">{subject}</b></> : 'Empire cherche le reel viral qui va avec'}</span></>}</p>
              {!found || (profile && !pick) ? (
                <div className="mt-2 flex justify-center gap-2">
                  {(found3.length ? found3.map((r) => ({ src: r.thumb, views: r.views as number | null })) : FOUND.map((src) => ({ src, views: null as number | null }))).map((r, i) => (
                    <div key={r.src + i} className={`relative h-[92px] w-[72px] overflow-hidden rounded-lg transition duration-300 ${scan === i + 1 ? 'ring-2 ring-[#111] ring-offset-2' : 'opacity-50'}`}>
                      <Img src={r.src} fallback={`${A}/squeezie-raw.jpg`} className="h-full w-full object-cover object-top" />
                      {r.views != null && <span className="absolute inset-x-1 bottom-1 rounded bg-black/75 text-center text-[8.5px] font-semibold tabular-nums text-white">{fr(r.views)} vues</span>}
                      {scan === i + 1 && <motion.span initial={{ top: '0%' }} animate={{ top: '100%' }} transition={{ duration: 0.55, ease: 'linear' }} className="absolute inset-x-0 h-0.5 bg-empire shadow-[0_0_10px_2px_rgba(218,252,104,0.8)]" />}
                    </div>
                  ))}
                </div>
              ) : (
                <Rise className="mt-2 flex gap-3">
                  <div className="relative h-[150px] w-[84px] shrink-0 overflow-hidden rounded-xl ring-2 ring-empire">
                    {profile && pick ? <Img src={pick.thumb} fallback={`${A}/squeezie-reel.jpg`} className="h-full w-full object-cover" /> : <Clip src={`${A}/squeezie.mp4`} poster={`${A}/squeezie-reel.jpg`} />}
                    {profile && pick && <span className="absolute inset-x-1 bottom-1 rounded bg-black/75 text-center text-[9px] font-semibold tabular-nums text-white">{fr(pick.views)} vues</span>}
                  </div>
                  <div className="flex flex-1 flex-col justify-center gap-2.5">
                    {[profile && pick?.author ? `Le reel de @${pick.author}` : 'Trouvé parmi les reels qui percent', 'Ton accroche posée dessus', 'Monté, prêt à publier'].map((t, i) => <Rise key={t} delay={0.3 + i * 0.5} className="flex min-w-0 items-center gap-2 text-[11.5px] font-medium leading-tight"><Tick delay={0.4 + i * 0.5} /><span className="truncate">{t}</span></Rise>)}
                  </div>
                </Rise>
              )}
            </Way>
          )}
        </>
      )}

      {s === 2 && (
        <>
          <Label>Une vidéo et son texte : tu valides une fois</Label>
          <Rise className={`${card} p-2.5`}>
            <div className="flex items-center gap-3">
              <div className="relative h-[92px] w-[52px] shrink-0 overflow-hidden rounded-lg">{textFirst && pick ? <Img src={pick.thumb} fallback={`${A}/squeezie-reel.jpg`} className="h-full w-full object-cover" /> : top && !textFirst ? <img src={top.thumb} alt="" className="h-full w-full object-cover" /> : <Clip src={`${A}/squeezie.mp4`} poster={`${A}/squeezie-reel.jpg`} />}</div>
              <div><p className="line-clamp-3 text-[13px] font-semibold leading-snug">{top?.caption || 'Squeezie a mis 700 000 € dans une seule vidéo YouTube.'}</p><p className="mt-1 text-[11px] text-neutral-500">{top ? 'Ta vidéo et ses textes sont prêts' : 'Le reel et ses textes sont prêts'}</p></div>
            </div>
            <motion.p animate={{ scale: [1, 1, 0.95, 1] }} transition={{ duration: 1.9, times: [0, 0.82, 0.9, 1] }} data-cur="validate" className="mt-2.5 rounded-full bg-empire py-2.5 text-center text-[13px] font-semibold">Valider</motion.p>
          </Rise>
          <Aim to="validate" tone="person" label="Toi" from={[230, 470]} duration={1} delay={0.5} />
        </>
      )}

      {s === 3 && (
        <>
          <Label>Empire publie partout, chacun à son format</Label>
          <div className={`${card} divide-y divide-black/[0.05]`}>
            {NETS.map((v, i) => (
              <motion.div key={v.n} initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.15 + i * 0.3 }} className="flex h-[40px] items-center gap-2.5 px-2.5">
                <NetDot n={v.n} size={24} />
                <p className="text-[12.5px] font-semibold">{v.name}</p>
                <p className="text-[10.5px] text-neutral-500">{v.kind === 'vidéo' ? 'la vidéo' : 'le texte, réécrit'}</p>
                <span className="ml-auto"><Tick delay={0.45 + i * 0.3} /></span>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </AppScreen>
  )
}

/** Un interrupteur que le curseur d'Empire allume : c'est lui qui dit « automatique ». */
export function AutoSwitch({ on, title, sub }: { on: boolean; title: string; sub: string }) {
  return (
    <div className={`${card} flex items-center gap-3 p-3`}>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition duration-300 ${on ? 'bg-empire' : 'bg-[#f1f1ec] text-neutral-400'}`}><RotateCw size={17} /></span>
      <div className="min-w-0"><p className="text-[12.5px] font-semibold leading-tight">{title}</p><p className="text-[10.5px] text-neutral-500">{sub}</p></div>
      <span className={`ml-auto flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[2px] transition duration-300 ${on ? 'bg-[#111]' : 'bg-neutral-300'}`}><motion.i animate={{ x: on ? 16 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="block h-[18px] w-[18px] rounded-full bg-white shadow" /></span>
    </div>
  )
}

type Item = { img: string; views: number }
function PickGrid({ items, best, picked, dim, min }: { items: Item[]; best: number; picked: boolean; dim: boolean; min?: number }) {
  return (
    <motion.div layout transition={{ duration: 0.35, ease }} className="grid grid-cols-3 gap-1.5">
      {items.map((p, i) => {
        const ok = min == null || p.views >= min
        return (
          <div key={p.img} className={`relative aspect-[4/5] overflow-hidden rounded-xl transition duration-500 ${(dim && i !== best) || !ok ? 'opacity-25' : ''} ${picked && i === best ? 'ring-2 ring-[#111] ring-offset-2 ring-offset-[#f4f4f0]' : ''}`}>
            <img src={p.img} alt="" className="h-full w-full object-cover" />
            {min != null && ok && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.15 + i * 0.1 }} className="absolute right-1 top-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-empire text-black"><Check size={11} strokeWidth={3} /></motion.span>}
            <span className="absolute inset-x-1 bottom-1 rounded-md bg-black/75 py-0.5 text-center text-[9.5px] font-semibold tabular-nums text-white">{fr(p.views)}</span>
          </div>
        )
      })}
    </motion.div>
  )
}

/** La règle que tu fixes une fois : l'interrupteur, et le seuil de vues à partir duquel Empire agit seul. */
const THRESHOLDS = [1000, 10000, 100000]
function RuleCard({ on, title, sub, rule, value, ladder = THRESHOLDS, unit = 'vues' }: { on: boolean; title: string; sub: string; rule: string; value: number | null; ladder?: number[]; unit?: string }) {
  return (
    <motion.div layout transition={{ duration: 0.35, ease }} className={`${card} overflow-hidden p-3`}>
      <div className="flex items-center gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition duration-300 ${on ? 'bg-empire' : 'bg-[#f1f1ec] text-neutral-400'}`}><motion.span animate={{ rotate: on ? 360 : 0 }} transition={{ duration: 0.7, ease }} className="flex"><RotateCw size={17} /></motion.span></span>
        <div className="min-w-0"><p className="text-[12.5px] font-semibold leading-tight">{title}</p><p className="text-[10.5px] text-neutral-500">{sub}</p></div>
        <span data-cur="rule-switch" className={`ml-auto flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[2px] transition duration-300 ${on ? 'bg-[#111]' : 'bg-neutral-300'}`}><motion.i animate={{ x: on ? 16 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="block h-[18px] w-[18px] rounded-full bg-white shadow" /></span>
      </div>
      {/* Le seuil n'apparaît qu'une fois l'automatisme allumé : on allume, puis on règle. */}
      <AnimatePresence initial={false}>
        {on && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} transition={{ duration: 0.4, ease }}>
            <p className="pt-2.5 text-[10.5px] font-semibold text-neutral-500">{rule}</p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {ladder.map((v) => <span key={v} data-cur={`rule-${v}`} className={`whitespace-nowrap rounded-full py-1.5 text-center text-[10px] font-semibold tabular-nums tracking-tight transition duration-300 ${value === v ? 'scale-105 bg-[#111] text-empire' : 'bg-[#f1f1ec] text-neutral-500'}`}>{fr(v)} {unit}</span>)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
/** Le curseur allume l'interrupteur, puis choisit le seuil. */
function useRule(play: boolean, thr = 10000) {
  const [min, setMin] = useState<number | null>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!play) return
    const a = setTimeout(() => setOn(true), 1150)
    const b = setTimeout(() => setMin(thr), 2750)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [play, thr])
  return { min, on }
}
/** Le curseur d'Empire allume l'interrupteur, puis choisit le seuil : deux gestes, deux vrais boutons, un seul curseur. */
function RuleCursor({ thr = 10000 }: { thr?: number }) {
  const second = useAfter(true, 1500)
  return second
    ? <Aim key="b" to={`rule-${thr}`} from="rule-switch" side="left" duration={0.9} delay={0.3} />
    : <Aim key="a" to="rule-switch" from={[150, 480]} side="left" duration={0.85} delay={0.25} />
}
/** Sur Threads puis sur X : Empire clique « Publier » dès que le texte est écrit. */
/** Tous les posts qui dépassent le seuil partent en file : un par semaine, le plus vu d'abord. */
const WHEN = ['Cette semaine', 'Dans 1 semaine', 'Dans 2 semaines', 'Dans 3 semaines']
function Queue({ items, sent, done, min = 10000, unit = 'vues' }: { items: Item[]; sent: boolean; done: string; min?: number; unit?: string }) {
  const list = items.filter((p) => p.views >= min).sort((x, y) => y.views - x.views).slice(0, WHEN.length)
  return (
    <div className="space-y-1.5">
      {list.map((p, i) => (
        <motion.div key={p.img} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, ease, delay: 0.2 + i * 0.3 }} className={`${card} flex items-center gap-2.5 px-2.5 py-1.5`}>
          <img src={p.img} alt="" className="h-[38px] w-[30px] shrink-0 rounded-md object-cover" />
          <div className="min-w-0"><p className="text-[12px] font-semibold leading-tight">{WHEN[i]}</p><p className="text-[10.5px] tabular-nums text-neutral-500">{fr(p.views)} {unit}</p></div>
          <span className={`ml-auto flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors duration-300 ${i === 0 && sent ? 'bg-empire text-black' : 'bg-[#f1f1ec] text-neutral-500'}`}>{i === 0 && sent ? <><Check size={10} strokeWidth={3} /> {done}</> : 'Programmé'}</span>
        </motion.div>
      ))}
    </div>
  )
}

/** Republication automatique : tu fixes le seuil, tous les posts qui l'ont dépassé repartent, un par semaine. Chiffres réels. */
const POSTS: Item[] = [
  { img: `${A}/t-35ans.jpg`, views: 8957 },
  { img: `${A}/t-lego.jpg`, views: 39395 },
  { img: `${A}/t-pompes.jpg`, views: 10790 },
  { img: `${A}/t-gta.jpg`, views: 27552 },
  { img: `${A}/t-squeezie.jpg`, views: 131927 },
  { img: `${A}/t-melty.jpg`, views: 7303 },
]
export const D_REPOST = [4200, 3600, 2600, 4000]
export function RepostScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_REPOST, play, onDone)
  // Avec son compte : ses six posts les plus vus, et un seuil que 2 à 4 d'entre eux dépassent. Sinon, les posts de Kevin.
  const profile = useProfile()
  const minePosts = profile && profile.posts.length >= 3 ? profile.posts.slice(0, 6) : null
  // Sur LinkedIn, ses vraies réactions : la règle se règle en réactions, pas en vues inventées.
  const score = scoreFor(profile)
  const unit = minePosts ? unitOf(profile) : 'vues'
  const items: Item[] = minePosts ? minePosts.map((p) => ({ img: p.thumb, views: score(p) })) : POSTS
  const thr = minePosts ? thresholdFor(minePosts, score) : 10000
  const ladder = minePosts ? ladderFor(minePosts, score) : THRESHOLDS
  const { min, on } = useRule(play, thr)
  const over = items.filter((p) => p.views >= thr).length
  const best = items.reduce((a, b) => (b.views > a.views ? b : a), items[0])
  return (
    <AppScreen title="Republication">
      <RuleCard on={on} title="Republication automatique" sub={on ? 'Activée · chaque semaine' : 'Désactivée'} rule="Republier tout seul mes posts à plus de" value={min} ladder={ladder} unit={unit} />
      {s === 0 ? (
        <PickGrid items={items} best={-1} picked={false} dim={false} min={min ?? undefined} />
      ) : (
        <>
          <Rise><Label>{over} post{over > 1 ? 's' : ''} dépasse{over > 1 ? 'nt' : ''} {fr(thr)} {unit} : un par semaine</Label></Rise>
          <Queue items={items} min={thr} sent={s >= 2} done="Republié" unit={unit} />
        </>
      )}
      {s === 3 && (minePosts
        ? <Big sub="sur ton meilleur post, qui repart cette semaine sans que tu y touches"><Count to={best.views} ms={1500} /> {unit}</Big>
        : <Big sub="pour le premier, sans que tu y touches"><Count to={206647} ms={1500} /> vues</Big>)}
      {s === 0 && <RuleCursor thr={thr} />}
    </AppScreen>
  )
}

/** Reels d'essai automatiques : même règle, et chaque reel repart vers des gens qui ne te suivent pas. */
const REELS: Item[] = [
  { img: `${A}/t-gta.jpg`, views: 27552 },
  { img: `${A}/t-pompes.jpg`, views: 10790 },
  { img: `${A}/t-lego.jpg`, views: 39395 },
  { img: `${A}/t-35ans.jpg`, views: 8957 },
  { img: `${A}/clone-flamant.jpg`, views: 32221 },
  { img: `${A}/t-melty.jpg`, views: 7303 },
]
export const D_TRIAL = [4200, 3800, 3600, 3400]
export function TrialScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_TRIAL, play, onDone)
  // Avec son compte : ses six reels les plus vus, et un seuil que 2 à 4 d'entre eux dépassent. Le reel parti en essai est son meilleur.
  const profile = useProfile()
  const minePosts = profile && profile.posts.length >= 3 ? profile.posts.slice(0, 6) : null
  const tScore = scoreFor(profile)
  const tUnit = minePosts ? unitOf(profile) : 'vues'
  const reels: Item[] = minePosts ? minePosts.map((p) => ({ img: p.thumb, views: tScore(p) })) : REELS
  const thr = minePosts ? thresholdFor(minePosts, tScore) : 10000
  const tLadder = minePosts ? ladderFor(minePosts, tScore) : THRESHOLDS
  const over = reels.filter((p) => p.views >= thr).length
  const best = minePosts ? minePosts.reduce((a, b) => (tScore(b) > tScore(a) ? b : a), minePosts[0]) : null
  const { min, on } = useRule(play, thr)
  const [sent, setSent] = useState(false)
  useEffect(() => { if (s !== 1) return; const t = setTimeout(() => setSent(true), 2700); return () => clearTimeout(t) }, [s])
  return (
    <AnimatePresence initial={false}>
      {s < 2 ? (
        <Layer id="pick">
          <AppScreen title="Reels d’essai">
            <RuleCard on={on} title="Reels d’essai automatiques" sub={on ? 'Activés · un par semaine' : 'Désactivés'} rule="Envoyer en essai mes reels à plus de" value={min} ladder={tLadder} unit={tUnit} />
            {s === 0 ? (
              <PickGrid items={reels} best={-1} picked={false} dim={false} min={min ?? undefined} />
            ) : (
              <>
                <Rise><Label>{over} reel{over > 1 ? 's' : ''} dépasse{over > 1 ? 'nt' : ''} {fr(thr)} {tUnit} : un essai par semaine</Label></Rise>
                <Queue items={reels} min={thr} sent={sent} done="Parti en essai" />
              </>
            )}
            {s === 0 && <RuleCursor thr={thr} />}
          </AppScreen>
        </Layer>
      ) : (
        <Layer id="test">
          <AppScreen title="Reel d’essai">
            <div className={`${card} flex items-center gap-3 p-2.5`}>
              <div className="relative h-[92px] w-[52px] shrink-0 overflow-hidden rounded-lg">{best ? <Img src={best.thumb} fallback={`${A}/reac-lego.jpg`} className="h-full w-full object-cover" /> : <Clip src={`${A}/reac-lego.mp4`} poster={`${A}/reac-lego.jpg`} />}</div>
              <div><p className="flex items-center gap-1.5 text-[12.5px] font-semibold leading-snug"><RotateCw size={12} /> Parti en essai, tout seul</p>{best && <p className="mt-0.5 text-[11px] font-semibold tabular-nums">Ton meilleur reel · {fmtStat(best, profile)}</p>}<p className="mt-0.5 text-[11px] leading-snug text-neutral-500">Instagram le montre à des inconnus. Il n’apparaît pas sur ton profil.</p></div>
            </div>
            <div className={`${card} p-3`}>
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-400"><EyeOff size={12} /> Tes abonnés l’ont déjà vu</p>
              <div className="mt-1.5 flex gap-1">{Array.from({ length: 14 }).map((_, i) => <span key={i} className="h-3 w-3 rounded-full bg-neutral-200" />)}</div>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold"><Eye size={12} /> Ceux qui ne te suivent pas le découvrent</p>
              <div className="mt-1.5 grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1">
                {Array.from({ length: 56 }).map((_, i) => <motion.span key={i} className="aspect-square rounded-full" initial={{ backgroundColor: '#e5e5e5', scale: 1 }} animate={{ backgroundColor: '#111111', scale: [1, 1.35, 1] }} transition={{ delay: 0.5 + ((i * 11) % 56) * 0.045, duration: 0.3 }} />)}
              </div>
            </div>
            <Big sub="ont vu ton reel cette semaine"><Count to={3400} ms={2600} delay={500} /> inconnus</Big>
            {s === 3 && <Rise className={`${card} p-3`}><p className="text-[12.5px] font-semibold leading-snug">Ton profil ne change pas. La semaine prochaine, le reel suivant part à son tour.</p></Rise>}
          </AppScreen>
        </Layer>
      )}
    </AnimatePresence>
  )
}

/** Clipping automatique : ton équipe, tes clients, qui tu veux, repartagent tes posts sur leur compte. Chiffres d'exemple. */
const RELAYS: { n: Net; who: string; role: string; what: string; views: number }[] = [
  { n: 'linkedin', who: 'Léa', role: 'ton équipe', what: 'ton post', views: 3400 },
  { n: 'instagram', who: 'Marc', role: 'ton associé', what: 'ton reel', views: 2100 },
  { n: 'tiktok', who: 'Sarah', role: 'clippeuse', what: 'ton reel', views: 4300 },
  { n: 'linkedin', who: 'Hugo', role: 'un client', what: 'ton post', views: 1500 },
  { n: 'instagram', who: 'Inès', role: 'une abonnée', what: 'ton reel', views: 1200 },
  { n: 'facebook', who: 'Paul', role: 'ton équipe', what: 'ton reel', views: 2500 },
]
function Toggle({ on }: { on: boolean }) {
  return <span className={`flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[2px] transition duration-300 ${on ? 'bg-[#111]' : 'bg-neutral-300'}`}><motion.i animate={{ x: on ? 16 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="block h-[18px] w-[18px] rounded-full bg-white shadow" /></span>
}
export const D_CLIP = [3800, 4600, 4400]
export function ClipScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_CLIP, play, onDone)
  const team = useAfter(s === 0 && play, 1400) || s > 0
  const anyone = useAfter(s === 0 && play, 2400) || s > 0
  // Avec son compte : c'est son post le plus vu qui est repartagé, sous son nom et avec ses vraies vues.
  const profile = useProfile()
  const top = profile?.posts[0] ?? null
  return (
    <AppScreen title="Clipping automatique">
      <div className={`${card} flex items-center gap-3 p-2`}>
        <div className="relative h-[60px] w-[34px] shrink-0 overflow-hidden rounded-md">{top ? <Img src={top.thumb} fallback={`${A}/reac-lego.jpg`} className="h-full w-full object-cover" /> : <Clip src={`${A}/reac-lego.mp4`} poster={`${A}/reac-lego.jpg`} />}</div>
        <div className="min-w-0">
          {profile
            ? <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold leading-snug"><Avatar name={profile.name} src={profile.photo} fallback={KEVIN} size={16} /><span className="truncate">{profile.name}</span></p>
            : <p className="text-[12.5px] font-semibold leading-snug">Ton reel</p>}
          <p className="truncate text-[11px] text-neutral-500">{profile ? `@${profile.handle}` : 'Publié sur ton compte'}{(top || !profile) && <> · <b className="font-semibold tabular-nums text-black">{fr(top ? top.views : 39395)} vues</b></>}</p>
        </div>
      </div>
      {s === 0 ? (
        <>
          <Label>Qui peut repartager tes posts ?</Label>
          <div className={`${card} divide-y divide-black/[0.05]`}>
            <div className="flex items-center gap-2.5 p-2.5">
              <span className="flex shrink-0 -space-x-2">{['lea', 'marc', 'paul'].map((p) => <span key={p} className="rounded-full ring-2 ring-white"><Avatar name={p} size={26} /></span>)}</span>
              <div className="min-w-0"><p className="text-[12.5px] font-semibold leading-tight">Mon équipe</p><p className="truncate text-[10.5px] text-neutral-500">Salariés, associés</p></div>
              <span data-cur="clip-team" className="ml-auto"><Toggle on={team} /></span>
            </div>
            <div className="flex items-center gap-2.5 p-2.5">
              <span className="flex shrink-0 -space-x-2">{['sarah', 'hugo', 'ines'].map((p) => <span key={p} className="rounded-full ring-2 ring-white"><Avatar name={p} size={26} /></span>)}</span>
              <div className="min-w-0"><p className="text-[12.5px] font-semibold leading-tight">N’importe qui</p><p className="truncate text-[10.5px] text-neutral-500">Clients, abonnés</p></div>
              <span data-cur="clip-anyone" className="ml-auto"><Toggle on={anyone} /></span>
            </div>
          </div>
          {anyone && <Rise delay={0.3} className="text-center text-[11.5px] leading-snug text-neutral-500">Ils acceptent une fois, sur LinkedIn, Instagram ou TikTok.<br />Ensuite, tout repart tout seul, avec ton lien.</Rise>}
          {play && !team && <Aim key="c1" to="clip-team" from={[120, 470]} tone="person" label="Toi" side="left" duration={0.9} delay={0.5} />}
          {play && team && !anyone && <Aim key="c2" to="clip-anyone" from="clip-team" tone="person" label="Toi" side="left" duration={0.6} delay={0.4} />}
        </>
      ) : (
        <>
          <Label>{s === 1 ? 'Dès que tu publies, ils repartagent' : 'Ce que leurs comptes t’ont rapporté'}</Label>
          <div className={`${card} divide-y divide-black/[0.05]`}>
            {RELAYS.map((r, i) => (
              <motion.div key={r.who} initial={{ opacity: 0, y: -14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 24, delay: s === 1 ? 0.25 + i * 0.6 : 0 }} className="flex h-[44px] items-center gap-2.5 px-2.5">
                <span className="relative shrink-0"><Avatar name={r.who} size={28} /><span className="absolute -bottom-1 -right-1.5 rounded-[5px] ring-2 ring-white"><NetDot n={r.n} size={14} /></span></span>
                <p className="min-w-0 flex-1 truncate text-[12px] leading-tight"><b className="font-semibold">{r.who}</b>{s === 1 ? ` a repartagé ${r.what}` : ''}<span className="block truncate text-[10px] text-neutral-500">{r.role}</span></p>
                {s === 1 ? <Tick delay={0.5 + i * 0.6} /> : <span className="whitespace-nowrap text-[12px] font-semibold tabular-nums">+ <Count to={r.views} ms={1000} delay={150 + i * 150} /></span>}
              </motion.div>
            ))}
          </div>
          {s === 2 && <Big sub="de plus, sans rien demander à personne">+ <Count to={15000} ms={1500} delay={500} /> vues</Big>}
        </>
      )}
    </AppScreen>
  )
}

/** Shooting : une photo de toi, prise au téléphone. Sur chaque post, Empire crée la photo ou la miniature qui va avec. */
const SHOTS: { n: NetLike; title: string; kind: string; img: string; wide?: boolean }[] = [
  { n: 'linkedin', title: '99 % de mes nouveaux abonnés me répondent', kind: 'Image du post', img: `${A}/shoot-cafe.jpg` },
  { n: 'youtube', title: 'Respire : lancée avec une seule vidéo', kind: 'Miniature', img: `${A}/yt-respire.jpg`, wide: true },
  { n: 'instagram', title: 'J’ai 35 ans et je suis célibataire', kind: 'Couverture', img: `${A}/ig/ig-hero.jpg` },
  { n: 'threads', title: 'LEGO ne vend pas des briques', kind: 'Image du post', img: `${A}/kevin-terrasse.jpg` },
]
const GRID = Array.from({ length: 9 }, (_, i) => `${A}/ig/ig${i + 1}.jpg`)
export const D_SHOOT = [2400, 4400, 3400, 3800, 3600]
export function ShootScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_SHOOT, play, onDone)
  // Les images arrivent l'une après l'autre, une par post.
  const made = useSeq(s === 1 && play, [500, 1300, 2100, 2900])
  const filled = s > 1 ? 4 : s === 1 ? made : 0
  // Avec son compte : sa photo de profil est la photo de départ, les titres viennent de ses posts, et son profil Instagram montre ses vraies vignettes.
  const profile = useProfile()
  const photo = profile?.photo ?? null
  const titles = profile ? captionedPosts(profile.posts).slice(0, 4).map((p) => shortCaption(p.caption, 60)) : []
  const shots = SHOTS.map((p, i) => ({ ...p, title: titles[i] || p.title }))
  const who = profile?.name || 'Toi'
  const job = realJob(profile)
  // Les couvertures de reels créées par Empire : toujours les vraies images d'exemple, jamais ses vignettes brutes.
  const grid = GRID
  return (
    <AnimatePresence initial={false}>
      {s < 2 ? (
        <Layer id="shoot">
          <AppScreen title="Shooting">
            <div className={`${card} flex items-center gap-3 p-2.5`}>
              <Img src={photo} fallback="/demo/kevin-speaking-v11.jpg" className="h-[52px] w-[52px] shrink-0 rounded-xl object-cover" />
              <div className="min-w-0"><p className="text-[12.5px] font-semibold leading-tight">{photo ? 'Ta photo de profil' : 'Une photo de toi'}</p><p className="truncate whitespace-nowrap text-[11px] text-neutral-500">{photo && profile ? `@${profile.handle} · ça suffit` : 'Prise au téléphone, ça suffit'}</p></div>
              <span className="ml-auto"><Tick delay={0.5} /></span>
            </div>
            <Label>{s === 0 ? 'Tes posts de la semaine n’ont pas d’image' : 'Empire crée la photo de chaque post'}</Label>
            <div className={`${card} divide-y divide-black/[0.05]`}>
              {shots.map((p, i) => (
                <motion.div key={p.n} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease, delay: 0.3 + i * 0.25 }} className="grid h-[62px] grid-cols-[24px_minmax(0,1fr)_64px] items-center gap-2.5 px-2.5">
                  <NetDot n={p.n} size={24} />
                  <div className="min-w-0"><p className="truncate text-[11.5px] font-semibold leading-tight">{p.title}</p><p className={`mt-1 flex items-center gap-1 text-[10.5px] ${filled > i ? 'font-semibold text-black' : 'text-neutral-400'}`}>{filled > i && <Check size={11} strokeWidth={3} />}{p.kind}{filled > i ? ' créée' : ' manquante'}</p></div>
                  <span data-cur={`shot-${i}`} className={`relative flex h-[46px] w-[64px] items-center justify-center overflow-hidden rounded-lg ${filled > i ? '' : 'border border-dashed border-neutral-300 bg-[#f4f4f0]'}`}>
                    {filled > i
                      ? <><motion.img src={p.img} alt="" initial={{ filter: 'blur(10px) brightness(1.6)', scale: 1.2 }} animate={{ filter: 'blur(0px) brightness(1)', scale: 1 }} transition={{ duration: 0.7, ease }} style={{ objectPosition: p.wide ? 'center' : '50% 22%' }} className="h-full w-full object-cover" /><Shimmer delay={0.1} /></>
                      : <ImageIcon size={15} className="text-neutral-300" />}
                  </span>
                </motion.div>
              ))}
            </div>
            {s === 1 && made >= 4 && <Rise className="rounded-2xl bg-[#111] p-3.5 text-white"><p className="flex items-center gap-2 text-[12.5px] font-semibold leading-snug"><Tick /> 4 images, une par post. Sans photographe.</p></Rise>}
            {s === 1 && made < 4 && <Aim key={made} to={`shot-${made}`} from={made === 0 ? [60, 110] : `shot-${made - 1}`} duration={0.45} click={false} side="left" />}
          </AppScreen>
        </Layer>
      ) : s === 2 ? (
        <Layer id="post" className="bg-[#f3f2ef] px-2.5 pt-11">
          <div className={`${card} overflow-hidden`}>
            <div className="p-3">
              <div className="flex items-center gap-2.5"><Avatar name="toi" src={photo} fallback={KEVIN} size={34} /><div className="min-w-0"><p className="truncate text-[12.5px] font-semibold leading-tight">{who}</p><p className="truncate text-[10px] text-neutral-500">{job || 'Post LinkedIn'}</p></div><span className="ml-auto"><NetDot n="linkedin" size={22} /></span></div>
              <p className="mt-2.5 line-clamp-2 text-[13px] leading-snug">{titles[0] || '99 % de mes nouveaux abonnés me répondent.'}</p>
            </div>
            <motion.img initial={{ scale: 1.15, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, ease, delay: 0.2 }} src={`${A}/shoot-cafe.jpg`} alt="" style={{ objectPosition: '50% 20%' }} className="h-[300px] w-full object-cover" />
            <div className="flex items-center justify-around px-3 py-2.5 text-[10.5px] font-semibold text-neutral-500"><span>J’aime</span><span>Commenter</span><span>Republier</span><span>Envoyer</span></div>
          </div>
          <Rise delay={1} className="mt-2.5 flex items-center gap-2 rounded-2xl bg-[#111] p-3 text-[12.5px] font-semibold text-white"><Tick delay={1.1} /> Sur LinkedIn : l’image de ton post</Rise>
        </Layer>
      ) : s === 3 ? (
        /* La miniature, comme on la voit dans l'app YouTube. */
        <Layer id="yt" className="flex flex-col bg-white">
          <div className="flex items-center gap-1.5 px-3.5 pb-2 pt-10">
            <span className="flex h-[18px] w-[26px] items-center justify-center rounded-[6px] bg-[#ff0000]"><Play size={9} className="fill-white text-white" /></span>
            <p className="text-[16px] font-bold tracking-tighter">YouTube</p>
            <span className="ml-auto flex items-center gap-4 text-neutral-800"><Search size={17} /><Avatar name="toi" src={photo} fallback={KEVIN} size={22} /></span>
          </div>
          <div className="flex gap-1.5 px-3.5 pb-2.5 text-[11px] font-semibold">{['Tous', 'Business', 'Marques', 'Récents'].map((c, i) => <span key={c} className={`rounded-lg px-2.5 py-1 ${i === 0 ? 'bg-[#0f0f0f] text-white' : 'bg-neutral-100'}`}>{c}</span>)}</div>
          <div className="relative">
            <motion.img initial={{ scale: 1.12, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, ease, delay: 0.15 }} src={`${A}/yt-respire.jpg`} alt="" className="aspect-video w-full object-cover" />
            <span className="absolute bottom-1.5 right-1.5 rounded bg-black/85 px-1 py-[1px] text-[9.5px] font-semibold text-white">14:32</span>
          </div>
          <div className="flex items-start gap-2.5 px-3.5 pt-2.5">
            <Avatar name="toi" src={photo} fallback={KEVIN} size={30} />
            <div className="min-w-0 flex-1"><p className="line-clamp-2 text-[13px] font-semibold leading-snug">{titles[1] || 'Comment Respire s’est lancée avec une seule vidéo'}</p><p className="mt-0.5 truncate text-[10.5px] text-neutral-500">{who} · il y a 2 jours</p></div>
            <MoreVertical size={15} className="mt-0.5 text-neutral-500" />
          </div>
          <Rise delay={1} className="mx-3.5 mt-3 flex items-center gap-2 rounded-2xl bg-[#111] p-3 text-[12.5px] font-semibold text-white"><Tick delay={1.1} /> Sur YouTube : la miniature de ta vidéo</Rise>
          <div className="flex-1" />
          <div className="flex items-start justify-around border-t border-neutral-200 bg-white px-2 pb-3 pt-2 text-[8.5px] text-neutral-700">
            {([['Accueil', Home], ['Shorts', Clapperboard], ['', SquarePlus], ['Abonnements', Layers]] as [string, typeof Home][]).map(([name, Icon], k) => <span key={k} className="flex flex-col items-center gap-0.5"><Icon size={k === 2 ? 24 : 17} />{name}</span>)}
            <span className="flex flex-col items-center gap-0.5"><Avatar name="toi" src={photo} fallback={KEVIN} size={17} />Vous</span>
          </div>
        </Layer>
      ) : (
        /* Les couvertures des reels, sur le profil Instagram. */
        <Layer id="ig" className="flex flex-col bg-white">
          <p className="truncate px-4 pt-10 text-[15px] font-bold tracking-tight">{profile ? (profile.name || profile.handle) : 'toi'}</p>
          <div className="flex items-center gap-5 px-4 pt-3">
            <span className="rounded-full p-[2px] ring-2 ring-[#e1306c]"><Avatar name="toi" src={photo} fallback={KEVIN} size={58} /></span>
            {profile
              ? <div className="min-w-0 flex-1 text-[10.5px] text-neutral-600"><p className="truncate text-[13px] font-semibold text-black">{profile.name}</p>{profile.followers != null && <p><b className="font-semibold tabular-nums text-black">{fr(profile.followers)}</b> abonnés</p>}</div>
              : <div className="flex flex-1 justify-around text-center text-[10.5px] text-neutral-600">{([['128', 'publications'], ['2 340', 'abonnés'], ['412', 'suivis']] as [string, string][]).map(([v, l]) => <p key={l}><b className="block text-[14px] font-semibold text-black">{v}</b>{l}</p>)}</div>}
          </div>
          <div className="mt-4 flex border-y border-neutral-200 text-neutral-400"><span className="flex flex-1 justify-center border-b-2 border-black py-2 text-black"><Grid3x3 size={17} /></span><span className="flex flex-1 justify-center py-2"><Clapperboard size={17} /></span></div>
          <div className="grid grid-cols-3 gap-[2px]">
            {grid.map((src, i) => (
              <motion.div key={`${src}-${i}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, ease, delay: 0.15 + i * 0.12 }} className="relative aspect-[4/5] overflow-hidden bg-neutral-100">
                <Img src={src} fallback={GRID[i % GRID.length]} style={{ objectPosition: '50% 20%' }} className="h-full w-full object-cover" />
                {i % 2 === 0 && <Shimmer delay={0.4 + i * 0.12} />}
              </motion.div>
            ))}
          </div>
          <Rise delay={1.1} className="mx-3.5 mt-3 flex items-center gap-2 rounded-2xl bg-[#111] p-3 text-[12.5px] font-semibold text-white"><Tick delay={1.2} /> Sur Instagram : les couvertures de tes reels</Rise>
        </Layer>
      )}
    </AnimatePresence>
  )
}
