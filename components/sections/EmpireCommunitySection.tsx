'use client'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { ArrowDown, Bell, Check, CheckCheck, ChevronDown, Eye, Flame, Lightbulb, MessageCircle, Mic, MicOff, Monitor, Phone, Plus, Search, Send, Smile, Users, Video } from 'lucide-react'
import s from './EmpireCommunity.module.css'

// Communauté WhatsApp Empire : les échanges du groupe défilent au scroll,
// puis basculent vers le live hebdomadaire avec Kevin.
const KEVIN = '/founders/kevin.jpg'
const MEMBERS = [
  ['Maya', 'Consultante marketing', '#53bdeb'],
  ['Karim', 'Consultant B2B', '#34d399'],
  ['Nina', 'Experte en viralité', '#fbbf24'],
  ['Thomas', 'Entrepreneur', '#c084fc'],
] as const

// person 4 = Kevin
const MESSAGES = [
  { person: 0, time: '10:14', text: 'Ce post a fait 1 M de vues. Vous devriez tester ce format 👀', detail: 'Qui a déjà essayé une tier list dans sa niche ?', reactions: '🔥 8   🙌 5' },
  { person: 1, time: '10:16', text: 'J’ai utilisé Empire pour décliner cette vidéo. Ça m’a ramené 10 leads.', detail: 'Vous gardez la même accroche sur LinkedIn ?', reactions: '🎉 12   👏 6' },
  { person: 2, time: '10:19', text: 'Garde le même angle, mais adapte l’accroche au réseau.', detail: 'Sur LinkedIn, pars du problème de ton client. En vidéo, montre le résultat dès la première seconde.', reactions: '💡 9   ✅ 4' },
  { person: 3, time: '10:22', text: 'Quelqu’un a testé le clonage à partir d’un Reel ?', detail: 'J’aimerais reprendre un format viral avec mon visage et ma voix.', reactions: '👀 7' },
  { person: 4, time: '10:24', text: 'Oui, je vous montre tout le parcours pendant le live.', detail: 'Envoyez aussi les posts que vous voulez retravailler ici : on regarde vos comptes ensemble.', reactions: '🙌 11' },
  { person: 2, time: '10:27', text: 'Un conseil avant de republier : regardez aussi la rétention et les clics.', detail: 'Les vues attirent l’attention. Les bons sujets font venir les bonnes personnes.', reactions: '✅ 8' },
]

function Member({ index, small = false }: { index: number; small?: boolean }) {
  return (
    <span
      className={`${s.member} ${small ? s.memberSmall ?? '' : ''}`}
      role="img"
      aria-label={`Profil illustratif : ${MEMBERS[index][0]}`}
      style={{
        backgroundImage: 'url(/community/membres-demo-v9.webp)',
        backgroundSize: '200% 200%',
        backgroundPosition: `${(index % 2) * 100}% ${Math.floor(index / 2) * 100}%`,
      }}
    />
  )
}

function WhatsAppLogo({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="WhatsApp">
      <circle cx="12" cy="12" r="11" fill="#25D366" />
      <path
        fill="#fff"
        d="M16.6 14.2c-.25-.13-1.48-.73-1.7-.81-.23-.09-.4-.13-.57.12-.17.26-.65.82-.8.99-.14.17-.29.19-.54.06-.25-.12-1.06-.39-2.02-1.25-.75-.67-1.25-1.49-1.4-1.74-.15-.26-.02-.39.11-.52.11-.11.25-.29.38-.44.12-.15.17-.25.25-.42.08-.17.04-.32-.02-.45-.06-.12-.57-1.37-.78-1.88-.2-.49-.41-.42-.57-.43h-.48c-.17 0-.45.06-.68.32-.23.26-.89.87-.89 2.12s.91 2.46 1.04 2.63c.13.17 1.79 2.74 4.34 3.84.61.26 1.08.42 1.45.54.61.19 1.16.16 1.6.1.49-.07 1.48-.6 1.69-1.19.21-.58.21-1.08.15-1.19-.06-.1-.23-.17-.48-.3Z"
      />
      <path
        stroke="#fff"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 5.4a6.5 6.5 0 0 0-5.64 9.74L5.5 18.5l3.47-.84A6.5 6.5 0 1 0 12 5.4Z"
      />
    </svg>
  )
}

