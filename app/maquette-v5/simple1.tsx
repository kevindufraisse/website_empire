'use client'

/**
 * MAQUETTE V5 : les cinq premières scènes du fil rouge (Copie, Clone, Veille, Formats, Long).
 * Chaque scène démarre exactement sur l'image de fin de la précédente (`XxxEndFrame`), puis la transforme.
 * Long finit sur `BurstFrame` (chain.tsx), où MCP reprend.
 */

import { useContext, useEffect, useRef, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useDiscovery } from './discovery'
import { Gesture } from './gesture'
import { Check, Scissors, Mic, AudioLines, Video } from 'lucide-react'
import { Avatar, Cursor, Detect, Img, KEVIN, Pill, SpeedCtx, card, useAfter, useChainGo, useSeq, useSteps, type SceneProps } from './phone'
import { shortCaption, useCompetitors, useProfile } from './profile'
import { BURST5, BURST_ORIGIN, BURST_W, Boom, BurstFrame, ClipCard, Flash } from './chain'
import { MeMedia } from './mine'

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
  return <motion.div initial={false} animate={{ opacity: on ? 1 : 0, y: on ? 0 : 4 }} transition={{ duration: on ? 0.32 : 0.18, ease: [0.22, 1, 0.36, 1] }} className={`pointer-events-none ${className}`}>{children}</motion.div>
}

