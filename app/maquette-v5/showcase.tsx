'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, PresenceContext, useInView, useIsPresent } from 'framer-motion'
import { useMotionPreference } from './motionPreference'
import './searchWall.css'
import { creators } from './creators'
import { Gesture } from './gesture'
import { Bookmark, Check, Clapperboard, Heart, MessageCircle, Send } from 'lucide-react'
import { NetIcon } from '../maquette-v2/ui'
import { ease, useSteps } from './phone'
import { useProfile, fmtViews, shortCaption, type Reel } from './profile'
import { distinctCreators, useDiscovery } from './discovery'

const A = '/maquette-v5'
const spring = { type: 'spring', stiffness: 190, damping: 24 } as const
const smooth = { duration: .55, ease } as const
const paper = {
  backgroundColor: '#f0f0e9',
  backgroundImage: 'radial-gradient(ellipse at 50% 0%, #fff 0%, transparent 62%), radial-gradient(#bcbfb4 0.65px, transparent .65px)',
  backgroundSize: '100% 100%, 15px 15px',
}

function Canvas({ title, children }: { title: string; children: ReactNode }) {
  return <div className="w-full overflow-hidden rounded-xl border border-white/15 bg-[#f0f0e9] text-[#191c17] shadow-[0_24px_70px_rgba(0,0,0,.4)]">
    <div className="flex items-center gap-2.5 border-b border-black/[.07] bg-[#fffefa] px-4 py-3">
      <span className="flex gap-1.5"><i className="size-2.5 rounded-full bg-[#ff6059]"/><i className="size-2.5 rounded-full bg-[#ffbe30]"/><i className="size-2.5 rounded-full bg-[#2ac840]"/></span>
      <p className="flex-1 pr-9 text-center text-xs font-bold">{title}</p>
    </div>
    <div style={paper} className="relative overflow-hidden p-2 sm:p-3">{children}</div>
  </div>
}

function Cover({ reel }: { reel: Reel }) {
  const [failed, setFailed] = useState('')
  return failed === reel.thumb
    ? <div className="flex h-full items-center bg-[#283020] p-2 text-xs font-bold text-white">{shortCaption(reel.caption, 42) || reel.author}</div>
    : <img fetchPriority="low" src={reel.thumb} onError={() => setFailed(reel.thumb)} alt="" className="h-full w-full object-cover" />
}

const tiktokCache = new Map<string,Promise<Reel[]>>()
function useTikTok(topic:string,play:boolean) {
  const [results,set] = useState<Reel[]>([])
  useEffect(()=>{
    if(!play)return
    let alive=true
    if(!tiktokCache.has(topic)) tiktokCache.set(topic,fetch('/api/maquette/viral?net=tiktok&q='+encodeURIComponent(topic))
      .then(r=>r.json()).then(j=>distinctCreators(j.reels||[])).catch(()=>[]))
    set([])
    tiktokCache.get(topic)?.then(async list=>{
      if(!alive)return
      const ready = await Promise.all(list.slice(0,3).map(async reel=>{
        const img = new Image()
        img.fetchPriority='low'
        img.src = reel.thumb
        try { await img.decode(); return reel } catch { return null }
      }))
      if(alive)set(ready.filter((item):item is Reel=>!!item))
    })
    return ()=>{alive=false}
  },[topic,play])
  return results
}

