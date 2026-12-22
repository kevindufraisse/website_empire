'use client'

import { useProfile, shortCaption } from './profile'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'
import { NET_LABEL, type Net } from '../maquette-v2/ui'
import { useSeq, useSteps, type SceneProps } from './phone'
import { Gesture } from './gesture'
import { NetDot } from './scenes2'

const networks: Net[] = ['instagram','facebook','tiktok','youtube','linkedin','threads','twitter']
const counts = [48100,15020,70800,28901,7210,3206,1890]
const attempts = [831,1250,615,2430,1880,4300,1120,2680,1340,5200]
const days = [2,10,19,27]
/** Kevin, 22 décembre 2026 : un reel d'essai, c'est le même reel republié tant qu'il dépasse 1 000 vues, seul le hook change. */
const trialHooks = ['Arrête de poster sans ça','Pourquoi tes vidéos plafonnent','L’erreur qui tue tes vues','Personne ne te dit ça','Ce que l’algo veut vraiment','Tes 3 premières secondes','Ce que j’aurais aimé savoir','Le secret des comptes qui percent','Refais ça demain matin','Pourquoi ça marche chez eux']
const trialVid = '/maquette-v5/tier-face'
const reel = '/maquette-v5/clone-api.jpg'
const number = (value: number) => value.toLocaleString('fr-FR')

