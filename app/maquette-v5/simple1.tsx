'use client'

/**
 * MAQUETTE V5 : les cinq premières scènes du fil rouge (Copie, Clone, Veille, Formats, Long).
 * Chaque scène démarre exactement sur l'image de fin de la précédente (`XxxEndFrame`), puis la transforme.
 * Long finit sur `BurstFrame` (chain.tsx), où MCP reprend.
 */

import { useContext, useEffect, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Check, Scissors } from 'lucide-react'
import { Avatar, Cursor, Detect, Img, KEVIN, Pill, SpeedCtx, card, useAfter, useChainGo, useSeq, useSteps, type SceneProps } from './phone'
import { shortCaption, useCompetitors, useProfile } from './profile'
import { BURST5, BURST_ORIGIN, BURST_W, Boom, BurstFrame, ClipCard, Flash } from './chain'
import { MeMedia, RivalMedia, useMine, useRival } from './mine'

const A = '/maquette-v5'
const fr = (n: number) => n.toLocaleString('fr-FR').replace(/\s/g, ' ')
const mega = (n: number) => `${(n / 1e6).toFixed(1).replace('.', ',')} M`
const DARK = '#0b0b0c'
const CREAM = '#f4f4f0'

/* ------------------------------------------------------------------ */
/* Pièces communes                                                     */
/* ------------------------------------------------------------------ */

/** Les transformations d'un même élément : un ressort ample, qui déborde à peine. */
const MORPH = { type: 'spring', stiffness: 110, damping: 18 } as const
const SWIPE = { type: 'spring', stiffness: 90, damping: 19 } as const

/** La fenêtre d'un reel plein écran, sous la barre d'état. */
const WIN = 'absolute inset-x-0 top-[30px] h-[508px] overflow-hidden'
const FULL = { left: 0, top: 30, width: 286, height: 508, borderRadius: 0 }
const STRIP = 'absolute inset-x-0 bottom-0 flex h-[68px] items-center gap-2 px-3'
const BADGE = 'rounded-full bg-empire px-4 py-2 text-[18px] font-bold tracking-tight text-black shadow-[0_0_30px_rgba(218,252,104,0.55)]'

/** Une vidéo muette en boucle : son image d'affiche tient la place tant qu'elle charge (pas d'écran de chargement). */
function Vid({ src, poster }: { src: string; poster: string }) {
  return <video src={src} poster={poster} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
}

/** Un calque qui apparaît ou s'efface sans jamais sauter : rendu tel quel au montage. */
function Fade({ on, className = '', children }: { on: boolean; className?: string; children?: ReactNode }) {
  return <motion.div initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.4 }} className={`pointer-events-none ${className}`}>{children}</motion.div>
}

