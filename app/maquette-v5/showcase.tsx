'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, PresenceContext, useInView, useIsPresent } from 'framer-motion'
import { useMotionPreference } from './motionPreference'
import './searchWall.css'
import { creators } from './creators'
import { Gesture } from './gesture'
import { Bookmark, Check, Clapperboard, Heart, Layers3, MessageCircle, Search, Send } from 'lucide-react'
import { NetIcon } from '../maquette-v2/ui'
import { ease, useSteps } from './phone'
import { useProfile, useLinkedInViral, fmtViews, shortCaption, type Reel } from './profile'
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

// Extraits publics de la recherche « entrepreneuriat » pendant le chargement.
const samples = [
  {image:null,authorPhoto:null,author:'Excelia', text:'« Tu feras ton entreprise plus tard. »', likes:60},
]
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

function RedditIcon(){
  return <span className="grid size-7 place-items-center" title="Reddit"><svg viewBox="0 0 24 24" className="size-[18px]"><circle cx="12" cy="12" r="12" fill="#ff4500"/><path stroke="white" fill="none" d="M12 10l1-5 4 1"/><g fill="white"><ellipse cx="12" cy="14" rx="8" ry="5.6"/><circle cx="18" cy="6" r="1.6"/><circle cx="5" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></g><g fill="#ff4500"><circle cx="9" cy="13" r="1.3"/><circle cx="15" cy="13" r="1.3"/></g><path d="M9 16q3 2 6 0" fill="none" stroke="#ff4500"/></svg></span>
}

// Deux résultats publics de la recherche « entrepreneur » du 19 décembre.
const youtubeExample:Reel={net:'youtube',url:'https://www.youtube.com/watch?v=90QU1zK6kM4',views:5114737,author:'Business club à Dubaï',thumb:A+'/creators/youtube.jpg'}
const redditExample={community:'r/MadeMeSmile',title:'Leur première commande en ligne',score:17823}

/** Le texte tapé lettre à lettre pendant l'étape `on`, vide sinon. */
function useTyped(text: string, on: boolean, ms = 30) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!on) { setN(0); return }
    setN(0)
    let i = 0
    const t = setInterval(() => { i += 1; setN(i); if (i >= text.length) clearInterval(t) }, ms)
    return () => clearInterval(t)
  }, [text, on, ms])
  return text.slice(0, n)
}

/** Une réponse d'Empire qui s'écrit, avec son curseur tant qu'elle n'est pas finie. */
function BotLine({ text, still }: { text: string; still: boolean }) {
  const typed = useTyped(text, !still, 16)
  const shown = still ? text : typed
  return <p className="ec-text" data-typing={shown.length < text.length}>{shown}</p>
}

type Fly = { key: string; src: string; x: number; y: number; w: number; h: number; tx: number; ty: number; i: number }

/**
 * La recherche virale, en conversation (Kevin, 22 décembre 2026) : on demande à Empire, la grille arrive en balayant
 * les réseaux, les 3 plus vues sont cochées, « Ok, ajoute-moi les vidéos » les fait monter dans « Mes idées »,
 * « Suis ce créateur toutes les semaines » ferme l'anneau sur « C'est suivi ». Les reels viennent de la vraie recherche.
 */