function ThreadMessage({ p, index, reduced }: { p: MotionValue<number>; index: number; reduced: boolean }) {
  const m = MESSAGES[index]
  const kevin = m.person === 4
  const range = [0.015 + 0.065 * index, 0.045 + 0.065 * index]
  const opacity = useTransform(p, range, [0, 1])
  const y = useTransform(p, range, [20, 0])
  return (
    <motion.article
      className={`${s.threadMessage} ${kevin ? s.threadMessageHost : ''}`}
      style={reduced ? { opacity: 1, y: 0 } : { opacity, y }}
    >
      <div className={s.messageAvatar}>{kevin ? <img src={KEVIN} alt="Kevin Dufraisse" /> : <Member index={m.person} />}</div>
      <div className={`${s.messageBubble} ${kevin ? s.hostBubble : ''}`}>
        <header>
          <b style={{ color: kevin ? '#dafc68' : MEMBERS[m.person][2] }}>
            {kevin ? 'Kevin Dufraisse' : MEMBERS[m.person][0]}
          </b>
          <small>{kevin ? 'Fondateur · Empire' : MEMBERS[m.person][1]}</small>
          {m.person === 2 && <span>Conseil expert</span>}
        </header>
        <p>{m.text}</p>
        <p>{m.detail}</p>
        {index === 0 && (
          <div className={s.sharedPost}>
            <img src="/formats/tierlist.webp" alt="Exemple de Reel partagé dans le groupe WhatsApp" />
            <span>
              <b>La tier list qui ouvre la discussion</b>
              <small>Format partagé dans le groupe</small>
              <i><Eye size={12} />1 M de vues · exemple</i>
            </span>
          </div>
        )}
        <div className={s.messageFooter}>
          <span className={s.messageReactions}>{m.reactions}</span>
          <span className={s.messageTime}>{m.time} <CheckCheck size={12} /></span>
        </div>
      </div>
    </motion.article>
  )
}