/** Un compteur qui s'emballe jusqu'à sa valeur. */
function Run({ to, from = 0, ms = 1200, delay = 0, fmt = fr }: { to: number; from?: number; ms?: number; delay?: number; fmt?: (n: number) => string }) {
  const speed = useContext(SpeedCtx)
  const [v, setV] = useState(from)
  useEffect(() => {
    let raf = 0
    setV(from)
    const t = setTimeout(() => {
      const t0 = performance.now()
      const tick = (now: number) => {
        const q = Math.min(1, (now - t0) / (ms / speed))
        setV(Math.round(from + (to - from) * (1 - Math.pow(1 - q, 3))))
        if (q < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay / speed)
    return () => { clearTimeout(t); cancelAnimationFrame(raf) }
  }, [to, from, ms, delay, speed])
  return <>{fmt(v)}</>
}

/** Ta signature sous ton reel. */
function MeTag() {
  const profile = useProfile()
  return (
    <>
      <Avatar name={profile?.handle ?? 'createur'} src={profile?.photo} fallback={KEVIN} size={22} />
      <span className="truncate text-[12.5px] font-semibold">{profile ? `@${profile.handle}` : 'Ta version'}</span>
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-empire text-black"><Check size={10} strokeWidth={3.5} /></span>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Copie                                                               */
/* ------------------------------------------------------------------ */


/** Ta version : une de tes vidéos quand ton compte est lu, sinon celle de l'exemple. */
function MineVid() {
  return <MeMedia i={0} src={`${A}/copie-moi.mp4`} poster="/demo/leadmagnet-result-20261104.jpg" />
}
/** Le reel cloné, avec toi dedans. */
function CloneVid() {
  return <MeMedia i={1} src={`${A}/clone-api.mp4`} poster={`${A}/clone-api.jpg`} />
}
function MineBadge({ boom = false, run = false }: { boom?: boolean; run?: boolean }) {
  // Sur ton compte, aucun chiffre promis : ta version est prête, c'est tout.
  const { real } = useMine()
  return (
    <div className="absolute inset-x-0 top-[440px] flex justify-center">
      <Boom on={boom} className="rounded-full"><span className={BADGE}>{real ? 'Ta version est prête' : <>{run ? <Run from={1200000} to={2400000} ms={1100} delay={500} fmt={mega} /> : mega(2400000)} vues</>}</span></Boom>
    </div>
  )
}
/** Les vues du reel d'origine : celles du vrai reel de ton concurrent quand on l'a trouvé. */
function SourceViews() {
  const r = useRival(0)
  return <>{r ? `${r.views >= 1e6 ? mega(r.views) : fr(r.views)} vues` : '1,2 M vues'}</>
}

/** Fin de Copie, début de Clone : TON reel plein écran, ses vues doublées, ta signature. */
export function CopyEndFrame() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0b0c] text-white">
      <div className={WIN}><MineVid /><MineBadge /></div>
      <div className={`${STRIP} justify-center`}><MeTag /></div>
    </div>
  )
}

/** La carte de l'original et celle de ta version, côte à côte. */
const SRC_CARD = { left: 12, top: 120, width: 126, height: 224, borderRadius: 16 }
const MINE_CARD = { left: 148, top: 120, width: 126, height: 224, borderRadius: 16 }

/** Copie : le reel qui a percé, ta version glisse à côté, puis prend tout l'écran et double les vues. */
export const D_COPY = [2600, 2800, 3000]
export function CopyScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_COPY, play, onDone)
  const profile = useProfile()
  const boom = useAfter(s === 2 && play, 1650)
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0b0c] text-white">
      <Fade on={s === 1} className="absolute inset-x-0 top-[66px] text-center text-[20px] font-semibold tracking-tight text-empire">Empire refait</Fade>

      <motion.div initial={false} animate={s === 0 ? FULL : s === 1 ? SRC_CARD : { ...SRC_CARD, left: -150, opacity: 0 }} transition={MORPH} className="absolute overflow-hidden">
        <RivalMedia i={0} src={`${A}/copie-source.mp4`} poster="/demo/leadmagnet-source-20261104.jpg" />
        <Fade on={s === 0} className="absolute inset-x-0 top-[440px] flex justify-center">
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 16, delay: 0.5 }} className={BADGE}><SourceViews /></motion.span>
        </Fade>
      </motion.div>

      <motion.div initial={false} animate={s === 0 ? { ...MINE_CARD, left: 300 } : s === 1 ? MINE_CARD : FULL} transition={s === 1 ? { ...MORPH, delay: 0.25 } : MORPH} className="absolute z-10 overflow-hidden">
        <MineVid />
        <Fade on={s === 1} className="absolute inset-0 rounded-[16px] ring-2 ring-inset ring-empire" />
        <Fade on={s === 2} className="absolute inset-0">{s === 2 && <MineBadge boom={boom} run />}</Fade>
      </motion.div>

      <Fade on={s === 1} className="absolute top-[352px] flex w-full">
        <p className="ml-3 w-[126px] text-center text-[11.5px] font-semibold text-white/60">Original</p>
        <p className="ml-[10px] w-[126px] truncate text-center text-[11.5px] font-semibold text-empire">{profile ? `@${profile.handle}` : 'Ta version'}</p>
      </Fade>

      <Fade on={s === 0} className={`${STRIP} justify-center text-[12px] font-semibold text-white/60`}>Le reel qui a percé</Fade>
      <Fade on={s === 2} className={`${STRIP} justify-center`}><MeTag /></Fade>
      <Flash on={boom} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Clone                                                               */
