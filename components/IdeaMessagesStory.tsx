'use client'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

import { type CSSProperties, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { BatteryFull, Check, CheckCheck, ChevronLeft, Mic, Plus, Send, Signal, Video, Camera, Play, Eye } from 'lucide-react'
import s from './LeadMagnetJourney.module.css'
import scroll from './ScrollDiscovery.module.css'
import v from './IdeaSourcePreview.module.css'
import { SocialIcons } from './ui/social-icons'

const EXAMPLES = [
  { heading: ['Ne demandez pas à ChatGPT d’avoir une personnalité,', 'partagez vos idées.'], kind: 'voice', tag: 'Note vocale', hint: 'Parlez en marchant : Empire transcrit et structure votre idée.', text: 'Comment choisir les bons créateurs business à suivre ? Ça dépend de ce qu’on veut apprendre.', reply: 'Vocal transcrit. Votre idée est enregistrée dans Empire.', format: 'Réponse en vidéo' },
  { heading: ['Une idée de classement ?', 'Écrivez-la dans la messagerie.'], kind: 'note', tag: 'Message texte', hint: 'Deux phrases suffisent pour préparer votre classement.', text: 'Faisons une tier list des créateurs business français. Je veux expliquer qui suivre selon son objectif.', reply: 'Idée enregistrée. On prépare votre classement.', format: 'Tier list' },
  { heading: ['Une image à commenter ?', 'Envoyez une capture d’écran.'], kind: 'capture', tag: 'Capture d’écran', hint: 'Une citation, un graphique ou un post : Empire en tire un sujet.', text: 'J’aimerais parler de la réalité de l’entrepreneuriat.', reply: 'Capture reçue. Sujet enregistré : persévérer quand on entreprend.', format: 'Point de vue' },
  { heading: ['Un Reel Instagram vous inspire ?', 'Partagez-le pour y réagir.'], kind: 'reel', tag: 'Reel Instagram', hint: 'L’extrait vidéo est récupéré prêt à intégrer dans votre réaction.', text: 'Je veux réagir avec mon expérience.', reply: 'Reel reçu. L’extrait accompagnera votre réaction.', format: 'Réaction' },
  { heading: ['Une vidéo YouTube à creuser ?', 'Envoyez le lien.'], kind: 'youtube', tag: 'Vidéo YouTube', hint: 'Empire extrait les points clés pour préparer votre réponse.', text: 'Je veux répondre aux questions que cette vidéo soulève.', reply: 'Vidéo enregistrée. Ses idées sont prêtes à développer.', format: 'Réponse en vidéo' },
  { heading: ['Un post LinkedIn vous fait réagir ?', 'Donnez votre point de vue.'], kind: 'linkedin', tag: 'Post LinkedIn', hint: 'Transformez une publication du fil en prise de position personnelle.', text: 'Je veux donner mon avis sur ce post.', reply: 'Post reçu. Votre sujet et votre angle sont enregistrés.', format: 'Point de vue' },
  { heading: ['Et on espionne aussi', 'ce que font vos concurrents, automatiquement.'], kind: 'watch', tag: 'Veille automatique', hint: 'Dès qu’un post décolle chez un concurrent suivi, Empire vous prépare le sujet.', text: 'Les idées des comptes suivis arrivent aussi ici.', reply: 'Retrouvez les sujets à adapter à votre activité dans Empire.', format: 'À développer avec votre angle' },
] as const

const VOICE_BARS = [12, 22, 30, 16, 26, 36, 17, 29, 14, 34, 20, 30, 16, 35, 24, 14, 28, 18] as const

const SOURCE_LINKS = {
  reel: { Icon: SocialIcons.instagram, label: 'Reel Instagram', url: 'instagram.com/reel/…', image: '/demo/hormozi-reaction-v10.jpg', title: 'Un conseil business à commenter' },
  youtube: { Icon: SocialIcons.youtube, label: 'YouTube Shorts', url: 'youtube.com/shorts/…', image: '/creators/abdaal.webp', title: 'Des conseils pour commencer' },
  linkedin: { Icon: SocialIcons.linkedin, label: 'Post LinkedIn', url: 'linkedin.com/posts/…', image: '', title: 'Qui suivre en business ?' },
} as const

const SPY_SIGNALS = [
  { Icon: SocialIcons.instagram, label: 'Reel concurrent', url: 'instagram.com/reel/…', spike: '+380 % vues' },
  { Icon: SocialIcons.tiktok, label: 'Vidéo TikTok', url: 'tiktok.com/@…/video/…', spike: '214 K vues' },
  { Icon: SocialIcons.linkedin, label: 'Post LinkedIn', url: 'linkedin.com/posts/…', spike: 'Top 1 %' },
] as const

function SourcePreview({ kind }: { kind: string }) {
  if (kind === 'capture') {
    return (
      <div className={v.attachment} data-idea-source="capture">
        <div className={v.fileLabel}><Camera size={14}/><b>Capture d’écran</b><span>PNG</span></div>
        <img src="/demo/capture-entrepreneur-v18.webp" alt="Capture d’écran : citation sur la persévérance des entrepreneurs"/>
        <small>capture-écran.png · Image jointe</small>
      </div>
    )
  }
  if (kind === 'reel' || kind === 'youtube' || kind === 'linkedin') {
    const link = SOURCE_LINKS[kind]
    return (
      <div className={v.sourceLink} data-idea-source={kind}>
        <div className={v.linkHeading}><link.Icon/><b>{link.label}</b></div>
        <span className={v.url}>{link.url}</span>
        <div className={v.linkBody}>
          {link.image && <span className={v.thumbnail}><img src={link.image} alt=""/><Play size={13} fill="currentColor"/></span>}
          <b>{link.title}</b>
        </div>
      </div>
    )
  }
  if (kind === 'watch') {
    return (
      <div className={v.watch} data-idea-source="watch">
        <div className={v.watchHead}>
          <span className={v.radarOrb} aria-hidden="true"><i/></span>
          <b>Veille concurrents</b>
          <em className={v.liveBadge}>SCAN AUTO</em>
        </div>
        <div className={v.watchRows}>
          <i className={v.scanBeam} aria-hidden="true"/>
          {SPY_SIGNALS.map((row, idx) => (
            <div key={row.url} className={v.watchRow} style={{ '--spy-i': idx } as CSSProperties}>
              <row.Icon/>
              <div>
                <b>{row.label}</b>
                <small>{row.url}</small>
              </div>
              <strong className={v.spikeBadge}>{row.spike}</strong>
            </div>
          ))}
        </div>
      </div>
    )
  }
  return null
}

function Exchange({ index, progress, active, still }: { index: number; progress: MotionValue<number>; active: boolean; still: boolean }) {
  const item = EXAMPLES[index]
  const local = useTransform(progress, value => value * EXAMPLES.length - index)
  const outgoing = useTransform(local, [0, .10], [index === 0 ? 1 : .25, 1])
  const outgoingY = useTransform(local, [0, .10], [index === 0 ? 0 : 12, 0])
  const incoming = useTransform(local, [.12, .28], [0, 1])
  const incomingY = useTransform(local, [.12, .28], [12, 0])
  const isWatch = item.kind === 'watch'
  // The remaining 72% of each segment is a full reading hold. No timers and
  // no wheel/touch handlers: only the page's native scroll controls the story.
  return (
    <div className={scroll.exchange} data-idea-layer={index} aria-hidden={!still && !active}>
      {still && <h3 className={v.staticHeading}>{item.heading.join(' ')}</h3>}
      <small className={s.chatDay}>Aujourd’hui</small>
      <motion.div
        className={`${s.outgoing} ${isWatch ? v.watchOutgoing : ''}`}
        data-idea-outgoing
        style={still ? {} : { opacity: outgoing, y: outgoingY }}
      >
        {item.kind === 'voice' && (
          <div className={`${s.voice} ${v.voiceAnimated}`}>
            <span className={v.micBadge} aria-hidden="true"><Mic size={14}/></span>
            <span className={v.waveTrack} aria-hidden="true">
              {VOICE_BARS.map((height, i) => (
                <i
                  key={i}
                  style={{
                    height,
                    '--bar-delay': `${(i * -0.09).toFixed(2)}s`,
                    '--bar-dur': `${(0.92 + (i % 5) * 0.13).toFixed(2)}s`,
                  } as CSSProperties}
                />
              ))}
            </span>
            <b>0:18</b>
          </div>
        )}
        <SourcePreview kind={item.kind}/>
        {!isWatch && <p>{item.text}</p>}
        {!isWatch && <small>9:41 <CheckCheck size={12}/></small>}
      </motion.div>
      <motion.div className={s.incomingIdea} data-idea-reply style={still ? {} : { opacity: incoming, y: incomingY }}>
        <span><Check size={13}/>{isWatch ? 'Sujet viral détecté' : 'Ajouté à Empire'}</span>
        <p>{item.reply}</p>
        <small>Format proposé : {item.format}</small>
      </motion.div>
    </div>
  )
}

function SideSpyRadar() {
  return (
    <div className={v.sideSpyCard} aria-hidden="true">
      <div className={v.sideSpyRadar}>
        <span className={v.sideRadarSweep}/>
        <span className={`${v.sideBlip} ${v.blipA}`}/>
        <span className={`${v.sideBlip} ${v.blipB}`}/>
        <span className={`${v.sideBlip} ${v.blipC}`}/>
        <Eye size={16}/>
      </div>
      <div className={v.sideSpyCopy}>
        <b> Surveillance active · 24h/24</b>
        <span>Détection des pics de vues chez vos concurrents sur Instagram, TikTok et LinkedIn.</span>
      </div>
    </div>
  )
}

/** Seven scroll-driven examples, with 120svh per example and long reading holds.
 * Scrolling back restores the corresponding exchange; no click is required. */
export default function IdeaMessagesStory() {
  const root = useRef<HTMLElement>(null)
  const reduced = usePrefersReducedMotion()
  const still = !!reduced
  const { scrollYProgress } = useScroll({ target: root, offset: ['start start', 'end end'] })
  const [index, setIndex] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', value => setIndex(Math.min(EXAMPLES.length - 1, Math.max(0, Math.floor(value * EXAMPLES.length)))))
  const example = EXAMPLES[index]
  const [lead, emphasis] = still ? ['Ne demandez pas à ChatGPT d’avoir une personnalité,', 'partagez vos idées.'] : example.heading
  return (
    <section ref={root} id="formula-ideas" className={`${s.ideas} ${scroll.ideas} ${v.ideas}`} data-story="messages" data-scroll-discovery="ideas" data-static={still} aria-labelledby="ideas-title">
      <div className={scroll.sticky} data-scroll-stage>
        <header className={`${s.heading} ${scroll.heading} ${v.heading}`} data-ideas-heading={still ? 'overview' : example.kind}>
          {!still && (
            <div className={v.stepKicker} aria-hidden="true">
              <span className={v.stepNum}>0{index + 1} / 0{EXAMPLES.length}</span>
              <span className={v.stepTag}>{example.tag}</span>
            </div>
          )}
          <h2 id="ideas-title">
            {lead}<br/><em>{emphasis}</em>
          </h2>
          {!still && <p className={v.sideHint} aria-hidden="true">{example.hint}</p>}
          {!still && example.kind === 'watch' && <SideSpyRadar/>}
        </header>
        <div className={`${s.ideaPhone} ${scroll.ideaPhone}`}>
          <div className={s.phoneStatus} aria-hidden="true"><b>9:41</b><i/><span><Signal size={12}/><BatteryFull size={18}/></span></div>
          <header className={s.chatHeader}>
            <ChevronLeft size={20} aria-hidden="true"/>
            <span className={s.empireAvatar} aria-hidden="true">E</span>
            <div><b>Empire</b><small>Ton assistant contenu</small></div>
            <Video size={19} aria-hidden="true"/>
          </header>
          <div className={`${s.chatBody} ${scroll.chatBody}`} data-idea-example={index}>
            {EXAMPLES.map((item, i) => <Exchange key={item.kind} index={i} progress={scrollYProgress} active={index === i} still={still}/>)}
          </div>
          <div className={s.chatComposer} aria-hidden="true"><Plus size={18}/><span>Partage ta prochaine idée…</span><Send size={17}/></div>
        </div>
        {!still && (
          <div className={`${scroll.progress} ${v.sideProgress}`} aria-hidden="true">
            <span>Continue à scroller</span>
            <div><motion.i style={{ scaleX: scrollYProgress }}/></div>
          </div>
        )}
      </div>
    </section>
  )
}