function LiveCover({reel,run}:{reel:Reel;run:boolean}) {
  return <div className="absolute inset-0">
    <Cover key={reel.thumb} reel={reel}/>
    {run && (reel.video?.startsWith('https://') || reel.video?.startsWith('/maquette-v5/creators/')) && <video key={reel.video} muted autoPlay playsInline loop src={reel.video || undefined}
      className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity" onPlaying={e=>{e.currentTarget.style.opacity='1'}} onError={e=>{e.currentTarget.style.opacity='0'}}/>}
  </div>
}

// Un résultat public de la recherche « entrepreneur » du 19 décembre.
const youtubeExample:Reel={net:'youtube',url:'https://www.youtube.com/watch?v=90QU1zK6kM4',views:5114737,author:'Business club à Dubaï',thumb:A+'/creators/youtube.jpg'}

/** Les vignettes qui s'affichent vraiment : une image expirée ne laisse jamais une case de texte dans le mur. */
function useReady(pool: Reel[], on: boolean) {
  const [ok, setOk] = useState<Record<string, boolean>>({})
  const asked = useRef(new Set<string>())
  const key = pool.map(r => r.thumb).join('|')
  useEffect(() => {
    if (!on) return
    pool.forEach(r => {
      if (!r.thumb || r.thumb.startsWith(A) || asked.current.has(r.thumb)) return
      asked.current.add(r.thumb)
      const img = new Image()
      img.onload = () => setOk(o => ({ ...o, [r.thumb]: true }))
      img.src = r.thumb
    })
  }, [key, on]) // eslint-disable-line react-hooks/exhaustive-deps
  return pool.filter(r => r.thumb && (r.thumb.startsWith(A) || ok[r.thumb]))
}

/** L'instant du clic dans chaque étape de sélection, en secondes. */
const CLICK = .75

/** Vrai `ms` après le début de l'étape `key` ; repart à faux à chaque étape. */
function useAfter(on: boolean, ms: number, key: number) {
  const [at, setAt] = useState(-1)
  useEffect(() => {
    if (!on) return
    const t = setTimeout(() => setAt(key), ms)
    return () => clearTimeout(t)
  }, [on, ms, key])
  return at === key
}

/**
 * La recherche virale (Kevin, 22 décembre 2026 : « sans le chat au début, juste les affiches des reels, ensuite ça se met
 * dans un chat et tu suis le compte », « il y a trop d'infos », « quand c'est pas une vidéo on comprend pas »).
 * D'abord huit affiches de vidéos, rien d'autre. Trois sont cochées, elles glissent dans la conversation, on suit le créateur.
 */
export function SearchShowcase({ play, onDone }: { play: boolean; onDone: () => void }) {
  const {reels,topic}=useDiscovery()
  const profile=useProfile()
  const query=topic==='Business'||topic==='Exemples de reels'?'entrepreneur':topic
  const tt=useTikTok(query,play)
  const still = useMotionPreference()
  // 0 les affiches arrivent · 1-3 coche · 4 les trois glissent dans le chat · 5 Empire répond · 6 on suit · 7 suivi
  const step = useSteps([1300,1150,1000,1250,1500,1500,1700,2800],play,onDone)
  const phase = still ? 7 : play ? step : 0
  // Sans compte ajouté, les images enregistrées : les vignettes en direct ne s'affichaient pas toujours.
  const live = useReady(profile ? distinctCreators([...reels,...tt],profile.handle) : [], play)
  const candidates = distinctCreators([...live,youtubeExample,...creators],profile?.handle).slice(0,8)
  // Un même jeu d'affiches pendant toute la scène, même si les réseaux répondent en décalé.
  const [snapshot,freeze] = useState<Reel[]|null>(null)
  useEffect(()=>{
    if(!play || still) { if(snapshot) freeze(null) }
    else if(step>=1 && !snapshot) freeze(candidates)
  },[step,play,still,snapshot,candidates])
  const items = snapshot || candidates
  const [first,second,third,...rest] = items
  const winners = [first,second,third]
  const wall = [rest[0],first,rest[1],rest[2],second,rest[3],rest[4],third]
  const creator = winners.find(r=>r.video)||first
  const compact = new Intl.NumberFormat('fr-FR',{notation:'compact',maximumFractionDigits:1})
  const chat = phase>=4
  // La coche tombe quand le curseur clique, pas avant.
  const clicked = useAfter(play&&phase>=1&&phase<=3,CLICK*1000,phase)
  // Kevin, 23 décembre 2026 : « les curseurs sont pas assez visibles, ils se cachent entre les trucs ». Le curseur vivait dans
  // l'affiche, qui coupait tout ce qui dépasse. Un seul curseur, au-dessus du mur, passe d'une affiche à la suivante.
  const spot = (rank:number) => { const i=wall.indexOf(winners[rank]); return {x:i%4*25+.8+23.4*.5,y:Math.floor(i/4)*50+.8+48.4*.45} }
  // Dans le chat, les affiches prennent toute la place que les messages (212 px) leur laissent, au format d'un reel.
  const box=useRef<HTMLDivElement>(null)
  const [size,setSize]=useState({w:440,h:480})
  useEffect(()=>{ const el=box.current; if(el) setSize({w:el.offsetWidth,h:el.offsetHeight}) },[chat])
  const posterH=size.h-212-size.h*.03, posterW=Math.min(30.6,posterH*.58/size.w*100)
  const followed = phase>=7
  return <div ref={box} className="ec" data-step={phase}>
    {wall.map((reel,i)=>{
      const rank=winners.indexOf(reel), kept=rank>=0, picked=kept&&(phase>rank+1||phase===rank+1&&(still||clicked))
      const inWall={left:i%4*25+.8+'%',top:Math.floor(i/4)*50+.8+'%',width:'23.4%',height:'48.4%'}
      const inChat={left:97-(3-rank)*posterW-(2-rank)*1.1+'%',top:'3%',width:posterW+'%',height:posterH/size.h*100+'%'}
      return <motion.div key={i} className={'ec-cell'+(picked?' is-picked':'')} initial={still?false:{opacity:0,scale:.86,...inWall}}
        animate={{...(chat&&kept?inChat:inWall),opacity:kept?1:chat?0:phase>=3?.35:1,scale:!kept&&chat?.8:1}}
        transition={{duration:chat?.75:.45,ease,delay:chat?(kept?rank*.07:0):phase===0?i*.07:0}}>
        <LiveCover reel={reel} run={!still&&play&&phase<=3&&reel===creator}/>
        <span className="ec-net"><NetIcon n={reel.net}/></span>
        {picked&&<motion.span initial={still?false:{scale:0}} animate={{scale:1}} transition={spring} className="ec-tick"><Check size={12} strokeWidth={3}/></motion.span>}
        <b className="ec-views">{compact.format(reel.views)}<span> vues</span></b>
      </motion.div>
    })}
    {play&&!still&&phase>=1&&phase<=3&&(()=>{
      const to=spot(phase-1), prev=phase>1?spot(phase-2):null
      return <Gesture key={phase} big hold={!!prev} dur={.7} agent="ines" at={CLICK} x={to.x+'%'} y={to.y+'%'} left={to.x>60}
        from={prev?[(prev.x-to.x)*size.w/100,(prev.y-to.y)*size.h/100]:[size.w*.2,size.h*.55]}/>
    })()}
    {chat&&<div className="ec-talk">
      <motion.p initial={still?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{...smooth,delay:still?0:.6}} className="ec-me">Ajoute-les à mes idées</motion.p>
      {phase>=5&&<motion.p initial={still?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={smooth} className="ec-bot"><span className="ec-logo">E</span>C’est fait. Tu veux suivre ce compte ?</motion.p>}
      {phase>=5&&<motion.div initial={still?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{...smooth,delay:still?0:.35}} className="ec-follow">
        <img alt="" src={creator.authorPhoto||creator.thumb} onError={e=>{if(e.currentTarget.getAttribute('src')!==creator.thumb)e.currentTarget.src=creator.thumb}}/>
        <b>@{creator.author}</b>
        <span className="ec-btn" data-done={followed}>{followed?<><Check size={14} strokeWidth={3}/>Suivi</>:'Suivre'}
          {play&&!still&&phase===6&&<Gesture big x="50%" y="45%" at={1.2} left agent="ines" from={[-130,-110]}/>}
        </span>
      </motion.div>}
    </div>}
  </div>
}

/**
 * Réaction automatique (Kevin, 22 décembre 2026 : « sur mobile elles sont un peu carrées, bizarres », « le hook est vert
 * alors que normalement il est blanc »). Chaque réaction a la forme d'un vrai reel : 9:16, ta tête sur le tiers du haut,
 * la vidéo virale dessous, et l'accroche en pastille blanche à la jonction, comme le montage de l'app.
 */
export function ReactionShowcase({ play, onDone }: { play: boolean; onDone: () => void }) {
  const phase = useSteps([1300,1250,3600,3400],play,onDone)
  const reels = creators.slice(0,10)
  const still = useMotionPreference()
  const profile=useProfile()
  const source = A + '/reaction-water'
  const at = (i:number) => .5+(i%5)*.58+(i>=5?.18:0)
  return <Canvas title={phase===3?"10 réactions prêtes":"Réaction automatique"}>
    <div className="relative mx-auto h-[262px] sm:h-[318px] [@media(max-height:710px)]:h-[208px]">
      <motion.div initial={false} animate={phase ? {width:'30%',left:'35%',top:0} : {width:'94%',left:'3%',top:'14%'}} transition={smooth}
        className="absolute z-10 aspect-video overflow-hidden rounded-xl bg-black shadow-[0_10px_30px_-10px_#0008] ring-1 ring-black/10">
        {play && !still && phase!==3 ? <video autoPlay playsInline loop muted src={source+'.mp4'} poster={source+'.jpg'} className="h-full w-full object-cover"/> : <img alt="" src={source+'.jpg'} className="h-full w-full object-cover"/>}
        {phase===1&&!still&&<motion.span initial={{x:'-120%'}} animate={{x:'220%'}} transition={{duration:.9,ease:'easeInOut'}} className="absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent"/>}
      </motion.div>
      {phase===0 && play && <Gesture x="55%" y="50%" at={1} label="Dupliquer"/>}
      <div className="absolute inset-x-0 bottom-0 grid h-[70%] grid-cols-[repeat(5,auto)] grid-rows-2 justify-center gap-x-[7px] gap-y-1.5">
        {reels.map((reel,i)=><motion.div key={reel.url} initial={false}
          animate={{y:phase?0:-60,opacity:phase?1:0,scale:phase?1:.5,rotate:phase?0:(i%2?6:-6)}}
          transition={{...spring,delay:still?0:i*.045}}
          className="relative h-full aspect-[9/16] overflow-hidden rounded-[7px] bg-[#1c1d20] shadow-[0_6px_14px_-6px_#0007] ring-1 ring-black/15">
          <img alt="" fetchPriority="high" src={source+'.jpg'} className="h-1/3 w-full object-cover"/>
          <div className="relative h-2/3 overflow-hidden bg-[#2a2b2f]">
            <motion.div initial={false} animate={{y:phase>=2?0:'101%'}} transition={{duration:.36,delay:still?0:at(i),ease}} className="absolute inset-0">
              <LiveCover reel={reel} run={play&&!still&&phase===2&&i===0}/>
            </motion.div>
          </div>
          {phase>=2&&<motion.span initial={still?false:{scale:0,opacity:0}} animate={{scale:1,opacity:1}} transition={{...spring,delay:still?0:at(i)+.3}}
            className="absolute left-1/2 top-1/3 h-[5px] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow"/>}
          {phase>=2&&!still&&<motion.span initial={{opacity:0}} animate={{opacity:[0,.9,0]}} transition={{duration:.5,delay:at(i)+.25}} className="absolute inset-0 ring-2 ring-inset ring-empire rounded-[7px]"/>}
        </motion.div>)}
        {play && phase===2 && reels.map((reel,i)=><Gesture quick agent={i>=5?"theo":"marc"} carry={reel.thumb} from={[(2-i%5)*51,i<5?-90:-176]} key={i} x={(i%5*20+10)+'%'} y={i<5?'34%':'84%'} at={at(i)} left={i%5>2}/>)}
      </div>
    </div>
    {phase===3 && <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center"><motion.div initial={still?false:{scale:.35,opacity:0,y:30}} animate={{scale:1,opacity:1,y:0}} transition={spring} className="relative h-[288px] aspect-[9/16] sm:h-[340px] [@media(max-height:710px)]:h-[226px] overflow-hidden rounded-xl bg-black shadow-[0_0_0_400px_#000a,0_20px_50px_#000]">
      <video muted autoPlay playsInline loop src={play&&!still?source+'.mp4':undefined} poster={source+'.jpg'} className="h-1/3 w-full object-cover"/>
      <div className="relative h-2/3"><LiveCover reel={reels[0]} run={play&&!still}/></div>
      <div className="absolute inset-x-0 top-1/3 flex -translate-y-1/2 justify-center">
        <motion.p initial={still?false:{scale:.6,opacity:0}} animate={{scale:1,opacity:1}} transition={{...spring,delay:still?0:.35}}
          className="max-w-[88%] rounded-md bg-white px-2 py-[3px] text-center text-[12.5px] font-black leading-tight tracking-tight text-black shadow-[0_2px_8px_#0006] sm:text-[14px]">Tu ferais pareil ?</motion.p>
      </div>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black to-transparent px-2 pb-2 pt-6 text-white"><p className="truncate text-[11px] font-bold">@{profile?.handle||'kevindufraisse'}</p><p className="text-xs font-bold">▷ 128 400 vues</p></div>
    </motion.div></div>}
    <p className={'relative mt-2 text-center text-sm font-bold '+(phase===3?'invisible':'')}>{['Ta prise originale','La même prise sur chaque reel','Empire ajoute les vidéos','10 réactions prêtes à publier'][phase]}</p>
  </Canvas>
}

const versions = ['Reel original', 'Fausse FAQ', 'Tier list', 'Pour ou contre', 'Post illustré']
const formatClips = ['', 'faq-face', 'tier-face', 'tier-face', 'work-desk']
const formatTiming = [1800, 3400, 3500, 4700, 3800]

function FormatFootage({index, active}: {index: number; active: boolean}) {
  const name = formatClips[index]
  const box = index === 1 || index === 4 ? 'h-full' : index === 2 ? 'h-[56%]' : 'h-[71%]'
  return <div className={'absolute inset-x-0 bottom-0 overflow-hidden ' + box}>
    <img alt="" src={A+'/'+name+'.jpg'} className="h-full w-full object-cover" />
    {active && <video muted playsInline autoPlay loop src={A+'/'+name+'.mp4'}
      onPlaying={e=>{ e.currentTarget.style.opacity = '1' }}
      className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-150" />}
  </div>
}

function FormatFrame({index, active, reel}: {index:number; active:boolean; reel:Reel}) {
  const profile=useProfile()
  const couple = reel.url.includes('/DW2QUKTu18V')
  const topic = couple ? 'Vivre avec un entrepreneur' : shortCaption(reel.caption,45) || 'Le Reel de @'+reel.author
  const topics = couple ? ['Temps à deux','Projets communs','Travail le soir'] : ['À refaire','À adapter','À éviter']
  return <div className="absolute inset-0 overflow-hidden rounded-[8cqw] bg-[#19191c] text-white ring-1 ring-inset ring-white/15">
    {index === 0 ? <LiveCover reel={reel} run={active}/> : <FormatFootage index={index} active={active}/>}
    <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-transparent"/>
    {index===1 && <div className="absolute inset-x-0 top-[10%] flex justify-center">
      <div className="w-[85%] min-h-[30cqw] overflow-hidden rounded-[4cqw] bg-white text-center font-bold leading-tight text-black shadow-lg">
        <p className="bg-[#171719] py-[1.7cqw] text-[5cqw] text-white">Pose-moi une question</p>
        <p className="px-[3cqw] py-[2.4cqw] text-[6.4cqw] leading-[1.13] tracking-tight">{couple ? 'Comment préserver son couple quand on entreprend ?' : topic.replace(/[.!?…]+$/, '')+' ?'}</p>
      </div>
    </div>}
    {index===2 && <div className="absolute inset-x-0 top-[10%] flex h-[34%] flex-col bg-[#19191c] px-[4cqw] pb-[3cqw]">
      <p className="mb-[2cqw] line-clamp-2 text-center text-[6cqw] font-bold leading-tight">{couple ? 'Couple et business' : shortCaption(topic,30)}</p>
      {topics.map((item,i)=><div key={item} className="mt-[1cqw] flex min-h-0 flex-1 items-center gap-[4cqw] bg-white/10 text-[6cqw] font-semibold">
        <span className="grid h-full w-[15%] place-items-center text-[7cqw] font-black text-black" style={{background:['#ff9092','#ffc676','#dafa6d'][i]}}>{['S','A','B'][i]}</span>
        {item}
      </div>)}
    </div>}
    {index===3 && <div className="absolute inset-x-0 top-[10%] h-[31%] bg-[#19191c] px-[4cqw] text-center text-[5.8cqw] font-bold leading-tight">
      <p className="mb-[2cqw] truncate">{couple?'En couple avec un entrepreneur':topic}</p>
      <div className="grid grid-cols-2 gap-[2cqw]">
        {['POUR','CONTRE'].map((side,i)=><div key={side} className="rounded-lg bg-white/10 pb-1">
          <div className={'rounded-t-lg py-1 text-black '+(i?'bg-[#ff938d]':'bg-empire')}>{side}</div>
          {(couple?i?['Mails à table','Bosser le soir']:['Dîner à deux','Week-end off']:i?['Tout copier','Reposter tel quel']:['Garder l’idée','Donner mon avis']).map((item,j)=>
            <motion.div key={item} initial={false} animate={{opacity:active?1:.95,y:0}} className="mt-[2cqw] text-[5cqw]">
              {active?<motion.p initial={{opacity:0,x:i?-26:26,y:12}} animate={{opacity:1,x:0,y:0}} transition={{...spring,delay:.45+(j*2+i)*.85}}>{item}</motion.p>:item}
            </motion.div>)}
        </div>)}
      </div>
    </div>}
    {index===4 && <p className="absolute inset-x-[6%] top-[12%] text-center text-[7cqw] font-extrabold leading-tight text-white [text-shadow:0_1px_5px_#000,0_1px_10px_#000]">{couple?'En couple avec un entrepreneur, le vrai luxe, c’est un dîner sans parler boulot.':topic}</p>}
    <div className="absolute inset-x-0 top-[3%] flex items-center justify-between px-[5cqw] text-[6.8cqw] font-bold drop-shadow-md">
      <span className="flex items-center gap-[2cqw]"><Clapperboard className="size-[7cqw]" />Reels</span>
      {index>0 && <span className="text-[5.8cqw] tabular-nums">{index} / 4</span>}
    </div>
    <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-black via-black/55 to-transparent"/>
    <div className="absolute bottom-[9%] right-[4%] flex flex-col gap-[4cqw] drop-shadow-md">
      {[Heart,MessageCircle,Send,Bookmark].map((Icon,j)=><span key={j} className="grid justify-items-center text-[4.3cqw] font-bold"><Icon className="size-[9cqw]" />{index>0 && ['12,8 k','684','2,1 k',''][j]}</span>)}
    </div>
    <div className="absolute inset-x-[5%] bottom-[5%] pr-[13cqw]">
      <p className="text-[5.5cqw] font-semibold text-empire">{index ? profile?'@'+profile.handle:'Ton Reel' : '@'+reel.author?.replace(/^@/,'')}</p>
      <p className="mt-[1cqw] text-[9cqw] font-bold leading-tight tracking-tight">{versions[index]}</p>
      {!index && <p className="text-[5.8cqw] font-medium">{fmtViews(reel.views)} vues</p>}
    </div>
    <div className="absolute inset-x-[5%] bottom-[2.5%] h-0.5 overflow-hidden rounded bg-white/30">
      {active && <motion.div className="h-full origin-left bg-white" initial={{scaleX:0}} animate={{scaleX:1}} transition={{duration:formatTiming[index]/1000,ease:'linear'}}/>}
    </div>
  </div>
}

export function FormatsShowcase({play,onDone}:{play:boolean;onDone:()=>void}) {
  const {reels} = useDiscovery()
  const still = useMotionPreference()
  const step = useSteps(formatTiming,play,onDone)
  const phase = still ? 1 : step
  return <div data-format-reels className="relative flex w-full justify-center overflow-hidden py-0.5 [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)]">
    <div className="relative aspect-[9/16] h-[clamp(288px,calc(100svh-370px),460px)] max-w-[88%] md:h-[min(65svh,550px)] lg:h-[min(67svh,570px)]">
      {versions.map((name,i)=>{
        const offset = i-phase
        const current = i===phase
        return <motion.div key={name} data-reel={current ? name : undefined}
          className="absolute inset-0 [container-type:inline-size]"
          animate={{x:offset*100+'%',scale:current?1:.9,opacity:current?1:.55}}
          initial={false} transition={{duration:still?0:.52,ease}}>
          <FormatFrame index={i} active={play && current && !still} reel={reels[0]}/>
        </motion.div>
      })}
      {play && phase<4 && <Gesture key={phase} agent="hugo" x={phase?'99%':'57%'} y={phase?'47%':'67%'}
        from={phase?[-120,54]:[86,-75]} at={formatTiming[phase]/1000-.08} left label={phase ? undefined : 'Décliner'}/>}
    </div>
  </div>
}

export function Showcase({ kind, active }: { kind: 'search' | 'autoreact' | 'formats'; active?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { amount: .25 })
  const present = useIsPresent()
  const still = useMotionPreference()
  const play = (active ?? true) && seen && present
  const [run, setRun] = useState(0)
  const live = useRef(play)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  live.current = play
  useEffect(() => {
    if (play) setRun(n => n + 1)
    return () => { if (timer.current) clearTimeout(timer.current); timer.current = null }
  }, [play])
  const done = () => {
    if (!live.current || still) return
    timer.current = setTimeout(() => { if (live.current) setRun(n => n + 1) }, kind==='search'?800:3000)
  }
  const Scene = kind === 'search' ? SearchShowcase : kind === 'autoreact' ? ReactionShowcase : FormatsShowcase
  // Les éléments `layout` de la scène se rattachent à l'AnimatePresence de la fenêtre qui la contient, et la
  // fenêtre fermée les attend sans fin : elle reste posée, invisible, sur la page. On isole donc la scène.
  return <div ref={ref} data-showcase={kind} className="pointer-events-none mx-auto w-full max-w-[440px] select-none">
    <PresenceContext.Provider value={null}><Scene key={run} play={play} onDone={done} /></PresenceContext.Provider>
  </div>
}
