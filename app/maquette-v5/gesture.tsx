'use client'

import { motion } from 'framer-motion'
import { useMotionPreference } from './motionPreference'

const team = {
  marc: ['Marc','#DAFC68'], theo: ['Théo','#7DD3FC'], ines: ['Inès','#F9A8D4'],
  sarah: ['Sarah','#FDBA74'], lea: ['Léa','#6EE7B7'], marie: ['Marie','#FDE68A'],
  nadia: ['Nadia','#5EEAD4'], hugo: ['Hugo','#FCA5A5'],
} as const

export function MouseArrow({ color, big }: { color: string; big?: boolean }) {
  return <svg viewBox="0 0 24 24" className={`${big ? 'h-11 w-11 -translate-x-[5px] -translate-y-[4px]' : 'h-6 w-6 -translate-x-[3px] -translate-y-[2px] md:h-9 md:w-9 md:-translate-x-[4px] md:-translate-y-[3px]'} drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]`}>
    <path d="M3 2.5 19.5 10l-7 2.2L9.8 19.5z" fill={color} stroke="#09090b" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
}

type Props = {
  x: number | string; y: number | string; at: number; label?: string; left?: boolean
  agent?: keyof typeof team; from?: [number,number]; carry?: string; quick?: boolean
  /** Flèche plus grande, pour les fonds chargés d'images. */
  big?: boolean
  /** Le même curseur continue depuis le clic d'avant : il ne s'efface pas entre deux gestes. */
  hold?: boolean
  /** Durée du trajet en secondes (0,86 par défaut) : plus long pour un glisser-déposer. */
  dur?: number
}

// Même courbe de Bézier et même pression au dépôt que dans le calendrier.
export function Gesture({ x,y,at,label,left=false,agent='marc',from,carry,quick,big,hold,dur }: Props) {
  const still = useMotionPreference()
  if (still) return null
  const [name,color] = team[agent]
  const [dx,dy] = from || [left ? -139 : 139, -86]
  const duration = Math.min(dur ?? (quick ? .43 : .86),at)
  const times = Array.from({length:25},(_,i)=>i/24)
  const path = {duration,delay:at-duration,times,ease:'linear' as const}
  const progress = times.map(t=>t*t*(3-2*t))
  const arc = progress.map(t=>2*t*(1-t))
  // Kevin, 22 décembre 2026 : « le truc des curseurs, comme si des IA travaillaient ». Une traîne de la couleur de l'agent
  // suit la flèche, et le clic se voit : onde, anneau et éclats à l'endroit exact du bouton.
  const ghost = (lag: number) => ({ duration, delay: at - duration + lag, times, ease: 'linear' as const })
  return <div aria-hidden className="pointer-events-none absolute z-30" style={{left:x,top:y}}>
    {[0.05, 0.1, 0.15].map((lag, k) => <motion.span key={lag} className="absolute left-0 top-0 rounded-full blur-[1.5px]"
      style={{ background: color, width: 9 - k * 2, height: 9 - k * 2 }}
      initial={{ x: dx, y: dy, opacity: 0 }}
      animate={{ x: progress.map((t,i)=>dx*(1-t)+dy*.2*arc[i]), y: progress.map((t,i)=>dy*(1-t)-dx*.12*arc[i]), opacity: [0, .55 - k * .15, .5 - k * .15, 0] }}
      transition={{ x: ghost(lag), y: ghost(lag), opacity: { duration: duration + .2, delay: at - duration + lag, times: [0, .15, .85, 1] } }} />)}
    <motion.span className="absolute -left-4 -top-4 h-8 w-8 rounded-full" style={{ background: color }}
      initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, .5, 2.2], opacity: [0, .45, 0] }} transition={{ duration: .55, delay: at }} />
    <motion.span className="absolute -left-4 -top-4 h-8 w-8 rounded-full border-2" style={{ borderColor: color }}
      initial={{ scale: .2, opacity: 0 }} animate={{ scale: [.2, 2.8], opacity: [.95, 0] }} transition={{ duration: .7, delay: at + .04, ease: 'easeOut' }} />
    {[0, 60, 120, 180, 240, 300].map((deg) => <motion.i key={deg} className="absolute left-0 top-0 block h-[3px] w-[3px] rounded-full" style={{ background: color }}
      initial={{ x: 0, y: 0, opacity: 0 }} animate={{ x: Math.cos(deg * Math.PI / 180) * 20, y: Math.sin(deg * Math.PI / 180) * 20, opacity: [0, 1, 0] }}
      transition={{ duration: .5, delay: at + .02, ease: 'easeOut' }} />)}
    <motion.div className="absolute left-0 top-0 origin-top-left" initial={{x:dx,y:dy,opacity:hold?1:0}}
      animate={{x:progress.map((t,i)=>dx*(1-t)+dy*.2*arc[i]),y:progress.map((t,i)=>dy*(1-t)-dx*.12*arc[i]),
        scale:[1,.8,1],opacity:hold?1:[0,1,1,0]}}
      transition={{x:path,y:path,scale:{duration:.21,delay:Math.max(0,at-.09)},opacity:hold?{duration:0}:{duration:duration+(quick ? .15 : .38),delay:at-duration,times:[0,.12,.87,1]}}}>
      <motion.span className="absolute -left-3 -top-3 h-7 w-7 rounded-full blur-md" style={{ background: color }}
        animate={{ opacity: [.2, .45, .2], scale: [.85, 1.15, .85] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }} />
      {carry && <motion.img src={carry} alt="" initial={{opacity:1}} animate={{opacity:0}} transition={{delay:at,duration:.12}} className={`absolute -rotate-6 border-2 object-cover shadow-md ${big ? '-left-12 -top-14 size-16 rounded-xl' : '-left-5 -top-9 h-11 w-8 rounded-md'}`} style={{borderColor:color}}/>}
      <MouseArrow color={color} big={big}/>
      <span style={{background:color}} className={`absolute top-5 flex w-max items-center gap-1 whitespace-nowrap rounded-full py-0.5 pl-0.5 pr-2 text-[10px] font-bold text-black shadow-md md:text-xs ${big?'top-9':'md:top-7'} ${left?'right-6':big?'left-6':'left-4'}`}>
        <img src={`/maquette-v5/people/${agent}.jpg`} alt="" className="h-4 w-4 rounded-full object-cover md:h-5 md:w-5"/>
        {name}{label && ' · '+label}
      </span>
    </motion.div>
  </div>
}
