'use client'

import { motion } from 'framer-motion'
import { useMotionPreference } from './motionPreference'

const team = {
  marc: ['Marc','#DAFC68'], theo: ['Théo','#7DD3FC'], ines: ['Inès','#F9A8D4'],
  sarah: ['Sarah','#FDBA74'], lea: ['Léa','#6EE7B7'], marie: ['Marie','#FDE68A'],
  nadia: ['Nadia','#5EEAD4'], hugo: ['Hugo','#FCA5A5'],
} as const

export function MouseArrow({ color }: { color: string }) {
  return <svg viewBox="0 0 24 24" className="h-6 w-6 -translate-x-[3px] -translate-y-[2px] md:h-9 md:w-9 md:-translate-x-[4px] md:-translate-y-[3px] drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
    <path d="M3 2.5 19.5 10l-7 2.2L9.8 19.5z" fill={color} stroke="#09090b" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
}

type Props = {
  x: number | string; y: number | string; at: number; label?: string; left?: boolean
  agent?: keyof typeof team; from?: [number,number]; carry?: string; quick?: boolean
}

// Même courbe de Bézier et même pression au dépôt que dans le calendrier.
export function Gesture({ x,y,at,label,left=false,agent='marc',from,carry,quick }: Props) {
  const still = useMotionPreference()
  if (still) return null
  const [name,color] = team[agent]
  const [dx,dy] = from || [left ? -139 : 139, -86]
  const duration = Math.min(quick ? .43 : .86,at)
  const times = Array.from({length:25},(_,i)=>i/24)
  const path = {duration,delay:at-duration,times,ease:'linear' as const}
  const progress = times.map(t=>t*t*(3-2*t))
  const arc = progress.map(t=>2*t*(1-t))
  return <div aria-hidden className="pointer-events-none absolute z-30" style={{left:x,top:y}}>
    <motion.div className="absolute left-0 top-0 origin-top-left" initial={{x:dx,y:dy,opacity:0}}
      animate={{x:progress.map((t,i)=>dx*(1-t)+dy*.2*arc[i]),y:progress.map((t,i)=>dy*(1-t)-dx*.12*arc[i]),
        scale:[1,.8,1],opacity:[0,1,1,0]}}
      transition={{x:path,y:path,scale:{duration:.21,delay:Math.max(0,at-.09)},opacity:{duration:duration+(quick ? .15 : .38),delay:at-duration,times:[0,.12,.87,1]}}}>
      {carry && <motion.img src={carry} alt="" initial={{opacity:1}} animate={{opacity:0}} transition={{delay:at,duration:.12}} className="absolute -left-5 -top-9 h-11 w-8 -rotate-6 rounded-md border-2 object-cover shadow-md" style={{borderColor:color}}/>}
      <MouseArrow color={color}/>
      <span style={{background:color}} className={`absolute top-5 flex w-max items-center gap-1 whitespace-nowrap rounded-full py-0.5 pl-0.5 pr-2 text-[10px] font-bold text-black shadow-md md:top-7 md:text-xs ${left?'right-6':'left-4'}`}>
        <img src={`/maquette-v5/people/${agent}.jpg`} alt="" className="h-4 w-4 rounded-full object-cover md:h-5 md:w-5"/>
        {name}{label && ' · '+label}
      </span>
    </motion.div>
  </div>
}