export default function EmpireCommunitySection() {
  const section = useRef<HTMLElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const reduced = !!usePrefersReducedMotion()
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const progress = useMotionValue(0)
  const overflow = useMotionValue(0)
  const [forced, setForced] = useState<number | null>(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    progress.set(forced !== null ? forced : reduced ? 0.25 : scrollYProgress.get())
  }, [forced, reduced, progress, scrollYProgress])
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (reduced) return
    setForced(null)
    progress.set(v)
  })
  useMotionValueEvent(progress, 'change', (v) => setLive(v >= 0.63))
  useEffect(() => {
    const measure = () => overflow.set(Math.max(0, (track.current?.scrollHeight || 0) - (viewport.current?.clientHeight || 0) + 15))
    const ro = new ResizeObserver(measure)
    if (track.current) ro.observe(track.current)
    if (viewport.current) ro.observe(viewport.current)
    measure()
    return () => ro.disconnect()
  }, [overflow])

  const trackY = useTransform([progress, overflow], ([p, o]) => -Math.max(0, Math.min(1, (Number(p) - 0.14) / 0.39)) * Number(o))
  const messagesOpacity = useTransform(progress, [0.57, 0.625], [1, 0])
  const liveOpacity = useTransform(progress, [0.63, 0.68], [0, 1])
  const liveScale = useTransform(progress, [0.63, 0.7], [0.96, 1])

  return (
    <section className={`${s.section} ${reduced ? s.reduced : ''}`} id="empire-community" ref={section}>
      <div data-viewport-stage className={s.communitySticky}>
        <div className={s.wrap}>
          <header className={s.heading}>
            <div>
              <h2>
                {live ? 'Vos comptes. Vos questions.' : 'Posez vos questions.'}
                <br />
                <em>{live ? 'Notre live hebdomadaire.' : 'Sur le groupe WhatsApp.'}</em>
              </h2>
              <p>{live
                ? 'Chaque semaine, posez vos questions en direct et échangez avec nos experts sur vos contenus et votre stratégie.'
                : 'Échangez chaque jour sur WhatsApp avec nos experts et faites analyser vos contenus lors du live hebdomadaire.'}</p>
            </div>
            <a className={s.hostCredit} href="/community/kevin-favikon.webp" target="_blank" rel="noreferrer" aria-label="Voir le classement Favikon de Kevin Dufraisse">
              <img src="/community/kevin-favikon.webp" alt="Kevin Dufraisse classé numéro 1 Growth et Lead Generation France par Favikon, février 2025" />
              <span>
                <b>Avec Kevin Dufraisse</b>
                <strong>N° 1 Growth &amp; Lead Gen France</strong>
                <small>Favikon · février 2025</small>
                <em>Voir le classement ↗</em>
              </span>
            </a>
          </header>

          <div className={s.whatsapp}>
            <div className={s.waTop}>
              <WhatsAppLogo size={20} />
              <b>WhatsApp · Communauté Empire</b>
              <span><Search size={12} />Rechercher dans le groupe WhatsApp</span>
              <img src={KEVIN} alt="Kevin Dufraisse" />
            </div>
            <div className={s.waBody}>
              <aside className={s.sidebar}>
                <h3>Communauté Empire <ChevronDown size={13} /></h3>
                <span className={s.sidebarIntro}><Users size={13} />Créateurs, consultants &amp; entrepreneurs</span>
                <small>GROUPES WHATSAPP</small>
                <div><span className={s.groupIcon}><Bell size={11} /></span>Annonces &amp; replays</div>
                <div className={live ? '' : s.selectedChannel}>
                  <span className={s.groupIcon}><Flame size={11} /></span>
                  <span>Retours contenus</span>
                  <i>4</i>
                </div>
                <div><span className={s.groupIcon}><Lightbulb size={11} /></span>Hooks &amp; formats viraux</div>
                <div><span className={s.groupIcon}><MessageCircle size={11} /></span>Questions &amp; entraide</div>
                <div className={live ? s.selectedChannel : ''}>
                  <span className={s.groupIcon}><Video size={11} /></span>
                  <span>Live du lundi · 14 h</span>
                  {live && <i>LIVE</i>}
                </div>
                <small>CHAQUE SEMAINE</small>
                <div className={s.liveInChannel}>
                  <Video size={13} />
                  <span>Analyse de vos comptes<small>En direct avec Kevin Dufraisse</small></span>
                </div>
                <div className={s.memberStack}>
                  <img src={KEVIN} alt="" />
                  {[0, 1, 2, 3].map((i) => <Member key={i} index={i} small />)}
                </div>
                <p className={s.sidebarBottom}>Accès direct sur WhatsApp.<br />Un live chaque semaine.</p>
              </aside>

              <div className={s.channel}>
                <header>
                  <div className={s.channelHeadLeft}>
                    <span className={s.channelBadge}>{live ? <Video size={13} /> : <WhatsAppLogo size={16} />}</span>
                    <div>
                      <b>{live ? 'Live hebdo · Analyse de vos comptes' : 'Retours sur vos contenus'}</b>
                      <small>Kevin, Maya, Karim, Nina, Thomas et les membres Empire</small>
                    </div>
                  </div>
                  <div className={s.channelHeadRight}>
                    <span className={s.exampleLabel}>Illustration · groupe WhatsApp &amp; live</span>
                    <span className={s.headerIcons} aria-hidden="true"><Video size={14} /><Phone size={13} /></span>
                  </div>
                </header>
                <div className={s.channelStage}>
                  <motion.div className={s.messagesPane} style={{ opacity: messagesOpacity }} aria-hidden={live}>
                    <div ref={viewport} className={s.messagesViewport}>
                      <motion.div ref={track} className={s.messagesTrack} style={reduced ? { y: 0 } : { y: trackY }}>
                        <div className={s.chatDay}><span>Aujourd’hui · Groupe WhatsApp Empire</span></div>
                        {MESSAGES.map((_, i) => <ThreadMessage key={i} p={progress} index={i} reduced={reduced} />)}
                      </motion.div>
                    </div>
                    <div className={s.composer}>
                      <Plus size={15} />
                      <Smile size={15} />
                      <span className={s.composerInput}>Écrire un message dans le groupe WhatsApp…</span>
                      <span className={s.sendBtn}><Send size={12} /></span>
                    </div>
                  </motion.div>

                  <motion.div className={s.livePane} style={{ opacity: liveOpacity, scale: liveScale }} aria-hidden={!live}>
                    <div className={s.channelMessage}>
                      <img src={KEVIN} alt="" />
                      <div>
                        <b>Kevin Dufraisse <span>Lien envoyé sur WhatsApp</span></b>
                        <p>On est en direct ! Envoyez vos comptes et vos posts dans le groupe, on les analyse ensemble.</p>
                      </div>
                      <small>14:00 <CheckCheck size={11} /></small>
                    </div>
                    <div className={s.huddle}>
                      <div className={s.huddleTitle}>
                        <span className={s.liveDot} />
                        <b>En live avec Kevin Dufraisse</b>
                        <span>CHAQUE SEMAINE</span>
                      </div>
                      <div className={s.callGrid}>
                        <div className={s.hostVideo}>
                          <img src="/legende/kevin-interview.jpg" alt="Kevin Dufraisse en live avec la communauté Empire" />
                          <span><Mic size={12} /><b>Kevin Dufraisse</b><small>Viralité &amp; personal branding</small></span>
                        </div>
                        <div className={s.guestVideos}>
                          {MEMBERS.map(([name, role], i) => (
                            <div key={name}>
                              <Member index={i} />
                              <span><b>{name}<small>{role}</small></b><MicOff size={10} /></span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className={s.callControls}>
                        <span><Mic /></span>
                        <span><Video /></span>
                        <span><Monitor /></span>
                        <span><Smile /></span>
                        <span className={s.hangup}><Phone /></span>
                      </div>
                    </div>
                    <div className={s.liveQuestion}>
                      <MessageCircle size={14} />
                      <span><b>Message WhatsApp de Maya</b>« Quelle accroche vous testeriez sur mon prochain Reel ? »</span>
                    </div>
                    <div className={s.replay}><Check size={13} /><span>Le replay et les retours sont partagés directement sur WhatsApp.</span></div>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>

          <div className={s.communityFooter}>
            <div className={s.communitySteps}>
              <button type="button" onClick={() => setForced(0.45)} aria-pressed={!live}>01 · Le groupe WhatsApp</button>
              <button type="button" onClick={() => setForced(0.88)} aria-pressed={live}>02 · Le live hebdo</button>
            </div>
            <span><ArrowDown size={11} />Continuez à scroller</span>
          </div>
          <p className={s.ambition}>Notre ambition : réunir la plus grande communauté francophone d’experts en création de contenu.</p>
        </div>
      </div>
    </section>
  )
}