export function SearchShowcase({ play, onDone }: { play: boolean; onDone: () => void }) {
  const {reels,topic}=useDiscovery()
  const profile=useProfile()
  const query=topic==='Business'||topic==='Exemples de reels'?'entrepreneur':topic
  const tt=useTikTok(query,play)
  const posts=useLinkedInViral([query==='entrepreneur'?'entrepreneuriat':query],play)
  const post=(profile&&(posts.find(p=>p.image)||posts.find(p=>p.text.includes('«'))||posts[0]))||samples[0]
  // Un même jeu de résultats pendant toute la conversation, même si les réseaux répondent en décalé.
  const [snapshot,freeze] = useState<{items:Reel[]; query:string; post:typeof post}|null>(null)
  const still = useMotionPreference()
  // 0 tape la demande · 1 balaie · 2-4 coche · 5 répond · 6 tape « ajoute » · 7 monte dans Mes idées · 8 répond · 9 tape « suis » · 10 suit · 11 suivi
  const step = useSteps([2350,1650,640,560,560,2500,1350,1450,2150,1500,1150,2600],play,onDone)
  const phase = still ? 11 : play ? step : 0
  // Kevin, 22 décembre 2026 : sans compte ajouté, ses propres images comme avant (les vignettes en direct ne s'affichaient pas toujours).
  const pool = profile ? distinctCreators([...reels,...tt,...(query==='entrepreneur'?[youtubeExample,...creators]:[])],profile.handle) : distinctCreators([youtubeExample,...creators])
  const candidates = pool.length>=3 ? pool : distinctCreators([...pool,...creators],profile?.handle)
  const current = {items:candidates.slice(0,10),query,post}
  const choice = snapshot || current
  useEffect(()=>{
    if(!play || still) { if(snapshot) freeze(null) }
    else if(step===1 && !snapshot) freeze(current)
  },[step,play,still,snapshot,current])
  const [first,second,third,...rest]=choice.items
  const winners=[first,second,third].filter(Boolean)
  // Huit cases : six vidéos, un post LinkedIn, un post Reddit. Les trois gagnantes dispersées dans la grille.
  const cells:(Reel|'li'|'rd'|undefined)[]=[rest[0],first,'li',rest[1],second,rest[2],'rd',third]
  const creator=winners.find(r=>r.video)||first
  const compact=new Intl.NumberFormat('fr-FR',{notation:'compact',maximumFractionDigits:1})
  const q=`Trouve-moi les vidéos les plus virales du moment sur « ${choice.query} »`
  const ask1='Ok, ajoute-moi les vidéos'
  const ask2='Suis ce créateur toutes les semaines'
  const draft=useTyped(phase===0?q:phase===6?ask1:phase===9?ask2:'', !still&&play&&(phase===0||phase===6||phase===9), phase===0?26:34)
  const nets=['Instagram','TikTok','YouTube','LinkedIn','Reddit']
  const reply=`J’ai parcouru ${nets.slice(0,-1).join(', ')} et Reddit. Les 3 plus vues : ${(v=>v.length>1?v.slice(0,-1).join(', ')+' et '+v[v.length-1]:v.join(''))(winners.map(r=>compact.format(r.views)))} vues. Je les mets dans tes idées ?`
  const added=phase>=8?winners.length:0
  // Les 3 vidéos cochées s'envolent vers « Mes idées » : leur place dans la grille, mesurée, puis la pastille.
  const rootRef=useRef<HTMLDivElement>(null), pillRef=useRef<HTMLSpanElement>(null)
  const [fly,setFly]=useState<Fly[]>([])
  useEffect(()=>{
    if(phase!==7||still){ setFly([]); return }
    const root=rootRef.current, pill=pillRef.current
    if(!root||!pill) return
    const rr=root.getBoundingClientRect(), k=rr.width/(root.offsetWidth||rr.width)||1
    const pr=pill.getBoundingClientRect()
    const tx=(pr.left+pr.width/2-rr.left)/k, ty=(pr.top+pr.height/2-rr.top)/k
    setFly(winners.map((r,i)=>{
      const el=root.querySelector<HTMLElement>(`[data-ec-cell="${r.url}"]`)
      const c=el?.getBoundingClientRect()
      if(!c) return null
      return {key:r.url,src:r.thumb,x:(c.left-rr.left)/k,y:(c.top-rr.top)/k,w:c.width/k,h:c.height/k,tx,ty,i}
    }).filter((f):f is Fly=>!!f))
  },[phase,still]) // eslint-disable-line react-hooks/exhaustive-deps
  const followState=phase>=11?'done':phase>=10?'busy':''
  return <div ref={rootRef} className="ec" data-step={phase}>
    <div className="ec-head">
      <span className="ec-logo">E</span>
      <span className="ec-title"><b>Empire</b><small>Recherche virale</small></span>
      <span ref={pillRef} className="ec-ideas" data-has={added>0} data-bump={phase===8} style={{position:'relative'}}><Layers3 size={13}/>Mes idées<i>{added}</i>
        {play&&!still&&phase===8&&<Gesture quick x="40%" y="60%" left at={.7} agent="marie" from={[-60,70]}/>}
      </span>
    </div>
    <div className="ec-chat">
      {phase===0&&<div className="ec-empty">
        <span className="ec-nets"><NetIcon n="instagram"/><NetIcon n="tiktok"/><NetIcon n="youtube"/><NetIcon n="linkedin"/><RedditIcon/></span>
        <b>40 millions de vidéos qui percent</b>
        <small>Demande à Empire ce que tu cherches.</small>
      </div>}
      <div className="ec-track">
        {phase>=1&&<motion.p layout="position" initial={still?false:{opacity:0,y:14,scale:.96}} animate={{opacity:1,y:0,scale:1}} transition={smooth} className="ec-me">{q}</motion.p>}
        {phase>=1&&<motion.div layout="position" transition={smooth} className="ec-bot">
          <div className="ec-status" data-done={phase>=2}>
            {phase<2?<><i className="ec-dot"/>Empire parcourt</>:<><Check size={12} strokeWidth={3}/>8 vidéos qui percent</>}
            <span className="ec-nets">{['instagram','tiktok','youtube','linkedin'].map((n,i)=><span key={n} style={{animationDelay:i*.16+'s'}}><NetIcon n={n as 'instagram'}/></span>)}<span style={{animationDelay:'.64s'}}><RedditIcon/></span></span>
          </div>
          <div className="ec-grid">
            {cells.map((cell,i)=>{
              const reel=typeof cell==='object'?cell:null
              const rank=reel?winners.indexOf(reel):-1, retained=rank>=0
              const picked=retained&&phase>=rank+2
              const dim=phase>=5&&!retained
              const gone=retained&&phase>=7
              const li=cell==='li'
              const stat=reel?compact.format(reel.views)+' vues':li?compact.format(choice.post.likes)+' réactions':'↑ '+fmtViews(redditExample.score)
              return <div key={reel?.url||String(cell)||i} data-ec-cell={reel?.url} className={'ec-cell'+(picked?' is-picked':'')+(dim?' is-dim':'')+(gone?' is-gone':'')} style={{animationDelay:still?'0s':i*.05+'s'}}>
                {reel?<LiveCover reel={reel} run={!still&&play&&phase>=2&&phase<=5&&reel===creator}/>
                  :li?<img src={choice.post.image||choice.post.authorPhoto||A+'/shoot-atelier.jpg'} alt="" className="size-full object-cover" onError={e=>{if(!e.currentTarget.src.endsWith('/shoot-atelier.jpg'))e.currentTarget.src=A+'/shoot-atelier.jpg'}}/>
                  :<div className="flex h-full items-start bg-gradient-to-br from-[#932f18] to-[#381817] px-1.5 pt-7 text-[10px] font-bold leading-tight"><span className="line-clamp-3">{redditExample.title}</span></div>}
                <span className="ec-net">{reel?<NetIcon n={reel.net}/>:li?<NetIcon n="linkedin"/>:<RedditIcon/>}</span>
                {picked&&<motion.span initial={still?false:{scale:0}} animate={{scale:1}} transition={spring} className="ec-tick"><Check size={11} strokeWidth={3}/></motion.span>}
                <b className="ec-views">{stat}</b>
                {play&&retained&&phase===rank+2&&<Gesture quick x="56%" y="52%" at={rank===0?.5:.42} left={i%4>=2} agent={rank===1?'ines':'theo'} from={[rank===0?-90:65,rank===1?80:-65]}/>}
              </div>
            })}
            {phase===1&&<div className="ec-sweep"/>}
          </div>
          {phase>=5&&<BotLine text={reply} still={still}/>}
        </motion.div>}
        {phase>=7&&<motion.p layout="position" initial={still?false:{opacity:0,y:14,scale:.96}} animate={{opacity:1,y:0,scale:1}} transition={smooth} className="ec-me">{ask1}</motion.p>}
        {phase>=8&&<motion.div layout="position" initial={still?false:{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={smooth} className="ec-bot">
          <BotLine text={`C’est fait : ${winners.length} vidéos dans tes idées. Tu veux suivre @${creator?.author} ? Ses nouveaux posts arrivent chaque semaine.`} still={still}/>
        </motion.div>}
        {phase>=10&&<motion.p layout="position" initial={still?false:{opacity:0,y:14,scale:.96}} animate={{opacity:1,y:0,scale:1}} transition={smooth} className="ec-me">{ask2}</motion.p>}
        {phase>=10&&creator&&<motion.div layout="position" initial={still?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={smooth} className="ec-follow" data-state={followState}>
          <span className="ec-avatar" style={{position:'relative'}}>
            {play&&!still&&phase===10&&<Gesture quick x="50%" y="55%" at={.45} agent="hugo" from={[70,-50]}/>}
            <img alt="" src={creator.authorPhoto||creator.thumb} onError={e=>{if(e.currentTarget.getAttribute('src')!==creator.thumb)e.currentTarget.src=creator.thumb}}/>
            <svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27"/></svg>
            <i className="ec-ok"><Check size={13} strokeWidth={3.2}/></i>
            {followState==='done'&&!still&&<span className="ec-burst">{Array.from({length:10},(_,k)=><i key={k} style={{'--a':k*36+'deg'} as React.CSSProperties}/>)}</span>}
          </span>
          <span className="min-w-0">
            <b className="block truncate">@{creator.author}</b>
            <small>{followState==='done'?'C’est suivi. Ses nouveaux posts arrivent chaque lundi dans tes idées.':'Je pose la veille…'}</small>
          </span>
        </motion.div>}
      </div>
    </div>
    <div className="ec-compose" data-typing={!!draft}>
      <span className="ec-input">{draft?<>{draft}<i className="ec-caret"/></>:<span className="text-neutral-500">Demande à Empire…</span>}</span>
      <span className="ec-send" data-hot={!!draft} style={{position:'relative'}}><Send size={14}/>
        {/* Kevin, 22 décembre 2026 : « plus de curseurs ». Un agent envoie chaque demande. */}
        {play&&!still&&(phase===0||phase===6||phase===9)&&<Gesture key={'send'+phase} quick x="50%" y="50%" left at={phase===0?1.95:phase===6?1.02:1.28} agent={phase===0?'marc':phase===6?'sarah':'lea'} from={[-70,-60]}/>}
      </span>
    </div>
    {fly.map(f=><motion.div key={f.key} className="ec-fly" initial={{left:f.x,top:f.y,width:f.w,height:f.h,opacity:1}}
      animate={{left:[f.x,(f.x+f.tx)/2-f.w*.3,f.tx-6],top:[f.y,Math.min(f.y,f.ty)+20,f.ty-8],width:[f.w,f.w*.6,12],height:[f.h,f.h*.6,16],opacity:[1,1,0]}}
      transition={{duration:.82,delay:f.i*.09,ease:[.3,.7,.3,1],times:[0,.5,1]}}><img src={f.src} alt=""/></motion.div>)}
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