/** Un compteur qui s'emballe jusqu'à sa valeur. */
function Run({ to, from = 0, ms = 1200, delay = 0, fmt = fr }: { to: number; from?: number; ms?: number; delay?: number; fmt?: (n: number) => string }) {
  const speed = useContext(SpeedCtx)
  const still = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (still) { el.textContent = fmt(to); return }
    let raf = 0
    el.textContent = fmt(from)
    const t = setTimeout(() => {
      const t0 = performance.now()
      const tick = (now: number) => {
        const q = Math.min(1, (now - t0) / (ms / speed))
        const next = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - q, 3))))
        if (el.textContent !== next) el.textContent = next
        if (q < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay / speed)
    return () => { clearTimeout(t); cancelAnimationFrame(raf) }
  }, [to, from, ms, delay, speed, fmt, still])
  return <span ref={ref}>{fmt(from)}</span>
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
// Copie et Clone : l'original et sa version refaite vont par paire. Une autre vidéo de lui à côté du reel d'origine
// ne montre plus que c'est le même reel refait (Loom de Kevin, 16 décembre 2026) : la paire d'exemple reste.
function MineVid() {
  return <Vid src={`${A}/copie-moi.mp4`} poster="/demo/leadmagnet-result-20261104.jpg" />
}
/** Le reel cloné, avec toi dedans. */
function CloneVid() {
  return <Vid src={`${A}/clone-api.mp4`} poster={`${A}/clone-api.jpg`} />
}
function MineBadge({ boom = false, run = false }: { boom?: boolean; run?: boolean }) {
  // Sur ton compte, aucun chiffre promis : ta version est prête, c'est tout.
  return (
    <div className="absolute inset-x-0 top-[440px] flex justify-center">
      <Boom on={boom} className="rounded-full"><span className={BADGE}>{run ? <Run from={1200000} to={2400000} ms={1100} delay={500} fmt={mega} /> : mega(2400000)} vues</span></Boom>
    </div>
  )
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

/** Copie : le reel qui a percé, ta version glisse à côté, puis prend tout l'écran et double les vues. */
function EditTimeline({long=false}:{long?:boolean}) {
  const clips = long ? BURST5.map(b=>b.img) : [A+'/strip-source.jpg',A+'/strip-moi.jpg',A+'/strip-source.jpg',A+'/strip-moi.jpg']
  return <div className="absolute inset-x-3 top-[381px] text-white" style={long?{top:326}:undefined}>
    <p className="mb-3 flex items-center justify-between text-[13px] font-semibold"><span className="flex items-center gap-1 text-empire"><Scissors size={14}/>{long?'5 extraits sélectionnés':'Script récupéré'}</span><span>{long?'Montage auto':'Coupes auto'}</span></p>
    <div className="relative space-y-1.5 overflow-hidden rounded-lg bg-white/[.06] p-1.5">
      <div className="flex justify-between font-mono text-[9px] text-white/65">{['00:00','00:05','00:10','00:15','00:20'].map(t=><span key={t}>{t}</span>)}</div>
      <div className="flex h-[54px] gap-1">{clips.map((img,i)=><motion.img key={i} alt="" src={img} initial={{opacity:.25,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*.29}} className="min-w-0 flex-1 rounded border border-empire object-cover"/>)}</div>
      <div className="flex h-7 gap-1">{(long?['Les meilleurs','moments','en Reels']:['L’IA','pour écrire','ou réfléchir ?']).map((line,i)=><motion.span key={line} initial={{scaleX:0}} animate={{scaleX:1}} transition={{delay:.35+i*.56}} className="grid flex-auto origin-left place-items-center rounded bg-[#c4b5fd] text-[11px] font-bold text-black">{line}</motion.span>)}</div>
      <div className="flex h-8 items-center justify-between rounded bg-[#144943] px-1">{Array.from({length:64},(_,i)=><i key={i} className="w-0.5 rounded bg-teal-300" style={{height:4+Math.abs(Math.sin(i*3.47)*Math.cos(i*.72))*26}}/>)}</div>
      <motion.div initial={{x:0}} animate={{x:248}} transition={{duration:long?2.45:3.72,ease:'linear'}} className="absolute inset-y-0 left-1 w-0.5 bg-white shadow"><i className="absolute -left-1 h-3 w-2.5 rounded-b bg-white"/></motion.div>
    </div>
    <p className="mt-2 text-center text-xs text-empire">Sous-titres synchronisés</p>
  </div>
}

const editLabels = ['Image d’ouverture','4 vignettes','3 blocs avec Claude']
export const D_COPY = [2320,3030,3290,3550,2450]

function MatchedGraphic({step,side,still}:{step:number;side:number;still:boolean}) {
  const name = side ? 'moi' : 'source'
  const transfer = (i:number) => ({
    initial:still?false as const:{opacity:0,x:side?-136:0,scale:.8},
    animate:{opacity:1,x:0,scale:1},
    transition:{type:'spring' as const,stiffness:235,damping:23,delay:side?1.05+i*.29:.06+i*.12}
  })
  return <div className="relative h-[96px] rounded-t-xl bg-[#eeeef0]">
    {/* Kevin, 22 décembre 2026 : ta version ne part plus d'une image sans personne dessus. */}
    {step===0 ? <motion.img {...transfer(0)} src={side?A+'/kevin-reac.jpg':A+'/match-source.jpg'} alt="" className={'size-full rounded-t-xl object-cover '+(side?'object-[50%_30%]':'')}/> :
    step===1 ? <div className="grid size-full grid-cols-2 grid-rows-2 gap-1 p-1">
      {[0,1,2,3].map(i=><motion.div key={i} {...transfer(i)} className="rounded"
        style={{backgroundImage:'url('+A+'/intro-'+name+'.jpg)',backgroundSize:'200% 200%',backgroundPosition:(i%2?'100%':'0%')+' '+(i>1?'100%':'0%')}}/>)}
    </div> :
    <div className="flex h-full flex-col items-center justify-center">
      <motion.div {...transfer(0)} className="flex items-center gap-1 text-[11px] font-bold text-black"><img alt="" src="/tools/claude.png" className="size-5 rounded"/>Claude</motion.div>
      <span className="h-2 w-px bg-neutral-400"/><span className="h-2 w-2/3 border-x border-t border-neutral-400"/>
      <div className="grid w-full grid-cols-3 gap-0.5 px-0.5">{(side?['Accroche','Liste','Appel']:['Hook','List','CTA']).map((item,i)=>
        <motion.span key={item} {...transfer(i+1)} className="flex h-10 flex-col items-center justify-center gap-1 rounded bg-white text-[8px] font-bold text-black shadow-sm">
          <b className="rounded bg-[#dafc68] px-1 text-[10px]">{i+1}</b>{item}
        </motion.span>)}</div>
    </div>}
  </div>
}

export function CopyScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_COPY, play, onDone)
  const profile = useProfile()
  const still = !!useReducedMotion()
  const step = Math.min(2,s)
  const progress = useSeq(play,[1350,4560,7650])
  if (s>=3) return <div className="absolute inset-0 overflow-hidden bg-[#101114] text-white">
    <motion.div initial={still?false:{x:68,y:-74,scale:.44,opacity:0}}
      animate={s===4?{x:0,y:-30,opacity:1,scale:.78}:{x:0,y:0,opacity:1,scale:1}}
      transition={MORPH} className={WIN+' rounded-2xl'}>
      <video src={play&&!still?A+'/final-cut.mp4':undefined} autoPlay muted playsInline poster={A+'/final-cut.jpg'} className="size-full object-cover"/>
      {s===4&&<motion.img alt="" src={A+'/reel-cover.jpg'} initial={still?false:{opacity:0}} animate={{opacity:1}} transition={{duration:.26}} className="absolute inset-0 size-full object-cover"/>}
      {s===3&&<motion.div initial={{scaleX:0}} animate={{scaleX:1}} transition={{duration:3.55,ease:'linear'}} className="absolute inset-x-0 bottom-0 h-1 origin-left bg-empire"/>}
    </motion.div>
    <div className={STRIP+' justify-center'}><MeTag/></div>
    {s===4&&<motion.div initial={still?false:{opacity:0,y:15}} animate={{opacity:1,y:0}} transition={{...MORPH,delay:.18}}
      className="absolute inset-x-0 bottom-0 flex h-[155px] flex-col items-center gap-2 bg-[#101114] pt-3">
      <span className="grid size-9 place-items-center rounded-full bg-empire text-black"><Check size={23} strokeWidth={3}/></span>
      <b className="text-[20px] tracking-tight">Ton Reel est prêt</b>
      <span className="flex items-center gap-1.5 text-sm text-neutral-300"><Scissors size={15}/>3 séquences reprises</span>
    </motion.div>}
  </div>
  return <div className="absolute inset-0 overflow-hidden bg-[#101114] text-white">
    <p className="mt-12 text-center text-[19px] font-bold tracking-tight text-empire">{editLabels[step]}</p>
    <div className="mx-3 mt-4 flex gap-[10px]">
      {['source','moi'].map((name,i)=><div key={name} className="w-[126px]">
        <p className={'mb-2 truncate text-center text-xs font-bold '+(i?'text-empire':'text-white/80')}>{i?(profile?'@'+profile.handle:'Ta version'):'Original'}</p>
        <div className={'relative rounded-xl ring-1 '+(i?'ring-empire':'ring-white/20')}>
          <div className="relative z-10 rounded-t-xl"><MatchedGraphic key={step} side={i} step={step} still={still}/></div>
          <video src={A+'/match-'+name+'.mp4'} muted playsInline autoPlay className="block h-[131px] w-full rounded-b-xl object-cover"/>
          {i===0&&play&&<Gesture key={step} x="66%" y={step===2?65:46} at={.94} agent="ines" from={[85,-48]}/>}
        </div>
      </div>)}
    </div>
    <div className="mx-3 mt-5">
      <div className="flex items-center justify-between text-xs font-semibold"><span className="flex items-center gap-1"><Scissors size={14}/>Montage</span><span className="text-empire">{progress} / 3</span></div>
      <div className="relative mt-2 grid h-[42px] grid-cols-3 gap-1 overflow-hidden rounded">
        {['match-source','intro-source'].map((name,i)=><img key={i} src={A+'/'+name+'.jpg'} alt="" className={'size-full min-w-0 object-cover '+(i>step?'opacity-30':'')}/>)}
        <div className={'flex items-center justify-center gap-1 rounded bg-white '+(step<2?'opacity-30':'')}><img className="size-5" src="/tools/claude.png" alt=""/><b className="text-[11px] text-black">Claude</b></div>
        {play&&!still&&<motion.div initial={{x:0}} animate={{x:261}} transition={{duration:8.6,ease:'linear'}} className="absolute inset-y-0 w-0.5 bg-white shadow"/>}
      </div>
      {editLabels.map((label,i)=><div key={label} className={'flex h-9 items-center gap-2 border-b border-white/10 text-xs font-semibold '+(i>step?'text-white/40':'text-white')}>
        <span className="font-mono text-white/60">0{i+1}</span>{label}
        {progress>i&&<motion.span initial={still?false:{scale:.6}} animate={{scale:1}} className="ml-auto flex items-center gap-1 text-empire"><Check size={14}/>Repris</motion.span>}
      </div>)}
    </div>

  </div>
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
export const D_CLONE = [1440, 1350, 2450]
export function CloneScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_CLONE, play, onDone)
  const profile = useProfile()
  const swiped = useChainGo(play, 650) || s > 0
  const press = useAfter(play && s === 0, 1170)
  const done = useAfter(play && s === 2, 250)
  const detectOff = useAfter(play && s === 2, 2000)
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0b0c] text-white">
      <div className={WIN}>
        <motion.div initial={false} animate={{ y: swiped ? -508 : 0 }} transition={SWIPE} className="absolute inset-0">{!swiped && <><MineVid /><MineBadge /></>}</motion.div>
        <motion.div initial={false} animate={{ y: swiped ? 0 : 508 }} transition={SWIPE} className="absolute inset-0">
          <Vid src={`${A}/clone-api-avant.mp4`} poster={`${A}/clone-api-avant.jpg`} />
          {/* Kevin, 22 décembre 2026 : la bascule était une coupe. Un balayage descend sur le reel et te pose dedans, ligne par ligne. */}
          <motion.div initial={false} animate={{clipPath:s?'inset(0% 0% 0% 0%)':'inset(0% 0% 100% 0%)'}} transition={{duration:s===1?1.05:0,ease:[.45,0,.25,1]}} className="absolute inset-0"><CloneVid/></motion.div>
          {s===1&&<>
            <motion.div initial={{top:'-2%'}} animate={{top:'101%'}} transition={{duration:1.05,ease:[.45,0,.25,1]}} className="pointer-events-none absolute inset-x-0 z-10 h-0">
              <span className="absolute inset-x-0 -top-10 h-10 bg-gradient-to-b from-transparent to-empire/35"/>
              <span className="absolute inset-x-0 -top-[1px] h-[2px] bg-empire shadow-[0_0_14px_3px_#dafc68]"/>
              {[12,30,47,63,81].map((x,k)=><motion.i key={x} initial={{y:0,opacity:0}} animate={{y:[-2,-14-k*3],opacity:[0,1,0]}} transition={{duration:.5,repeat:2,delay:k*.07}} style={{left:x+'%'}} className="absolute -top-1 block h-[3px] w-[3px] rounded-full bg-empire"/>)}
            </motion.div>
            <motion.div initial={{opacity:0}} animate={{opacity:[0,.35,0]}} transition={{duration:1.1}} className="pointer-events-none absolute inset-0 z-[9] bg-[linear-gradient(transparent_95%,#dafc6822_95%),linear-gradient(90deg,transparent_95%,#dafc6822_95%)] bg-[length:14px_14px]"/>
          </>}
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
      {play && s === 0 && <Gesture from={[138,294]} carry={profile?.photo||KEVIN} x={82} y={198} at={1.37} label="Ton visage"/>}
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
        <Pill>Ajouté au tableau Idées</Pill>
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
export const D_WATCH = [1100, 1480, 2350]
export function WatchScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_WATCH, play, onDone)
  const { reels, topic } = useDiscovery()
  const original = useWatch()
  const rows = topic === 'Exemples de reels' ? original.rows : reels.slice(0,3).reverse().map(r => ({
    handle: r.author!.replace(/^@/, ''), photo: r.authorPhoto || null, thumb: r.thumb, caption: r.caption || '', views:r.views,
  }))
  const top = rows.reduce((best,row,i)=>row.views>rows[best].views?i:best,0)
  const idea = shortCaption(rows[top].caption,60) || 'Reprendre ce format'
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
        <span className="rounded-full bg-neutral-900 px-3 py-1.5 text-[11px] font-semibold text-white">Veille hebdo · exemple</span>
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
      {go && s < 2 && <div className="absolute inset-x-0 top-[460px] text-center text-sm font-bold">{s ? 'Le plus vu → Tableau Idées' : 'Trier par vues ↓'}</div>}
      {play && s === 0 && <Gesture agent="theo" x={157} y={473} at={.96} left/>}
      {play && s === 1 && <Gesture agent="theo" from={[59,415-ROW_TOP(top)]} x={98} y={ROW_TOP(top)+58} at={1.33} label="Ajouter"/>}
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
          <img src={f.img} alt="" className="absolute inset-0 h-full w-full object-cover" />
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
          {run ? <Run from={0} to={f.views} ms={1100} delay={k * 150} /> : fr(f.views)} vues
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
function Interview({play}:{play:boolean}) {
  const answering = useAfter(play, 1650)
  const still = useReducedMotion()
  const profile = useProfile()
  return <div className="absolute inset-0 bg-[#101114] px-3 pt-12 text-white">
    <div className="mb-4 flex items-center justify-between px-1 text-[14px] font-bold">
      Interview IA <span className="flex items-center gap-1 text-xs font-medium text-red-300"><i className="size-2 rounded-full bg-red-400"/>Enregistrement</span>
    </div>
    <div className="relative h-[260px] overflow-hidden rounded-2xl bg-black">
      <MeMedia src={play&&!still?A+'/vsl-long.mp4':undefined} poster={A+'/vsl-long.jpg'}/>
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/90 to-transparent px-3 pb-3 pt-9 text-sm font-bold">
        <Mic size={15} className={answering?'text-empire':''}/>{profile?.firstName||'Toi'}
        {answering&&<span className="ml-auto flex h-5 items-center gap-0.5">{[9,15,7,18,14,9,16,5,12,17,11,7].map((h,i)=><motion.i key={i} style={{height:h}} className="block w-0.5 bg-empire" animate={still?{}:{scaleY:[.22,1,.22]}} transition={{repeat:Infinity,duration:.5+i%4*.11,delay:i*.04}}/>)}</span>}
      </div>
    </div>
    <motion.div initial={{y:10,opacity:0}} animate={{y:0,opacity:1}} className="mt-3 rounded-2xl bg-white/10 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-empire"><AudioLines size={17}/> Empire IA</p>
      <p className="mt-2 text-[18px] font-semibold leading-tight">Comment as-tu trouvé ton premier client ?</p>
    </motion.div>
    <div className="mt-4 flex items-center justify-center gap-2 text-[13px] font-semibold"><Video size={16}/>{answering?'Ta réponse est enregistrée':'L’IA te pose une question'}</div>
  </div>
}

export const D_LONG = [4250, 3050, 2200, 1600]
export function LongScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_LONG, play, onDone)
  const burst = s === 2
  if (s === 0) return <Interview play={play}/>
  if (s >= 3) return <BurstFrame />
  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{duration:.26}} className="absolute inset-0 overflow-hidden bg-[#101114]">
      <Fade on={!burst} className="absolute inset-x-0 top-[96px] text-center">
        <p className="text-[18px] font-semibold tracking-tight text-white">Le montage par notre équipe</p>
        <p className="mt-0.5 text-[11.5px] text-white/55">On découpe les meilleurs moments</p>
      </Fade>

      <motion.div initial={false} animate={{ scale: burst ? 0.4 : 1, opacity: burst ? 0 : 1 }} transition={{ duration: 0.45 }} style={{ transformOrigin: '143px 223px' }} className="absolute inset-0">
        {FANS.map((f, k) => <FanBox key={f.name} k={k} state={k === 1 ? 'long' : 'tuck'} views />)}
      </motion.div>

      {s === 1 && <EditTimeline long/>}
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