/* ------------------------------------------------------------------ */

function Voice() {
  return (
    <span className="flex items-center gap-2 rounded-full bg-black/70 px-2.5 py-1.5 text-[10px] font-semibold text-white backdrop-blur">
      <span className="flex h-4 items-center gap-[2px]">{[6, 12, 8, 14, 9, 13, 7, 11].map((h, i) => <motion.i key={i} animate={{ height: [h, h * 0.35, h] }} transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.08 }} style={{ height: h }} className="block w-[2px] rounded-full bg-empire" />)}</span>
      Ta voix
    </span>
  )
}
function HandleChip() {
  const profile = useProfile()
  return (
    <span className="flex max-w-[118px] items-center gap-1 rounded-full bg-black/70 py-1 pl-1 pr-2 text-[10px] font-semibold text-white backdrop-blur">
      <Avatar name={profile?.handle ?? 'createur'} src={profile?.photo} fallback={KEVIN} size={16} /><span className="truncate">{profile ? `@${profile.handle}` : 'Toi'}</span>
    </span>
  )
}
const CLONE_END_TEXT = 'Tu n’as pas allumé la caméra.'

/** Fin de Clone, début de Veille : le reel cloné avec toi dedans, signé. */
export function CloneEndFrame() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0b0c] text-white">
      <div className={WIN}>
        <CloneVid />
        <div className="absolute inset-x-0 top-3 flex justify-center"><Pill><Check size={12} /> Le même reel, avec toi</Pill></div>
        <div className="absolute bottom-3 left-3"><Voice /></div>
        <div className="absolute bottom-3 right-3"><HandleChip /></div>
      </div>
      <p className={`${STRIP} justify-center text-center text-[11.5px] text-white/65`}>{CLONE_END_TEXT}</p>
    </div>
  )
}

