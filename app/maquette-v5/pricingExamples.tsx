'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useInView } from 'framer-motion'
import { useMotionPreference } from './motionPreference'
import { Check, CheckCheck, CircleCheck, Pause, Play, Scissors, UserRoundPlus, Volume2 } from 'lucide-react'
import { SocialIcons } from '@/components/ui/social-icons'
import { useProfile } from './profile'
import type { Focus } from './profilePlan'
import { MouseArrow } from './gesture'
import styles from './pricingExamples.module.css'

export const examples = [
  { label: 'Montage', proof: 'excuses', benefit: 'Ton Reel prêt à publier, sans le monter toi-même.',
    description: 'Empire coupe les silences et cale les sous-titres sur ta voix.' },
  { label: '7 réseaux', proof: 'partout', benefit: 'Tourne une fois, publie sur sept réseaux.',
    description: 'Quatre vidéos et trois textes adaptés à LinkedIn, Threads et X.' },
  { label: 'Abonnés', proof: 'clients', benefit: 'Accueille tous tes nouveaux abonnés, chaque jour.',
    description: 'Léa s’abonne, reçoit ton message et demande tes tarifs. Sa réponse est enregistrée dans Empire.' },
]

const video = '/maquette-v5/vsl-montage'
const at = (seconds: number): CSSProperties => ({ animationDelay: seconds+'s' })

// One clip, one timeline. Only play it while the example is actually in view.
function Footage({ playing, still, clip=video }: { playing: boolean; still: boolean; clip?:string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (playing) void v.play().catch(() => {})
    else v.pause()
    return () => v.pause()
  }, [playing, still])
  return <div className={styles.footage}>
    {still ? <img src={clip+'.jpg'} alt="" /> :
      <video ref={ref} src={clip+'.mp4'} muted playsInline poster={clip+'.jpg'} preload="none" />}
  </div>
}

const wave = [30,48,70,42,90,75,31,53,28,66,87,55,27,40,58,79,64,44,22,10,14,9,16,30,58,81,68,48,80,54,30,45,68,93,61,72,29,55,48,20,34,65,41,54,35]

function EditTimeline() {
  return <div className={styles.editor}>
    <div className={styles.status}>
      <span><Scissors /> Coupe des silences</span>
      <span>Ajout des sous-titres</span>
      <span><CircleCheck /> Reel prêt à publier</span>
    </div>
    <div className={styles.tracks}>
      <div className={styles.ruler}><span>00:00</span><span>00:03</span><span>00:06</span></div>
      <div className={styles.frames}>
        {['vsl-c1','vsl-montage','vsl-c2','vsl-c3','vsl-c1','vsl-c2','vsl-montage'].map((img,i)=>
          <img key={i} alt="" src={'/maquette-v5/'+img+'.jpg'} />)}
      </div>
      <div className={styles.audio}><Volume2 />{wave.map((h,i)=><i key={i} style={{height:h+'%'}}/>)}</div>
      <div className={styles.subtitles}>
        {['À l’ère de l’IA', 'un seul canal', 'c’est fragile'].map((s,i)=><span key={s} style={at(2.4+i*.44)}>{s}</span>)}
      </div>
      <i className={styles.silence} />
      <i className={styles.playhead} />
      <div className={styles.pointer}><MouseArrow color="#DAFC68" /></div>
    </div>
  </div>
}

const outlets = ['instagram','facebook','tiktok','youtube'] as const
const posts = [
  ['linkedin', 'Et si ton seul canal disparaissait demain ?'],
  ['threads', 'Tu dépends encore d’un seul réseau ?'],
  ['twitter', 'Un seul canal, c’est fragile.'],
] as const

function Publish() {
  return <div className={styles.publisher}>
    <div className={styles.videos}>
      {outlets.map((name,i)=>{
        const Logo = SocialIcons[name]
        return <span key={name} style={at(.25+i*.25)}><Logo /><i style={at(.52+i*.25)}><Check strokeWidth={3} /></i></span>
      })}
    </div>
    {posts.map(([name, text],i)=>{
      const Logo = SocialIcons[name]
      const start = 1.5 + i * 1.15
      return <div key={name} className={styles.adaptation}>
        <Logo /><span style={at(start)}>{text}</span><Check style={at(start+.95)} strokeWidth={3} />
      </div>
    })}
    <div className={styles.sent}><CircleCheck /> 7 publications programmées</div>
  </div>
}

function Welcome({ keyword }: { keyword:boolean }) {
  return <div className={styles.inbox}>
    <div className={styles.followers}>
      <b>{keyword?'Messages':'Abonnés'}</b>
      {['Léa','Théo','Inès'].map((name,i)=><div key={name}>
        <img alt="" src={'/maquette-v5/people/'+['lea','theo','ines'][i]+'.jpg'} />
        {name}<CheckCheck style={at(1+i*.7)} />
      </div>)}
    </div>
    <div className={styles.thread}>
      <b><SocialIcons.instagram /> {keyword?'Léa a commenté « GUIDE »':'Léa vient de s’abonner'}</b>
      <div className={styles.outgoing}>{keyword?'Voici ton guide, Léa. Tu as des questions ?':'Bienvenue Léa ! Tu as un projet en tête ?'}</div>
      <div className={styles.incoming}>Oui, tu peux m’envoyer tes tarifs ?</div>
      <div className={styles.saved}><UserRoundPlus /> Léa ajoutée à tes prospects</div>
    </div>
  </div>
}