export function Distribution({ play, onDone, kind }: SceneProps & {kind:'nets'|'repost'|'trial'}) {
  const profile=useProfile()
  const still=useReducedMotion()
  const own=profile?.posts.find(p=>p.thumb&&p.video&&!p.textOnly) || profile?.posts.find(p=>p.thumb&&!p.textOnly)
  const broadcast = '/maquette-v5/vsl-montage'
  const caption=shortCaption(own?.caption,50)||'Une seule prise, sept publications.'
  const multi = kind === 'nets'
  const trial = kind === 'trial'
  const times = multi ? [1300,2600,3900,5200,7400,9600,11800]
    : trial ? attempts.map((_,i)=>700+i*390) : days.map((_,i)=>850+i*1100)
  useSteps([multi?13400:7000],play,onDone)
  const n = useSeq(play,times)
  const hookIdx = Math.max(0,Math.min(attempts.length-1,n-1))
  const draft = Math.max(0,Math.min(2,n-4))
  const drafts = [
    ['Je tournais chaque Reel','trois fois. Aujourd’hui, je','garde ma première prise.'],
    ['1/ Une seule prise suffit.','2/ Je coupe les silences.','3/ Je publie partout.'],
    ['Mon secret pour publier plus ?','Une prise. Sept réseaux.','Zéro nouvelle prise.']
  ]
  const views = (multi ? counts : attempts).slice(0,n).reduce((a,b)=>a+b,0)
  return <div className="absolute inset-0 overflow-hidden bg-[#f4f4f0] px-3 pt-[48px] text-[#191a17]">
    <p className="text-center text-[18px] font-bold tracking-tight">{multi?'Une vidéo, sept réseaux':trial?'10 Reels d’essai':'Republication automatique'}</p>
    <p className="mb-3 text-center text-xs text-neutral-500">{multi?'7 publications par jour':trial?'Même reel, un nouveau hook à chaque essai':'Règle · plus de 10 000 vues'}</p>
    {multi ? <div>
      <div className="mb-3 flex justify-between px-1">
        {networks.map((net,i)=><span key={net} className={'relative rounded-full p-0.5 '+(i===n?'ring-2 ring-black':i>n?'opacity-35':'')}><NetDot n={net} size={24}/>{i<n&&<Check size={12} className="absolute -bottom-1 -right-1 rounded-full bg-empire text-black"/>}</span>)}
      </div>
      <div className="relative h-[351px] overflow-hidden rounded-2xl bg-white shadow-sm">
        {n<4 ? <>
          <div className="absolute inset-0 bg-black">
            <img src={own?.thumb||broadcast+'.jpg'} alt="" className="size-full object-cover"/>
            {play&&!still&&(!own||own.video)&&<video muted playsInline autoPlay loop poster={own?.thumb||broadcast+'.jpg'} className="absolute inset-0 size-full object-cover" src={own?.video||broadcast+'.mp4'}/>}
          </div>
          <motion.div key={n} initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black via-transparent to-black/80 p-3 text-white">
            <div className="flex items-center gap-2 font-bold"><NetDot n={networks[n]} size={28}/>{NET_LABEL[networks[n]]} <span className="ml-auto text-xs">{['Reel','Reel','Vidéo','Short'][n]}</span></div>
            <div className={'p-2 '+(n===1?'rounded-xl bg-white text-black':n===2?'rounded-md bg-black':'')}>
              <p className="mb-2 truncate text-xs font-semibold">@{profile?.handle||'kevindufraisse'}</p>
              <p className="mb-3 line-clamp-2 text-sm font-bold">{caption}</p>
              <div className={'py-2 text-center text-sm font-bold text-white '+['rounded-lg bg-[#325cff]','rounded-lg bg-[#1877f2]','rounded bg-[#fe2c55]','rounded-full bg-[#e00]'][n]}>Publier</div>
            </div>
            {play&&<Gesture x="63%" y="88%" left at={1.18} agent="marie"/>}
          </motion.div>
        </> : <motion.div key={draft} initial={{x:90,opacity:0}} animate={{x:0,opacity:1}} className={'flex h-full flex-col p-4 '+(draft===2?'bg-black text-white':'')}>
          <div className="flex items-center gap-2 border-b border-neutral-300/40 pb-3 font-bold"><NetDot n={networks[draft+4]} size={26}/>{NET_LABEL[networks[draft+4]]}</div>
          <div className="my-4 flex items-center gap-2 text-sm font-bold"><img className="size-9 rounded-full object-cover" alt="" src={profile?.photo||'/founders/marc.jpg'}/><span className="truncate">{profile?.name||'Marc Dufraisse'}</span></div>
          <div className="relative flex-1 text-[15px] leading-relaxed">
            {(own?.caption?[shortCaption(own.caption,[104,83,60][draft])]:drafts[draft]).map((line,i)=><motion.p key={line} className="w-fit" initial={n===7?false:{clipPath:'inset(0 100% 0 0)'}} animate={{clipPath:'inset(0 0% 0 0)'}} transition={{duration:.44,delay:i*.44,ease:'linear'}}>{line}</motion.p>)}
          </div>
          <span className={'self-end rounded-full px-6 py-2 text-sm font-bold text-white '+['bg-[#0a66c2]','bg-black','bg-[#1d9bf0]'][draft]}>{n===7?'Publié ✓':'Publier'}</span>
          {n<7&&play&&<Gesture agent="sarah" left x="78%" y="89%" at={2.03}/>}
        </motion.div>}
      </div>
    </div> : trial ? <div>
      {/* Kevin, 22 décembre 2026 : « on voit pas que tu changes le hook ». Le reel joue en grand et son hook change sous tes yeux à chaque essai. */}
      <div className="flex gap-2.5">
        <div className="relative h-[330px] w-[176px] shrink-0 overflow-hidden rounded-2xl bg-black shadow-md">
          {play&&!still?<video src={trialVid+'.mp4'} poster={trialVid+'.jpg'} autoPlay muted loop playsInline className="h-full w-full object-cover"/>:<img src={trialVid+'.jpg'} alt="" className="h-full w-full object-cover"/>}
          <div className="absolute inset-x-0 top-[9%] flex justify-center px-2">
            <AnimatePresence mode="popLayout">
              <motion.span key={hookIdx} initial={still?false:{opacity:0,y:14,scale:.85,filter:'blur(4px)'}} animate={{opacity:1,y:0,scale:1,filter:'blur(0px)'}} exit={{opacity:0,y:-14,scale:.9,filter:'blur(4px)'}} transition={{duration:.28}}
                className="max-w-full rounded-md bg-white px-2 py-1 text-center text-[13px] font-black leading-tight text-black shadow">{trialHooks[hookIdx]}</motion.span>
            </AnimatePresence>
          </div>
          {n>0&&<motion.span key={'ring'+n} initial={{opacity:.9,scale:.6}} animate={{opacity:0,scale:1.6}} transition={{duration:.5}} className="pointer-events-none absolute left-1/2 top-[9%] h-10 w-28 -translate-x-1/2 rounded-lg ring-2 ring-empire"/>}
          <span className="absolute bottom-9 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">{n>0?'Essai '+n:'Ton reel'}</span>
          <span className="absolute inset-x-2 bottom-2 rounded-md bg-black/70 px-2 py-1 text-[10px] font-semibold text-white">Même vidéo · nouveau hook</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-[10px] font-semibold leading-tight text-neutral-500">Republié tant qu’il dépasse 1&nbsp;000 vues</p>
          {attempts.map((v,i)=><motion.div key={i} initial={false} animate={{opacity:n>i?1:.3}} className={'flex h-[26px] items-center justify-between border-b border-black/5 text-[10.5px] '+(n===i+1?'font-bold text-black':'text-neutral-600')}>
            <span>Essai {i+1}</span><span className="tabular-nums">{n>i?number(v):'…'}</span>
          </motion.div>)}
        </div>
      </div>
    </div> : <>
      <div className="mb-3 flex items-center gap-3 rounded-xl bg-white p-2"><img className="h-16 w-12 rounded-lg object-cover" src={reel} alt=""/><div><p className="font-bold">Reel sélectionné</p><p className="text-sm">{number([24300,18100,15700,12800,8700][n])} vues</p></div></div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {['L','M','M','J','V','S','D'].map((day,i)=><b key={i}>{day}</b>)}
        {Array.from({length:28},(_,i)=>{const j=days.indexOf(i+1)
          return <div key={i} className="relative h-14 rounded-md bg-white py-1">{i+1}
            {j>=0 && j<n && <motion.img initial={{y:-50,scale:.5,opacity:0}} animate={{y:0,scale:1,opacity:1}} src={reel} alt="" className="mx-auto mt-0.5 h-8 w-6 rounded object-cover ring-2 ring-empire"/>}
            {play && j===n && <Gesture agent="marie" carry={reel} from={[31-(i%7)*38,-145-Math.floor(i/7)*60]} x={12} y={27} at={j?1:.78} left={i%7>3}/>}</div>})}
      </div>
    </>}
    <div className="absolute inset-x-3 bottom-5 rounded-2xl bg-[#141611] p-3 text-center text-white">
      <p className="text-[17px] font-bold text-empire">{kind==='repost'?n+' republications':number(views)+' vues'}</p>
      <p className="text-[12px]">{multi?n+' réseaux sur 7':trial?'+'+number(Math.floor(views/116))+' abonnés':n===4?'Sous le seuil · relance en pause':'Seuil atteint · relance prévue'}</p>
    </div>
  </div>
}