/** Clone : ton reel file vers le haut, un autre reel arrive, Empire le balaie et te met dedans. */
export const D_CLONE = [2600, 2400, 3200]
export function CloneScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_CLONE, play, onDone)
  const profile = useProfile()
  const swiped = useChainGo(play, 650) || s > 0
  const press = useAfter(play && s === 0, 1900)
  const done = useAfter(play && s === 2, 250)
  const detectOff = useAfter(play && s === 2, 2000)
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0b0c] text-white">
      <div className={WIN}>
        <motion.div initial={false} animate={{ y: swiped ? -508 : 0 }} transition={SWIPE} className="absolute inset-0"><MineVid /><MineBadge /></motion.div>
        <motion.div initial={false} animate={{ y: swiped ? 0 : 508 }} transition={SWIPE} className="absolute inset-0">
          <RivalMedia i={1} src={`${A}/clone-api-avant.mp4`} poster={`${A}/clone-api-avant.jpg`} />
          <motion.div initial={false} animate={{ clipPath: s >= 1 ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)' }} transition={{ duration: 1.6, ease: 'easeInOut' }} className="absolute inset-0">
            <CloneVid />
          </motion.div>
          {s === 1 && <motion.span initial={{ left: '0%' }} animate={{ left: '100%' }} transition={{ duration: 1.6, ease: 'easeInOut' }} className="absolute inset-y-0 w-[3px] bg-empire shadow-[0_0_18px_4px_rgba(218,252,104,0.65)]" />}
          {swiped && s === 0 && <Detect box={[30, 104, 104, 134]} label="Visage détecté" delay={0.5} tone="white" />}
          <Fade on={s === 2 && !detectOff} className="absolute inset-0">{s === 2 && <Detect box={[24, 96, 104, 142]} label="Ton visage" delay={0.2} />}</Fade>

          <Fade on={s >= 1} className="absolute bottom-3 left-3"><Voice /></Fade>
          <Fade on={s >= 2} className="absolute bottom-3 right-3"><HandleChip /></Fade>
          {profile?.photo && (
            <Fade on={s === 1} className="absolute right-3 top-12 flex flex-col items-center gap-1 rounded-xl bg-black/70 p-1.5 text-[9px] font-semibold backdrop-blur">
              <Avatar name={profile.handle} src={profile.photo} fallback={KEVIN} size={38} />Ta photo
            </Fade>
          )}
          <div className="absolute inset-x-0 top-3 flex justify-center">
            <Fade on={s === 0} className="absolute"><Pill dark>Le reel d’origine</Pill></Fade>
            <Fade on={s === 1} className="absolute"><Pill dark>Empire te met dans le reel…</Pill></Fade>
            <Fade on={s === 2} className="absolute"><Boom on={done} className="rounded-full"><Pill><Check size={12} /> Le même reel, avec toi</Pill></Boom></Fade>
          </div>
        </motion.div>
      </div>

      <Fade on={!swiped} className={`${STRIP} justify-center`}><MeTag /></Fade>
      <Fade on={swiped && s === 0} className={STRIP}>
        <span className="min-w-0 flex-1 truncate rounded-full bg-white/10 px-3 py-2 text-[11px] text-white/70">instagram.com/reel/DgZ8oEJ…</span>
        <motion.span animate={press ? { scale: [1, 0.86, 1.08, 1] } : { scale: 1 }} transition={{ duration: 0.5 }} className="shrink-0 rounded-full bg-empire px-3.5 py-2 text-[11.5px] font-semibold text-black">Cloner</motion.span>
      </Fade>
      <Fade on={s === 1} className={`${STRIP} justify-center text-center text-[11.5px] text-white/65`}>Ton visage et ta voix remplacent les siens.</Fade>
      <Fade on={s === 2} className={`${STRIP} justify-center text-center text-[11.5px] text-white/65`}>{CLONE_END_TEXT}</Fade>
      <Flash on={done} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Veille                                                              */
/* ------------------------------------------------------------------ */

type Row = { handle: string; photo: string | null; thumb: string; views: number; caption: string }
const EXAMPLES: Row[] = [
  { handle: 'ninon.ia_officiel', photo: `${A}/veille/ninon.jpg`, thumb: `${A}/veille/ninon.jpg`, views: 1503738, caption: 'Manifester ne devrait jamais vouloir dire être fiché.' },
  { handle: 'billionsofficiel', photo: `${A}/veille/billions.jpg`, thumb: `${A}/t-lego.jpg`, views: 2391402, caption: 'Pourquoi LEGO a failli couler ?' },
  { handle: 'siliconcarne', photo: `${A}/veille/silicon.jpg`, thumb: `${A}/veille/silicon.jpg`, views: 412870, caption: 'L’IA qui remplace ton agence.' },
]
const IDEA_FALLBACK = 'Pourquoi LEGO a failli couler ?'

/** Ses concurrents (ou l'exemple), celui qui a le plus percé, et l'idée qu'on en tire. */
function useWatch() {
  const { list } = useCompetitors()
  const rows: Row[] = list.length >= 2
    ? list.slice(0, 3).map((c) => ({ handle: c.handle, photo: c.photo, thumb: c.best.thumb || c.photo || `${A}/veille/gray.jpg`, views: c.best.views, caption: c.best.caption || '' }))
    : EXAMPLES
  let top = 0
  rows.forEach((r, i) => { if (r.views > rows[top].views) top = i })
  const idea = shortCaption(rows[top].caption, 60) || IDEA_FALLBACK
  return { rows, top, idea }
}

const ROW_TOP = (i: number) => 96 + i * 110
type Phase = 'hidden' | 'row' | 'idea' | 'head'
const BOX: Record<Phase, (i: number) => { top: number; height: number }> = {
  hidden: (i) => ({ top: ROW_TOP(i), height: 100 }),
  row: (i) => ({ top: ROW_TOP(i), height: 100 }),
  idea: () => ({ top: 172, height: 244 }),
  head: () => ({ top: 44, height: 44 }),
}
const THUMB: Record<Phase, { left: number; top: number; width: number; height: number; borderRadius: number }> = {
  hidden: { left: 10, top: 10, width: 56, height: 80, borderRadius: 8 },
  row: { left: 10, top: 10, width: 56, height: 80, borderRadius: 8 },
  idea: { left: 14, top: 150, width: 56, height: 80, borderRadius: 8 },
  head: { left: 8, top: 6, width: 18, height: 32, borderRadius: 4 },
}

/** Une ligne de concurrent qui, sans jamais disparaître, devient la carte « idée du jour », puis l'en-tête des formats. */
function IdeaCard({ row, i, phase, hot = false, dim = false, out = false, idea, run = false, delay = 0 }: { row: Row; i: number; phase: Phase; hot?: boolean; dim?: boolean; out?: boolean; idea: string; run?: boolean; delay?: number }) {
  const glow = hot && phase !== 'head' && phase !== 'hidden'
  return (
    <motion.div
      initial={false}
      animate={{
        ...BOX[phase](i),
        x: phase === 'hidden' ? 300 : out ? -40 : 0,
        opacity: phase === 'hidden' || out ? 0 : dim ? 0.3 : 1,
        scale: hot && phase === 'row' ? 1.05 : 1,
        boxShadow: glow ? '0 0 0 2px #dafc68, 0 0 34px rgba(218,252,104,0.55)' : '0 0 0 0px #dafc68, 0 0 0 rgba(218,252,104,0)',
      }}
      transition={{ ...MORPH, delay }}
      className={`${card} absolute left-4 w-[254px] overflow-hidden bg-white text-neutral-900`}
    >
      <motion.div initial={false} animate={THUMB[phase]} transition={MORPH} className="absolute overflow-hidden bg-neutral-200">
        <Img src={row.thumb} fallback={`${A}/veille/gray.jpg`} className="h-full w-full object-cover" />
      </motion.div>

      <Fade on={phase === 'row' || phase === 'hidden'} className="absolute left-[78px] right-3 top-[12px]">
        <span className="flex items-center gap-1.5">
          <Avatar name={row.handle} src={row.photo} size={18} />
          <span className="truncate text-[11.5px] font-semibold">@{row.handle}</span>
        </span>
        <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-neutral-600">{shortCaption(row.caption, 60) || IDEA_FALLBACK}</p>
        <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-bold ${hot && run ? 'bg-empire text-black' : 'bg-neutral-900 text-white'}`}>
          {run ? <Run from={Math.round(row.views * 0.4)} to={row.views} ms={1000} /> : fr(row.views)} vues
        </span>
      </Fade>

      <Fade on={phase === 'idea'} className="absolute inset-x-[14px] top-[14px]">
        <Pill>Idée du jour</Pill>
        <p className="mt-3 text-[19px] font-semibold leading-tight tracking-tight">{idea}</p>
      </Fade>
      <Fade on={phase === 'idea'} className="absolute left-[82px] right-3 top-[160px]">
        <p className="truncate text-[11px] font-semibold">Vu chez @{row.handle}</p>
        <p className="mt-1 text-[11px] text-neutral-500">{fr(row.views)} vues</p>
      </Fade>

      <Fade on={phase === 'head'} className="absolute left-[36px] right-3 top-0 flex h-[44px] items-center gap-1.5">
        <p className="truncate text-[13px] font-semibold">{idea}</p>
      </Fade>
    </motion.div>
  )
}

/** Fin de Veille, début de Formats : la carte « idée du jour » sur fond clair. */
export function WatchEndFrame() {
  const { rows, top, idea } = useWatch()
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: CREAM }}>
      <IdeaCard row={rows[top]} i={top} phase="idea" hot idea={idea} />
    </div>
  )
}

/** Veille : ton reel s'éloigne, tes concurrents arrivent, le plus vu s'allume et devient l'idée du jour. */
export const D_WATCH = [2600, 2600, 3200]
export function WatchScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_WATCH, play, onDone)
  const { rows, top, idea } = useWatch()
  const go = useChainGo(play, 600) || s > 0
  const lit = useAfter(play && s === 1, 900)
  return (
    <motion.div initial={false} animate={{ backgroundColor: go ? CREAM : DARK }} transition={{ duration: 0.6 }} className="absolute inset-0 overflow-hidden">
      {/* Le reel cloné rapetisse et s'en va : la veille prend la suite. */}
      <motion.div initial={false} animate={go ? { left: 125, top: 20, width: 36, height: 64, borderRadius: 8, opacity: 0 } : FULL} transition={MORPH} className="absolute overflow-hidden">
        <CloneVid />
        <Fade on={!go} className="absolute inset-x-0 top-3 flex justify-center"><Pill><Check size={12} /> Le même reel, avec toi</Pill></Fade>
        <Fade on={!go} className="absolute bottom-3 left-3"><Voice /></Fade>
        <Fade on={!go} className="absolute bottom-3 right-3"><HandleChip /></Fade>
      </motion.div>
      <Fade on={!go} className={`${STRIP} justify-center text-center text-[11.5px] text-white/65`}>{CLONE_END_TEXT}</Fade>

      <Fade on={go && s < 2} className="absolute inset-x-0 top-[50px] flex justify-center">
        <span className="rounded-full bg-neutral-900 px-3 py-1.5 text-[11px] font-semibold text-white">Tes concurrents, ce matin</span>
      </Fade>

      {rows.map((r, i) => (
        <IdeaCard
          key={r.handle}
          row={r}
          i={i}
          idea={idea}
          phase={!go ? 'hidden' : i === top && s === 2 ? 'idea' : 'row'}
          hot={i === top && s >= 1}
          dim={i !== top && s === 1}
          out={i !== top && s === 2}
          run={i === top && s === 1}
          delay={s === 0 ? 0.1 + i * 0.12 : 0}
        />
      ))}
      <Flash on={lit} />
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Formats                                                             */
/* ------------------------------------------------------------------ */

const FANS = [
  { name: 'Classement', img: `${A}/fmt-tier.jpg`, views: 184300, x: -78, y: 12, rot: -9 },
  { name: 'Face caméra', sub: 'Personne ne te dit ça.', img: `${A}/fmt-face.jpg`, views: 92750, x: 0, y: -6, rot: 0 },
  { name: 'Réaction', hook: 'LEGO a failli faire faillite.', img: `${A}/fmt-reac.jpg`, views: 241600, x: 78, y: 12, rot: 9 },
]
const FAN_W = 100
const FAN_H = 178
const FAN_LEFT = 93
const FAN_TOP = 200
const LONG_BOX = { left: 12, top: 150, width: 262, height: 147 }
type FanState = 'hidden' | 'fan' | 'tuck' | 'long'

/** Un des trois formats : il jaillit de l'idée, s'étale en éventail, puis (le central) devient la vidéo longue. */
function FanBox({ k, state, boom = false, views = false, run = false }: { k: number; state: FanState; boom?: boolean; views?: boolean; run?: boolean }) {
  const f = FANS[k]
  const { real } = useMine()
  const pos =
    state === 'hidden' ? { left: FAN_LEFT, top: 50, width: FAN_W, rotate: 0, scale: 0.3, opacity: 0 }
    : state === 'fan' ? { left: FAN_LEFT + f.x, top: FAN_TOP + f.y, width: FAN_W, rotate: f.rot, scale: 1, opacity: 1 }
    : state === 'tuck' ? { left: FAN_LEFT, top: FAN_TOP, width: FAN_W, rotate: 0, scale: 0.8, opacity: 0 }
    : { left: LONG_BOX.left, top: LONG_BOX.top, width: LONG_BOX.width, rotate: 0, scale: 1, opacity: 1 }
  const long = state === 'long'
  return (
    <motion.div initial={false} animate={pos} transition={{ ...MORPH, delay: state === 'fan' && !views ? k * 0.08 : 0 }} style={{ zIndex: k === 1 ? 2 : 1 }} className="absolute">
      <Boom on={boom} className="rounded-xl">
        <motion.div initial={false} animate={{ height: long ? LONG_BOX.height : FAN_H, borderRadius: long ? 16 : 12 }} transition={MORPH} className="relative overflow-hidden bg-neutral-800 shadow-[0_12px_30px_rgba(0,0,0,0.25)] ring-2 ring-white">
          <MeMedia i={k} poster={f.img} />
          {f.hook && <Fade on={!long} className="absolute inset-x-1.5 top-[24%] rounded-md bg-white px-1.5 py-1 text-center text-[9.5px] font-bold leading-tight text-neutral-900 shadow-[0_2px_8px_rgba(0,0,0,0.35)]">{f.hook}</Fade>}
          {'sub' in f && f.sub && <Fade on={!long} className="absolute inset-x-1 bottom-[16%] text-center text-[10px] font-extrabold leading-tight text-[#ffe14d] [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">{f.sub}</Fade>}
          {k === 1 && (
            <Fade on={long} className="absolute inset-0">
              {long && <MeMedia i={0} src={`${A}/vsl-long.mp4`} poster={`${A}/vsl-long.jpg`} />}
              <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[10.5px] font-semibold text-white">33:12</span>
            </Fade>
          )}
        </motion.div>
      </Boom>
      <Fade on={!long && state !== 'hidden'} className="absolute inset-x-0 top-full mt-2 flex flex-col items-center gap-1">
        <span className="text-[11px] font-semibold text-neutral-900">{f.name}</span>
        <Fade on={views} className="rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-bold text-white">
          {real ? 'Prêt à filmer' : <>{run ? <Run from={0} to={f.views} ms={1100} delay={k * 150} /> : fr(f.views)} vues</>}
        </Fade>
      </Fade>
    </motion.div>
  )
}

/** Fin de Formats, début de Long : l'idée en en-tête, ses trois formats en éventail, avec leurs vues. */
export function FormatsEndFrame() {
  const { rows, top, idea } = useWatch()
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: CREAM }}>
      <IdeaCard row={rows[top]} i={top} phase="head" hot idea={idea} />
      {FANS.map((f, k) => <FanBox key={f.name} k={k} state="fan" views />)}
    </div>
  )
}

/** Formats : l'idée remonte en en-tête et trois reels en jaillissent, chacun avec ses vues. */
export const D_FORMATS = [2800, 3200, 1600]
export function FormatsScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_FORMATS, play, onDone)
  const { rows, top, idea } = useWatch()
  const go = useChainGo(play, 600) || s > 0
  const fly = useChainGo(play, 1300) || s > 0
  const landed = useAfter(play && s === 0, 2000)
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: CREAM }}>
      <IdeaCard row={rows[top]} i={top} phase={go ? 'head' : 'idea'} hot idea={idea} />
      {FANS.map((f, k) => <FanBox key={f.name} k={k} state={fly ? 'fan' : 'hidden'} boom={landed && k === 1} views={s >= 1} run={s === 1} />)}
      <Flash on={landed} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Long                                                                */
/* ------------------------------------------------------------------ */

const CUTS = [12, 30, 48, 66, 84]

/** Long : le format central devient une vidéo de 33 minutes, Empire la découpe, et cinq clips éclatent. */
export const D_LONG = [2800, 2600, 2400, 1200]
export function LongScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_LONG, play, onDone)
  const { rows, top, idea } = useWatch()
  const go = useChainGo(play, 600) || s > 0
  const burst = s === 2
  // L'éclat s'est posé exactement comme BurstFrame : on le lui passe tel quel.
  if (s >= 3) return <BurstFrame />
  return (
    <motion.div initial={false} animate={{ backgroundColor: go ? DARK : CREAM }} transition={{ duration: 0.6 }} className="absolute inset-0 overflow-hidden">
      <motion.div initial={false} animate={{ opacity: go ? 0 : 1, y: go ? -24 : 0 }} transition={{ duration: 0.45 }} className="absolute inset-0">
        <IdeaCard row={rows[top]} i={top} phase="head" hot idea={idea} />
      </motion.div>

      <Fade on={go && !burst} className="absolute inset-x-0 top-[96px] text-center">
        <p className="text-[18px] font-semibold tracking-tight text-white">Ta vidéo longue</p>
        <p className="mt-0.5 text-[11.5px] text-white/55">{s === 0 ? 'Empire la regarde en entier' : 'Empire coupe les meilleurs moments'}</p>
      </Fade>

      <motion.div initial={false} animate={{ scale: burst ? 0.4 : 1, opacity: burst ? 0 : 1 }} transition={{ duration: 0.45 }} style={{ transformOrigin: '143px 223px' }} className="absolute inset-0">
        {FANS.map((f, k) => <FanBox key={f.name} k={k} state={!go ? 'fan' : k === 1 ? 'long' : 'tuck'} views />)}
      </motion.div>

      <Fade on={s === 1} className="absolute left-3 right-3 top-[318px]">
        <div className="relative h-2 rounded-full bg-white/15">
          {s === 1 && <motion.div initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 2, ease: 'linear' }} className="absolute inset-y-0 left-0 rounded-full bg-white/40" />}
          {s === 1 && CUTS.map((c, i) => (
            <motion.span key={c} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 14, delay: 0.25 + i * 0.32 }} style={{ left: `${c}%` }} className="absolute -top-1.5 h-5 w-[5px] -translate-x-1/2 rounded-full bg-empire shadow-[0_0_10px_rgba(218,252,104,0.9)]" />
          ))}
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] font-semibold text-empire">
          <Scissors size={14} /> {s === 1 ? <Run from={0} to={5} ms={1700} delay={250} /> : 5} clips
        </p>
      </Fade>

      {burst && (
        <>
          <motion.div initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 1, 0], scale: [0.4, 1.4, 1.8] }} transition={{ duration: 1.4, ease: 'easeOut' }} style={{ left: BURST_ORIGIN.left - 160, top: BURST_ORIGIN.top - 160 }} className="pointer-events-none absolute h-[320px] w-[320px] rounded-full bg-[radial-gradient(circle,rgba(218,252,104,0.5),transparent_65%)]" />
          <div className="absolute" style={BURST_ORIGIN}>
            {BURST5.map((b, i) => (
              <motion.div key={b.img} initial={{ x: 0, y: 0, rotate: 0, scale: 0.3, opacity: 0 }} animate={{ x: b.x, y: b.y, rotate: b.rot, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 15, delay: 0.15 + i * 0.06 }} style={{ marginLeft: -BURST_W / 2, marginTop: -75, width: BURST_W }} className="absolute">
                <ClipCard b={b} i={i} />
              </motion.div>
            ))}
          </div>
          <Flash on />
        </>
      )}
    </motion.div>
  )
}