const variants: Partial<Record<Focus,{ index:number; label:string; benefit:string; description:string }>> = {
  interview:{ index:0, label:'Interview',benefit:'Une interview avec l’IA, trois extraits montés.',description:'Notre équipe choisit les moments forts et les découpe en vidéos verticales.' },
  formats:{ index:0,label:'Formats',benefit:'Un même sujet, trois façons de le présenter.',description:'Une FAQ, un classement et un débat à tester sur ton audience.' },
  ideas:{ index:0,label:'Idées',benefit:'Trois idées de ta niche prêtes à tourner.',description:'Une sélection de sujets à filmer à partir de la recherche virale.' },
  routine:{ index:1,label:'Live',benefit:'Prépare ta semaine avec la communauté.',description:'Suis le live, demande un avis et prépare tes prochaines publications.' },
  keyword:{ index:2,label:'Messages',benefit:'Un commentaire, ton guide envoyé en privé.',description:'Léa demande ton guide. Empire lui transmet le lien et enregistre sa réponse.' },
  offer:{ index:2,label:'Vente',benefit:'Remets en avant une offre qui a vendu.',description:'Planifie ton post sur plusieurs semaines et suis les clics.' },
}

function PersonalScene({focus,playing,still}:{focus:Focus; playing:boolean; still:boolean}) {
  const profile = useProfile()
  const topic = profile?.posts.find(p=>p.caption?.trim())?.caption?.split('\n')[0].slice(0,65)
  const interview = focus==='interview'
  const schedule = focus==='routine'||focus==='offer'
  const titles = interview?['Le déclic','L’erreur','Le conseil']:focus==='ideas'?['Un conseil','Un exemple','Une erreur']:
    focus==='routine'?['Live','Tournage','Publication']:focus==='offer'?['Semaine 1','Semaine 2','Semaine 3']:['FAQ','Classement','Pour ou contre']
  const headline = interview?'Interview IA · Quelle erreur éviter ?':focus==='routine'?'Ton plan de la semaine':focus==='offer'?'Ton offre · 3 republications':topic||'Ton prochain sujet'
  const images = interview ? ['vsl-c1','vsl-c2','vsl-c3'] : focus==='ideas'?['work-desk','faq-face','fmt-reac']:
    focus==='formats'?['faq-face','fmt-tier','tier-face']:['people/ines','work-desk','cal/s3']
  return <div className={styles.personal}>
    <div className={styles.subject}>
      {interview ? <Footage playing={playing} still={still}/> :
        <img src={profile?.posts.find(p=>p.thumb&&!p.textOnly)?.thumb || '/maquette-v5/cal/v1.jpg'} alt=""/>}
      <b>{headline}</b>
      {interview && <div className={styles.speaking}>{wave.slice(2,27).map((v,i)=><i key={i} style={{height:v+'%',animationDelay:-(i%5)*.11+'s'}}/>)}</div>}
    </div>
    <div className={styles.clips}>
      {titles.map((title,i)=><div key={title} style={at(.25+i*.88)}>
        {interview || (focus==='formats'&&i!==1) ?
          <Footage playing={playing} still={still} clip={'/maquette-v5/'+images[i]}/> :
          <img src={focus==='offer'&&profile?.posts[0]?.thumb || '/maquette-v5/'+images[i]+'.jpg'} alt=""/>}
        {schedule && <em>{focus==='offer'?'Mer.':['Lun.','Mar.','Jeu.'][i]}</em>}
        {focus==='formats'&&i===2 && <div className={styles.vote}><i>Pour</i><i>Contre</i></div>}
        <b>{title}</b><span style={at(.94+i*.92)}><Check size={12} strokeWidth={3}/></span>
      </div>)}
    </div>
  </div>
}

export function PricingExamples({ project, select, focus }: { project: number; select: (i: number) => void; focus?:Focus }) {
  const panel = useRef<HTMLDivElement>(null)
  const visible = useInView(panel, { amount: .35 })
  const still = useMotionPreference()
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    const sync = () => setHidden(document.hidden)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])
  const playing = visible && !hidden && !paused && !still
  const variant = focus && variants[focus]
  const scene = variant?.index===project ? variant : examples[project]
  return <section ref={panel} data-pricing-examples={project} className={styles.examples}
    data-still={still} data-paused={!playing} aria-label="Exemples d’utilisation">
    <div className={styles.tabs} role="group" aria-label="Choisir un exemple">
      {examples.map(({label},i)=><button type="button" aria-pressed={i===project} key={label} onClick={()=>{ if(i!==project) setPaused(false); select(i) }}>{variant?.index===i ? variant.label : label}</button>)}
      {!still && <button type="button" className={styles.control} aria-label={paused ? 'Reprendre les exemples' : 'Mettre les exemples en pause'}
        onClick={()=>setPaused(!paused)}>{paused ? <Play size={16}/> : <Pause size={16}/>}</button>}
    </div>
    <figure key={scene.label} className={styles.demo}>
      <figcaption>{scene.benefit}<span className="sr-only"> {scene.description}</span></figcaption>
      <div className={styles.screen} aria-hidden>
        {focus && variant?.index===project && focus!=='keyword' ?
          <PersonalScene focus={focus} playing={playing} still={still}/> :
          project===2 ? <Welcome keyword={focus==='keyword'} /> : <>
          <Footage playing={playing} still={still} />
          {project===0 ? <EditTimeline /> : <Publish />}
        </>}
        {!still && <i className={styles.progress} onAnimationEnd={()=>select((project+1)%examples.length)} />}
      </div>
    </figure>
  </section>
}
