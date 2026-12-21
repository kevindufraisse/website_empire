'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useInView, useIsPresent } from 'framer-motion'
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

export function SearchShowcase({ play, onDone }: { play: boolean; onDone: () => void }) {
  const {reels,topic}=useDiscovery()
  const profile=useProfile()
  const query=topic==='Business'||topic==='Exemples de reels'?'entrepreneur':topic
  const tt=useTikTok(query,play)
  const posts=useLinkedInViral([query==='entrepreneur'?'entrepreneuriat':query],play)
  const post=posts.find(p=>p.image)||posts.find(p=>p.text.includes('«'))||posts[0]||samples[0]
  // Un même jeu de résultats pendant toute la sélection, même si les réseaux répondent en décalé.
  const [snapshot,freeze] = useState<{items:Reel[]; query:string; post:typeof post}|null>(null)
  const still = useMotionPreference()
  const step = useSteps([640,830,730,520,520,560,1820,1640,1720,1000],play,onDone)
  const phase = still ? 6 : play ? step : 0
  const pool = distinctCreators([...reels,...tt,...(query==='entrepreneur'?[youtubeExample,...creators]:[])],profile?.handle)
  const candidates = pool.length>=3 ? pool : distinctCreators([...pool,...creators],profile?.handle)
  const current = {items:candidates.slice(0,10),query,post}
  const choice = snapshot || current
  useEffect(()=>{
    if(!play || still) { if(snapshot) freeze(null) }
    else if(step===1 && !snapshot) freeze(current)
  },[step,play,still,snapshot,current])
  const calendar=phase>=7
  const trio=phase===6
  const handle=profile?.handle
  const [first,second,third,...rest]=choice.items
  const winners=[first,second,third]
  const order=[rest[2],second,rest[0],null,rest[3],rest[5],first,rest[4],null,third,rest[1],rest[6]]
  const rows=choice.items.length>=10 ? order : choice.items.slice(0,9)
  const creator=winners.find(r=>r.video)||first
  const rankOf=(reel:Reel|null)=>reel?winners.indexOf(reel):-1
  const cols=rows.length===12?4:3
  const count=Math.ceil(rows.length/cols)
  const compact=new Intl.NumberFormat('fr-FR',{notation:'compact',maximumFractionDigits:1})
  return <div className="ep-search" data-step={phase}>
    <div className="ep-query">
      {calendar?<Layers3 size={16} className="text-empire"/>:<Search size={16}/>}
      <span className="flex-1 truncate">{calendar?(handle?'Idées de @'+handle:'Mes idées'):choice.query}</span>
      {!calendar&&<span className="flex shrink-0 items-center"><NetIcon n="instagram"/><NetIcon n="tiktok"/><NetIcon n="youtube"/><NetIcon n="linkedin"/><RedditIcon/></span>}
    </div>
    <div className="ep-matrix">
      {phase>=8 && <motion.div initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={smooth}
        className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-[#242629] p-3">
        <div className="flex w-full flex-col items-center gap-1 text-center md:gap-2">
          <div className="relative">
            <img className="size-[clamp(46px,10svh,92px)] rounded-full object-cover ring-2 ring-empire ring-offset-2 ring-offset-[#242629]" src={creator.authorPhoto || creator.thumb} alt="" onError={e=>{e.currentTarget.onerror=null;if(e.currentTarget.getAttribute('src')!==creator.thumb)e.currentTarget.src=creator.thumb}}/>
            <span className="absolute -bottom-1 -right-2 scale-75 rounded-lg bg-black"><NetIcon n={creator.net}/></span>
          </div>
          <b className="mt-1 max-w-full truncate text-base md:text-xl">@{creator.author}</b>
          <p className="max-w-[24ch] text-xs leading-snug text-white/80 md:text-base">{phase===8?'Retrouve ses prochains posts dans tes idées.':'Empire ajoute ses meilleurs posts chaque semaine.'}</p>
          <div className="mt-2 hidden items-center gap-2 rounded-lg bg-black/25 p-2 text-left [@media(min-height:800px)]:flex">
            <img alt="" src={creator.thumb} className="h-14 w-10 rounded object-cover"/>
            <span className="text-xs">Reel enregistré<br/><b className="text-empire">{fmtViews(creator.views)} vues</b></span>
          </div>
        </div>
      </motion.div>}
      {rows.map((reel,i)=>{
        const rank=rankOf(reel), retained=rank>=0, picked=retained && phase>=rank+3
        const hero=phase===0&&reel===creator
        const dim=phase>=2&&!retained
        const li=i===3
        const stat=reel ? compact.format(reel.views)+' vues' : li ? compact.format(choice.post.likes)+' réactions':'↑ '+fmtViews(redditExample.score)
        const x=i%cols*100/cols+1, y=Math.floor(i/cols)*100/count+1
        const position=hero?[30,8,40,84]:calendar&&retained?[1,rank*33.33+1,98,31.33]:trio&&retained?[rank*33.33+1,15,31.33,70]:[x,y,100/cols-2,100/count-2]
        return <motion.div key={reel?.author||i} className="ep-result"
          style={{zIndex:hero?6:retained?3:1}}
          initial={false}
          animate={{left:position[0]+'%',top:position[1]+'%',width:position[2]+'%',height:position[3]+'%',
            opacity:phase===0&&!hero||phase>=6&&!retained?0:dim?.42:1,
            x:phase===0&&!hero?(i%2?70:-70):0,
            scale:dim?.92:phase===rank+3 && retained && !still?[1,1.08,1]:1}}
          transition={{duration:still?0:.46,ease,delay:!still&&phase===1&&!hero?i*.02:0}}>
          <div className={'ep-result-card'+(picked?' is-picked':'')+(dim?' is-dim':'')+(calendar?' is-saved':'')}>
            <div className="ep-result-media">
              {reel ? <LiveCover reel={reel} run={!still&&play&&(trio&&retained&&reel===creator||hero)}/> :
                li?<div className="h-full bg-[#123a62]">
                  <img src={choice.post.image||choice.post.authorPhoto||A+'/shoot-atelier.jpg'} alt="" className="size-full object-cover" onError={e=>{if(!e.currentTarget.src.endsWith('/shoot-atelier.jpg'))e.currentTarget.src=A+'/shoot-atelier.jpg'}}/>
                </div> : <div className="flex h-full items-center bg-gradient-to-br from-[#932f18] to-[#381817] px-1.5 pt-1 text-[10px] font-bold leading-tight"><span className="line-clamp-2">{redditExample.title}</span></div>}
              <span className="ep-net">{reel?<NetIcon n={reel.net}/>:li?<NetIcon n="linkedin"/>:<RedditIcon/>}</span>
              {picked&&!calendar&&<motion.span initial={still?false:{scale:0}} animate={{scale:1}} transition={spring} className="ep-tick"><Check size={12} strokeWidth={3}/></motion.span>}
              {!calendar&&<b className="ep-views">{stat}</b>}
            </div>
            {calendar&&reel&&picked&&<div className="min-w-0 self-center px-3 text-xs md:text-sm"><b className="text-empire">{['Lundi','Mercredi','Vendredi'][rank]} · {reel.net==='youtube'?'Shorts':reel.net==='tiktok'?'TikTok':'Reels'}</b>
              <p className="truncate">@{reel.author}</p><p className="text-white/70">{stat}</p></div>}
          </div>
          {play&&retained&&phase===rank+2&&<Gesture quick x="56%" y="52%" at={phase===2?.69:.48} left={i%cols>=2} agent={rank===1?'ines':'theo'} from={[rank===0?-90:65,rank===1?80:-65]}/>}
        </motion.div>
      })}
      {phase===1&&<div className="ep-sweep"/>}
    </div>
    <div className="ep-save">
      {phase===9?<><Check size={16}/>Suivi hebdomadaire activé</>:phase===8?<><Bookmark size={15}/>Suivre ses posts dans Empire</>:calendar?<><Check size={16}/>3 idées ajoutées</>:phase===6?<><Bookmark size={15}/>Ajouter à mes idées</>:phase>=2?<>{phase===2?'Recherche des meilleures vidéos…':(phase-2)+' sur 3 '+(phase===3?'sélectionnée':'sélectionnées')}</>:<>Tri par nombre de vues</>}
      {phase===8&&play&&<Gesture agent="theo" from={[-84,-118]} x="76%" y="43%" at={1.65} left/>}
      {phase===6&&play&&<Gesture x="74%" y="42%" at={1.74} left from={[-118,-88]}/>}
    </div>
  </div>
}

export function ReactionShowcase({ play, onDone }: { play: boolean; onDone: () => void }) {
  const phase = useSteps([1200,1150,3550,3200],play,onDone)
  const reels = creators
  const still = useMotionPreference()
  const profile=useProfile()
  const source = A + '/reaction-water'
  return <Canvas title={phase===3?"10 réactions prêtes":"Réaction automatique"}>
    <div className="relative mx-auto h-[254px] sm:h-[310px] [@media(max-height:710px)]:h-[200px]">
      <motion.div initial={false} animate={phase ? {width:'32%',left:'34%',top:0} : {width:'94%',left:'3%',top:'15%'}} transition={smooth}
        className="absolute z-10 aspect-video overflow-hidden rounded-xl bg-black shadow-md">
        {play && !still && phase!==3 ? <video autoPlay playsInline loop muted src={source+'.mp4'} poster={source+'.jpg'} className="h-full w-full object-cover"/> : <img alt="" src={source+'.jpg'} className="h-full w-full object-cover"/>}
      </motion.div>
      {phase===0 && play && <Gesture x="55%" y="50%" at={1} label="Dupliquer"/>}
      <div className="absolute inset-x-0 bottom-0 grid h-[73%] grid-cols-5 grid-rows-2 gap-1.5">
        {reels.map((reel,i)=><motion.div key={reel.url} initial={false}
          animate={{y:phase?0:-35,opacity:phase?1:0,scale:phase?1:.7}}
          transition={{...spring,delay:i*.05}} className="relative overflow-hidden rounded-lg bg-[#d7dace] shadow-sm">
          <img alt="" fetchPriority="high" src={source+'.jpg'} className="h-[37%] w-full object-cover"/>
          <motion.div initial={false} animate={{y:phase>=2?0:'100%'}} transition={{duration:.34,delay:.57+(i%5)*.62+(i>=5?.16:0),ease}} className="relative h-[63%]">
            <LiveCover reel={reel} run={play&&!still&&phase===2&&i===0}/>
          </motion.div>
        </motion.div>)}
        {play && phase===2 && reels.map((reel,i)=><Gesture quick agent={i>=5?"theo":"marc"} carry={reel.thumb} from={[(2-i%5)*51,i<5?-90:-176]} key={i} x={(i%5*20+8)+'%'} y={i<5?'32%':'82%'} at={.57+(i%5)*.62+(i>=5?.16:0)} left={i%5>2}/>)}
      </div>
    </div>
    {phase===3 && <motion.div initial={still?false:{scale:.4,opacity:0}} animate={{scale:1,opacity:1}} transition={spring} className="absolute top-2 left-[calc(50%-80px)] z-20 h-[284px] w-[160px] sm:left-[calc(50%-95px)] sm:h-[338px] sm:w-[190px] [@media(max-height:710px)]:left-[calc(50%-63px)] [@media(max-height:710px)]:h-[224px] [@media(max-height:710px)]:w-[126px] overflow-hidden rounded-lg bg-black shadow-[0_0_0_300px_#0009]">
      <video muted autoPlay playsInline loop src={play&&!still?source+'.mp4':undefined} poster={source+'.jpg'} className="h-[33%] w-full object-cover"/>
      <div className="relative h-[67%]"><LiveCover reel={reels[0]} run={play&&!still}/></div>
      <p className="absolute inset-x-1 top-[29%] rounded bg-empire px-1 py-1 text-center text-[12px] font-black leading-tight">Tu ferais pareil ?</p>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black to-transparent px-2 pb-2 pt-6 text-white"><p className="truncate text-[11px] font-bold">@{profile?.handle||'kevindufraisse'}</p><p className="text-xs font-bold">▷ 128 400 vues</p></div>
    </motion.div>}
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
  return <div ref={ref} data-showcase={kind} className="pointer-events-none mx-auto w-full max-w-[440px] select-none"><Scene key={run} play={play} onDone={done} /></div>
}
