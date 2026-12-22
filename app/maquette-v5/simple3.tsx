'use client'

/**
 * MAQUETTE V5 : les scènes « Abonnés en clients », en fil rouge.
 * Bienvenue, vente automatique, commentaire vers message privé, newsletter, lien suivi : un seul décor qui se transforme.
 * La photo du shooting devient un post, puis la newsletter, puis un post LinkedIn qui encaisse.
 * Chaque scène démarre sur l'image de fin de la précédente (ShotsFrame → WelcomeEndFrame → SalesEndFrame → KeywordEndFrame → MailEndFrame → LinkEndFrame).
 */

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, type TargetAndTransition, type Transition, useReducedMotion } from 'framer-motion'
import { ArrowRight, Bookmark, CalendarCheck, Check, CircleDot, FileText, Film, Heart, Layers, Mail, MessageCircle, MousePointerClick, Repeat, Send, UserCheck, Users } from 'lucide-react'
import { Avatar, card, ease, useAfter, useSteps, type SceneProps } from './phone'
import { NetDot } from './scenes2'
import { Boom, Flash, SHOTS3 } from './chain'
import { MeMedia } from './mine'
import { captionedPosts, shortCaption, slugOf, useProfile, type Profile } from './profile'

import { Gesture } from './gesture'
const ME = '/maquette-v5/shoot-studio.jpg'
const SUB = '/maquette-v5/mail/substack.png'

function useMe() {
  const profile: Profile | null = useProfile()
  const top = profile ? captionedPosts(profile.posts)[0] ?? null : null
  return {
    profile,
    name: profile?.name || 'Toi',
    handle: profile?.handle || 'toi',
    photo: profile?.photo ?? null,
    caption: (max: number) => (top ? shortCaption(top.caption, max) : ''),
  }
}

/* ------------------------------------------------------------------ */
/* Outils du décor                                                     */
/* ------------------------------------------------------------------ */

const SPRING = { type: 'spring', stiffness: 170, damping: 22 } as const
const POP = { type: 'spring', stiffness: 320, damping: 18 } as const
const fr = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')

type Off = { x?: number; y?: number; scale?: number; rotate?: number }
/** Un élément toujours monté : visible ou caché selon l'étape. Jamais d'animation au montage (image de passage). */
function vis(on: boolean, delay = 0, off: Off = { y: 16 }, outDelay = 0): { initial: false; animate: TargetAndTransition; transition: Transition } {
  return {
    initial: false,
    animate: on ? { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 } : { opacity: 0, ...off },
    transition: on ? { ...POP, delay } : { duration: 0.35, ease, delay: outDelay },
  }
}

type Geo = { left: number; top: number; width: number; height: number; borderRadius: number; opacity: number }
const g = (left: number, top: number, width: number, height: number, borderRadius = 16, opacity = 1): Geo => ({ left, top, width, height, borderRadius, opacity })
/** La dernière valeur dont l'étape est atteinte. */
function pick<T>(p: number, table: [number, T][]): T {
  let v = table[0][1]
  for (const [k, x] of table) if (p >= k) v = x
  return v
}

/** Un nombre qui file de `from` à `to` quand `run` est vrai ; sinon il affiche `to`, immobile. */
function Num({ to, from = 0, run, ms = 1400, delay = 0 }: { to: number; from?: number; run: boolean; ms?: number; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const still = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!run || still) { el.textContent = fr(to); return }
    let raf = 0
    el.textContent = fr(from)
    const t = setTimeout(() => {
      const t0 = performance.now()
      const tick = (now: number) => {
        const q = Math.min(1, (now - t0) / ms)
        const next = fr(Math.round(from + (to - from) * (1 - Math.pow(1 - q, 3))))
        if (el.textContent !== next) el.textContent = next
        if (q < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => { clearTimeout(t); cancelAnimationFrame(raf) }
  }, [run, to, from, ms, delay, still])
  return <span ref={ref}>{fr(run ? from : to)}</span>
}

/** Un texte qui se tape (`run`), déjà écrit (`full`) ou vide (`none`). */
function TypeOn({ text, mode, speed = 18, delay = 0 }: { text: string; mode: 'none' | 'run' | 'full'; speed?: number; delay?: number }) {
  const [n, setN] = useState(mode === 'run' ? 0 : text.length)
  useEffect(() => {
    if (mode !== 'run') { setN(mode === 'full' ? text.length : 0); return }
    setN(0)
    let i = 0
    let iv: ReturnType<typeof setInterval>
    const t = setTimeout(() => { iv = setInterval(() => { i += 1; setN(i); if (i >= text.length) clearInterval(iv) }, speed) }, delay)
    return () => { clearTimeout(t); clearInterval(iv) }
  }, [mode, text, speed, delay])
  if (mode === 'none') return null
  return <>{text.slice(0, n)}{n < text.length && <span className="ml-px inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-current" />}</>
}

/* ------------------------------------------------------------------ */
/* Le décor commun                                                     */
/* ------------------------------------------------------------------ */

/** Les étapes globales : chaque scène occupe 4 étapes, et sa première est la dernière de la précédente. */
const P_WELCOME = 0
const P_SALES = 3
const P_KEYWORD = 6
const P_MAIL = 9
const P_LINK = 12
const P_END = 15

const HELLO = 'Merci de me suivre, Marie ! Tu cherches des idées ou tu as un projet en tête ?'
const PEOPLE5 = [
  { who: 'Marie G.', av: 'marie', when: 'Mardi · 10:00' },
  { who: 'Théo B.', av: 'theo', when: 'Mardi · 14:30' },
  { who: 'Inès R.', av: 'ines', when: 'Mercredi · 9:30' },
  { who: 'Paul D.', av: 'paul', when: 'Jeudi · 16:00' },
  { who: 'Léa M.', av: 'lea', when: 'Vendredi · 11:00' },
]
const WEEKS = ['S1', 'S2', 'S3', 'S4']
const SALES_POSTS = [
  { kind: 'Carrousel', Icon: Layers },
  { kind: 'Reel', Icon: Film },
  { kind: 'Story', Icon: CircleDot },
]
const LEADS = [
  { n: 'marie', who: 'marie.guibaud', mail: 'marie@studio-g.fr' },
  { n: 'Théo', who: 'theo.bernard', mail: 'theo.b@gmail.com' },
  { n: 'Inès', who: 'ines.rk', mail: 'ines@atelier-r.fr' },
  { n: 'Paul', who: 'paul.dmn', mail: 'paul.d@outlook.fr' },
]
const CURVE = 'M0 62 C24 61 44 57 64 52 S104 46 124 38 S170 22 196 14 S226 6 238 4'

const PHOTO: [number, Geo][] = [
  [0, g(12, 56, 262, 200)],
  [1, g(12, 100, 262, 296)],
  [2, g(12, 44, 262, 150)],
  [4, g(12, 44, 262, 196)],
  [10, g(16, 86, 254, 150, 12)],
  [13, g(22, 100, 242, 170, 10)],
  [14, g(22, 416, 242, 170, 10)],
  [15, g(22, 416, 242, 170, 10, 0.25)],
]
const LINKEDIN: [number, Geo][] = [
  [0, g(10, 100, 266, 366, 16, 0)],
  [13, g(10, 44, 266, 366, 16)],
  [14, g(10, 360, 266, 366, 16)],
  [15, g(10, 360, 266, 366, 16, 0.25)],
]
const BG: [number, string][] = [[0, '#f4f4f0'], [10, '#ffffff'], [13, '#f3f2ef'], [15, '#0b0b0c']]

/**
 * Tout le décor des cinq scènes, à l'étape globale `p`. Ce qui est déjà là au montage ne bouge pas :
 * seule l'arrivée à une étape suivante anime. `still` : image de passage, rien ne s'anime.
 */
function Stage({ p, still = false }: { p: number; still?: boolean }) {
  const base = useRef(p).current
  const live = (k: number) => !still && k > base
  const typ = (k: number) => (p < k ? 'none' : p === k && live(k) ? 'run' : 'full') as 'none' | 'run' | 'full'
  const me = useMe()
  const title = me.caption(56) || 'LEGO ne vend pas des briques'
  const postText = me.caption(110) || '99 % de mes nouveaux abonnés me répondent, avec un seul message automatique.'
  const link = `graab.me/${me.profile ? slugOf(me.profile.handle) : 'rdv'}`

  const boomFollow = useAfter(p === 1 && live(1), 410)
  const boomLead = useAfter(p === 3 && live(3), 1400)
  const boomSales = useAfter(p === 6 && live(6), 1300)
  const boomWord = useAfter(p === 7 && live(7), 900)
  const boomDm = useAfter(p === 9 && live(9), 300)
  const boomRdv = useAfter(p === 12 && live(12), 700)
  const boomCash = useAfter(p === 15 && live(15), 1700)
  const flashCash = useAfter(p === 15 && live(15), 250)

  const photo = pick(p, PHOTO)
  const li = pick(p, LINKEDIN)
  const salesOn = p >= 4 && p <= 6
  const wordOn = p >= 7 && p <= 9

  return (
    <motion.div initial={false} animate={{ backgroundColor: pick(p, BG) }} transition={{ duration: 0.7, ease }} className="absolute inset-0 overflow-hidden">
      {!still && p === 1 && <><span className="absolute right-4 top-[437px] rounded-full bg-[#111] px-3 py-2 text-xs font-bold text-white">Écrire en privé</span><Gesture agent="nadia" x={218} y={451} at={1.14} left/></>}
      {!still && p === 4 && <Gesture agent="sarah" x={85} y={300} at={1.35} label="Planifier"/>}
      {!still && p === 5 && <Gesture agent="marie" x={173} y={358} at={.95} left label="Chaque semaine"/>}
      {!still && p === 7 && <Gesture agent="nadia" x={115} y={292} at={1.95} label="Message privé"/>}
      {!still && p === 8 && <Gesture agent="nadia" x={201} y={478} at={3.23} left label="Envoyer"/>}
      {!still && p === 13 && <Gesture agent="hugo" x={169} y={357} at={2.08} left/>}
      {p<=1 && <>
      {/* Les deux autres images du shooting tombent : il n'en reste qu'une, qui devient le post. */}
      {SHOTS3.slice(1).map((src, i) => (
        <motion.div key={src} {...vis(p === 0, 0, { y: 380, rotate: i ? 14 : -14 }, i * 0.08)} style={{ left: 12 + i * 135, top: 264 }} className="absolute h-[190px] w-[127px] overflow-hidden rounded-2xl bg-neutral-200">
          <img src={src} alt="" style={{ objectPosition: '50% 22%' }} className="h-full w-full object-cover" />
        </motion.div>
      ))}

      </>}
      {p>=11 && <>
      {/* Le post LinkedIn, sous la photo */}
      <motion.div initial={false} animate={li} transition={SPRING} className={`absolute overflow-hidden ${card}`}>
        <div className="absolute inset-x-3 top-3 flex items-center gap-2.5"><Avatar name="toi" src={me.photo} fallback={ME} size={34} /><p className="min-w-0 truncate text-[12.5px] font-semibold">{me.name}</p><span className="ml-auto"><NetDot n="linkedin" size={22} /></span></div>
        <p className="absolute inset-x-3 top-[236px] line-clamp-3 text-[13px] leading-snug">{postText}</p>
        <p className="absolute inset-x-3 top-[300px] flex h-[22px] items-center gap-2 text-[14px] font-semibold text-[#0a66c2]">
          {/* Sur LinkedIn, le lien va en premier commentaire : dans le post, il coupe la portée. */}
          <span className="shrink-0 rounded-md bg-neutral-100 px-1.5 py-0.5 text-[9.5px] font-semibold text-neutral-500">Commentaire</span>
          <span className="truncate"><TypeOn text={link} mode={typ(13)} speed={35} delay={600} /></span>
          <motion.span {...vis(p >= 13, 1.5, { scale: 0.4 })} className="rounded-full bg-[#dafc68] px-1.5 py-0.5 text-[9.5px] font-bold text-black">suivi</motion.span>
        </p>
        <div className="absolute inset-x-3 top-[334px] flex items-center text-[11px] text-neutral-500">
          <span>128 réactions</span>
          <motion.span {...vis(p >= 14, 0.1, { y: 6 })} className="ml-auto flex items-center gap-1 font-semibold text-black"><MousePointerClick size={12} /> <Num to={p >= 14 ? 37 : 0} run={p === 14 && live(14)} ms={2400} delay={200} /> clics</motion.span>
        </div>
      </motion.div>

      </>}
      {/* La photo qui voyage d'une scène à l'autre */}
      <motion.div initial={false} animate={photo} transition={SPRING} className="absolute overflow-hidden bg-neutral-200">
        <MeMedia image i={0} poster={SHOTS3[0]} pos="50% 22%" />
        {/* Kevin, 22 décembre 2026 : « je comprends pas la photo » sur le message de bienvenue. On dit ce que c'est. */}
        <motion.span {...vis(p === 1, 0.6, { y: 8 })} className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur"><NetDot n="instagram" size={14}/> Ton post Instagram</motion.span>
        <motion.div {...vis(wordOn, 0.3, {})} className="absolute inset-x-0 bottom-0 h-28" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent)' }} />
        {/* Vente : un carrousel typographique, lisible d'un coup d'œil */}
        <motion.div {...vis(salesOn, 0.25, {})} className="absolute inset-0 flex flex-col bg-[#111] px-4 pb-3 pt-3 text-white">
          <motion.div key={Math.min(p,6)} initial={still ? false : {x:250}} animate={{x:0}} transition={{duration:.44,ease}} className="absolute inset-0 overflow-hidden">
            <img src={SHOTS3[p-4] || ME} alt="" className="absolute right-0 h-full w-[62%] object-cover"/>
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent"/>
            <span className="absolute right-3 top-3 rounded-full bg-black/70 px-2 py-1 text-[11px] font-bold">{Math.max(1,Math.min(p-3,3))} / 3</span>
            <p className="absolute left-4 top-12 w-[158px] text-[24px] font-black leading-[1.04] tracking-tight">{p===4?'Deux places ce mois-ci.':p===5?'On prépare tes 30 prochains posts.':'Parlons de ton projet.'}</p>
            <p className="absolute bottom-4 left-4 flex items-center gap-1 text-xs font-bold text-empire">{p===6?'Réserver un appel':'Mon accompagnement'} <ArrowRight size={14}/></p>
          </motion.div>
        </motion.div>
        <motion.p {...vis(wordOn, 0.3, { y: 12 })} className="absolute inset-x-3 bottom-3 text-[17px] font-black leading-[1.05] tracking-tight text-white">Commente PROMPT, je t’envoie mon prompt.</motion.p>
        <motion.div {...vis(p === 6, 0.2, { y: -10 })} className="absolute left-2.5 top-2.5">
          <Boom on={boomSales} className="rounded-full">
            <span className="flex items-center gap-1.5 rounded-full bg-[#dafc68] px-2.5 py-1 text-[11.5px] font-bold text-black shadow-lg"><CalendarCheck size={13} /> <Num to={p >= 6 ? 3 : 0} run={p === 6 && live(6)} ms={1500} delay={300} /> démos réservées</span>
          </Boom>
        </motion.div>
        <motion.div {...vis(p >= 8 && p <= 9, 0.2, { y: -10 })} className="absolute left-2.5 top-2.5">
          <Boom on={boomDm} className="rounded-full">
            <span className="flex items-center gap-1.5 rounded-full bg-[#dafc68] px-2.5 py-1 text-[11.5px] font-bold tabular-nums text-black shadow-lg"><Send size={12} /> <Num to={p >= 8 ? 214 : 0} run={p === 8 && live(8)} ms={2200} delay={300} /> DM envoyés</span>
          </Boom>
        </motion.div>
      </motion.div>

      {p<=4 && <>
      {/* Bienvenue : la photo est publiée */}
      <motion.div {...vis(p === 1, 0.35, { y: -10 })} className="absolute inset-x-3 top-[56px] flex h-8 items-center gap-2.5">
        <Avatar name="toi" src={me.photo} fallback={ME} size={32} />
        <div className="min-w-0"><p className="truncate text-[12.5px] font-semibold leading-tight">{me.handle}</p><p className="text-[10px] text-neutral-500">à l’instant</p></div>
        <span className="ml-auto flex items-center gap-1 rounded-full bg-[#111] px-2 py-1 text-[10px] font-semibold text-white"><Check size={11} className="text-empire" /> Publié</span>
      </motion.div>
      <motion.div {...vis(p === 1, 0.5, { y: 10 })} className="absolute inset-x-3 top-[408px]">
        <div className="flex items-center gap-3.5"><Heart size={20} className="fill-[#ff3040] text-[#ff3040]" /><MessageCircle size={20} /><Send size={19} /><Bookmark size={19} className="ml-auto" /></div>
        <p className="mt-2 text-[12.5px] font-semibold tabular-nums"><Num to={p >= 1 ? 1248 : 0} from={310} run={p === 1 && live(1)} ms={2000} delay={500} /> J’aime</p>
      </motion.div>

      {/* Bienvenue : le message part tout seul */}
      <motion.div {...vis(p >= 2 && p <= 3, 0.1, { y: 420 }, 0)} className="absolute left-3 top-[204px] h-[384px] w-[262px]">
        <div className="flex h-full flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_12px_30px_rgba(0,0,0,0.12)] ring-1 ring-black/5">
          <div className="flex items-center gap-2 border-b border-neutral-100 px-3 py-2.5"><Avatar name="marie" size={28} /><div><p className="text-[12.5px] font-semibold leading-none">marie.guibaud</p><p className="mt-0.5 text-[10px] text-neutral-500">Nouvelle abonnée Instagram</p></div></div>
          <div className="flex flex-1 flex-col gap-2 p-3">
            <motion.div {...vis(p >= 2, 0.45, { y: 12, scale: 0.9 })} className="ml-auto max-w-[88%] origin-bottom-right rounded-[20px] rounded-br-md bg-[#3797f0] px-3.5 py-2.5 text-[12.5px] leading-snug text-white"><TypeOn text={HELLO} mode={typ(2)} speed={32} delay={240} /></motion.div>
            <motion.p {...vis(p >= 3, 0.05, { y: 6 })} className="flex items-center justify-end gap-1 text-[10px] text-neutral-400"><Check size={11} /> {me.profile ? `Envoyé depuis @${me.handle} par Empire` : 'Envoyé par Empire'}</motion.p>
            <motion.div {...vis(p >= 3, 0.5, { x: -40 })} className="max-w-[80%] rounded-[20px] rounded-bl-md bg-[#efefef] px-3.5 py-2.5 text-[12.5px] leading-snug">Un projet, je lance mon cabinet en janvier</motion.div>
            <motion.div {...vis(p >= 3, 1.1, { scale: 0.5 })} className="mt-1 self-start">
              <Boom on={boomLead} className="rounded-full">
                <span className="flex items-center gap-1.5 rounded-full bg-[#dafc68] px-3 py-1.5 text-[11.5px] font-bold text-black"><Check size={13} strokeWidth={3} /> Prospect ajouté à Empire</span>
              </Boom>
            </motion.div>
          </div>
        </div>
      </motion.div>

      </>}
      {p>=3 && p<=7 && <>
      {/* Vente : les posts de vente remplissent la semaine 1, puis tout le mois se remplit tout seul, puis les démos tombent */}
      <motion.div {...vis(salesOn, 0.35, p > 6 ? { x: -320 } : { y: 30 })} className={`${card} absolute left-3 top-[252px] w-[262px] overflow-hidden`}>
        <div className="flex h-9 items-center gap-2 border-b border-neutral-100 px-3">
          <CalendarCheck size={14} />
          <p className="whitespace-nowrap text-[12.5px] font-bold">Ce mois-ci</p>
          <motion.span {...vis(p >= 5, 0.15, { scale: 0.5 })} className="ml-auto flex items-center gap-1 rounded-full bg-[#dafc68] px-2 py-0.5 text-[10px] font-bold text-black"><Repeat size={11} /> Chaque semaine</motion.span>
        </div>
        <div className="flex flex-col gap-1 p-2">
          {WEEKS.map((w, wi) => {
            const on = wi === 0 ? p >= 4 : p >= 5
            const fly = wi === 0 ? p === 4 && live(4) : p === 5 && live(5)
            return (
              <div key={w} className="flex h-[21px] items-center gap-1.5 rounded-md bg-[#f4f4f0] px-1.5">
                <span className="w-4 text-[9.5px] font-bold text-neutral-500">{w}</span>
                {on && SALES_POSTS.map((x, i) => (
                  <motion.span
                    key={x.kind}
                    initial={fly ? { opacity: 0, y: -24, scale: 0.5 } : false}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ ...POP, delay: wi === 0 ? 0.5 + i * 0.4 : 0.25 + (wi - 1) * 0.45 + i * 0.1 }}
                    className="flex h-[15px] shrink-0 items-center gap-0.5 rounded bg-[#111] px-1 text-[8.5px] font-bold text-white"
                  >
                    <x.Icon size={9} /> {x.kind}
                  </motion.span>
                ))}
                {on && (
                  <motion.span initial={fly ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: wi === 0 ? 1.8 : 0.5 + (wi - 1) * 0.45 }} className="ml-auto flex -space-x-1">
                    {(['instagram', 'linkedin', 'tiktok'] as const).map((n) => <span key={n} className="rounded-full ring-1 ring-[#f4f4f0]"><NetDot n={n} size={11} /></span>)}
                  </motion.span>
                )}
              </div>
            )
          })}
        </div>
      </motion.div>
      {PEOPLE5.slice(0, 3).map((b, i) => (
        <motion.div key={b.who} {...vis(p === 6, 0.35 + i * 0.4, p > 6 ? { x: 320 } : { y: -50, scale: 0.92 }, i * 0.06)} style={{ top: 392 + i * 58 }} className={`${card} absolute left-3 flex h-[50px] w-[262px] items-center gap-2.5 px-3`}>
          <Avatar name={b.av} size={32} />
          <div className="min-w-0"><p className="text-[13px] font-semibold leading-tight">Démo réservée</p><p className="truncate text-[11px] text-neutral-500">{b.who} · {b.when}</p></div>
          <span className="ml-auto flex h-[18px] w-[18px] items-center justify-center rounded-full bg-empire"><Check size={11} strokeWidth={3} /></span>
        </motion.div>
      ))}

      </>}
      {p>=6 && p<=10 && <>
      {/* Mot-clé : le commentaire, puis les messages en rafale */}
      <motion.div {...vis(wordOn, 0.35, p > 9 ? { y: -30, scale: 0.9 } : { y: 30 })} className={`${card} absolute left-3 top-[252px] flex h-16 w-[262px] items-center gap-2.5 px-3`}>
        <Avatar name="marie" size={34} />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold">marie.guibaud <span className="font-normal text-neutral-400">à l’instant</span></p>
          <Boom on={boomWord} className="mt-0.5 w-fit rounded-md">
            <motion.span initial={false} animate={{ backgroundColor: p > 7 || (p === 7 && (!live(7) || boomWord)) ? 'rgba(218,252,104,1)' : 'rgba(218,252,104,0)' }} className="block rounded-md px-1 text-[19px] font-black tracking-tight">PROMPT</motion.span>
          </Boom>
        </div>
        <Heart size={13} className="ml-auto text-neutral-400" />
      </motion.div>
      {/* Mot-clé : le message privé vérifie l'abonnement, récupère l'email, puis envoie la ressource */}
      <motion.div {...vis(p === 8, 0.2, p > 8 ? { x: -320 } : { y: 40 })} className="absolute left-3 top-[326px] h-[270px] w-[262px]">
        <div className="flex h-full flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_12px_30px_rgba(0,0,0,0.12)] ring-1 ring-black/5">
          <div className="flex items-center gap-2 border-b border-neutral-100 px-3 py-2"><Avatar name="marie" size={26} /><div><p className="text-[12px] font-semibold leading-none">marie.guibaud</p><p className="mt-0.5 text-[9.5px] text-neutral-500">Message privé · envoyé par Empire</p></div></div>
          <div className="flex flex-1 flex-col gap-1.5 p-2.5 text-[11.5px] leading-snug">
            <motion.div {...vis(p >= 8, 0.5, { y: 10, scale: 0.9 })} className="ml-auto max-w-[86%] origin-bottom-right rounded-[18px] rounded-br-md bg-[#3797f0] px-3 py-2 text-white">Merci Marie ! Tu me suis ? Je t’envoie le prompt juste après.</motion.div>
            <motion.p {...vis(p >= 8, 1.3, { scale: 0.6 })} className="flex items-center gap-1 self-center rounded-full bg-[#dafc68] px-2 py-0.5 text-[10px] font-bold text-black"><UserCheck size={11} /> marie.guibaud te suit</motion.p>
            <motion.div {...vis(p >= 8, 1.9, { y: 10, scale: 0.9 })} className="ml-auto max-w-[86%] origin-bottom-right rounded-[18px] rounded-br-md bg-[#3797f0] px-3 py-2 text-white">Top ! Ton email pour te l’envoyer ?</motion.div>
            <motion.div {...vis(p >= 8, 2.6, { x: -30 })} className="flex max-w-[80%] items-center gap-1.5 rounded-[18px] rounded-bl-md bg-[#efefef] px-3 py-2"><Mail size={12} /> marie@studio-g.fr</motion.div>
            <motion.div {...vis(p >= 8, 3.3, { y: 10, scale: 0.9 })} className="ml-auto flex items-center gap-2 rounded-[14px] bg-[#111] px-2.5 py-1.5 text-white"><FileText size={13} /><span className="text-[11px] font-semibold">Prompt.pdf</span><span className="flex h-4 w-4 items-center justify-center rounded-full bg-empire"><Check size={10} strokeWidth={3} className="text-black" /></span></motion.div>
          </div>
        </div>
      </motion.div>

      {/* Mot-clé : chaque personne qui a commenté devient un prospect */}
      <motion.div {...vis(p === 9, 0.3, p > 9 ? { y: -20, scale: 0.95 } : { x: 320 })} className={`${card} absolute left-3 top-[328px] w-[262px] overflow-hidden`}>
        <div className="flex items-center gap-2 border-b border-neutral-100 px-3 py-2">
          <Users size={14} />
          <p className="text-[12.5px] font-bold">Contacts Empire</p>
          <span className="ml-auto rounded-full bg-[#111] px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-white">+<Num to={p >= 9 ? 214 : 0} run={p === 9 && live(9)} ms={1800} delay={500} /></span>
        </div>
        {LEADS.map((l, i) => (
          <motion.div key={l.n} {...vis(p === 9, 0.5 + i * 0.15, { x: 40 })} className={`flex h-[44px] items-center gap-2 px-3 ${i ? 'border-t border-neutral-100' : 'bg-[#dafc68]/25'}`}>
            <Avatar name={l.n} size={24} />
            <div className="min-w-0"><p className="truncate text-[11.5px] font-semibold leading-tight">{l.who}</p><p className="flex items-center gap-1 truncate text-[9.5px] text-neutral-500"><Mail size={9} /> {l.mail}</p></div>
            <span className="ml-auto flex shrink-0 items-center gap-0.5 rounded-full bg-neutral-100 px-1.5 py-0.5 text-[9px] font-bold text-neutral-700"><UserCheck size={9} /> Synchronisé</span>
          </motion.div>
        ))}
      </motion.div>

      </>}
      {p>=9 && p<=13 && <>
      {/* Newsletter : le post devient un email */}
      <motion.div {...vis(p >= 10 && p <= 12, 0.1, { y: -12 })} className="absolute inset-x-4 top-[38px] flex h-10 items-center gap-2 border-b border-neutral-200">
        <img src={SUB} alt="" className="h-6 w-6 rounded-md" />
        <p className="text-[13px] font-bold tracking-tight">Ta newsletter</p>
        <Check size={16} className="ml-auto" />
      </motion.div>
      <motion.p {...vis(p >= 10 && p <= 12, 0.4)} className="absolute left-4 top-[248px] h-[80px] w-[254px] line-clamp-3 font-serif text-[22px] font-bold leading-[1.1] tracking-tight"><TypeOn text={title} mode={typ(10)} speed={28} delay={600} /></motion.p>
      <motion.div {...vis(p >= 10 && p <= 12, 0.9)} className="absolute inset-x-4 top-[334px] flex items-center gap-2"><Avatar name="toi" src={me.photo} fallback={ME} size={24} /><p className="truncate text-[11.5px] font-semibold">{me.name} <span className="font-normal text-neutral-500">· 3 minutes de lecture</span></p></motion.div>
      {/* Kevin, 22 décembre 2026 : des barres grises ne montrent pas qu'Empire écrit. Le texte de la newsletter s'écrit pour de vrai. */}
      <motion.p {...vis(p >= 11 && p <= 12, 0.05)} className="absolute left-4 top-[366px] h-[76px] w-[254px] font-serif text-[11.5px] leading-[1.45] text-neutral-700">
        <TypeOn text="Mon reel a fait 128 400 vues. En 30 secondes, je n’ai pas pu tout dire : voici la suite, et ce que tu peux en faire dès cette semaine." mode={typ(11)} speed={14} delay={150} />
      </motion.p>
      <motion.div {...vis(p >= 11 && p <= 12, 0.6)} className="absolute left-4 top-[448px] flex h-[42px] w-[254px] items-center justify-center rounded-lg bg-[#ff6719] text-[13px] font-semibold text-white">Réserver un appel</motion.div>
      <motion.div {...vis(p === 12, 0.5, { scale: 0.4, y: 10 })} className="absolute right-5 top-[432px] z-10">
        <Boom on={boomRdv} className="rounded-full">
          <span className="flex items-center gap-1.5 rounded-full bg-[#dafc68] px-2.5 py-1 text-[11.5px] font-bold text-black shadow-lg"><CalendarCheck size={13} /> 4 rendez-vous</span>
        </Boom>
      </motion.div>
      <motion.div {...vis(p >= 11 && p <= 12, 1)} className="absolute left-4 top-[504px] grid h-[52px] w-[254px] grid-cols-3 items-center rounded-xl bg-[#f4f4f0] text-center">
        <p><b className="block text-[15px] tabular-nums"><Num to={p >= 11 ? 3200 : 0} from={900} run={p === 11 && live(11)} ms={1500} delay={1100} /></b><span className="text-[9.5px] text-neutral-500">envoyés</span></p>
        <p><b className="block text-[15px] tabular-nums"><Num to={p >= 11 ? 62 : 0} from={20} run={p === 11 && live(11)} ms={1500} delay={1100} /> %</b><span className="text-[9.5px] text-neutral-500">ouverts</span></p>
        <motion.p {...vis(p >= 12, 0.1, { y: 6 })}><b className="block text-[15px] tabular-nums"><Num to={p >= 12 ? 64 : 0} from={12} run={p === 12 && live(12)} ms={1200} delay={150} /></b><span className="text-[9.5px] text-neutral-500">clics</span></motion.p>
      </motion.div>

      </>}
      {p>=13 && <>
      {/* Lien suivi : le tableau de bord du mois, le chiffre d'affaires monte */}
      <motion.div {...vis(p >= 14, 0.3, { y: -40, scale: 0.94 })} className="absolute left-[10px] top-[40px] z-10 w-[266px]">
        <Boom on={boomCash} className="rounded-[20px]">
          <div className="rounded-[20px] bg-[#141414] p-3.5 text-white shadow-[0_16px_50px_rgba(0,0,0,0.3)] ring-1 ring-white/10">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold">Tableau de bord</p>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/70">Ce mois-ci</span>
            </div>
            <p className="mt-3 text-[10.5px] text-white/50">Chiffre d’affaires</p>
            <p className="text-[32px] font-semibold leading-none tracking-[-0.04em] text-[#dafc68] tabular-nums">+<Num to={p >= 15 ? 4000 : p >= 14 ? 1600 : 0} from={p >= 15 ? 1600 : 0} run={(p === 14 && live(14)) || (p === 15 && live(15))} ms={1600} delay={700} /> €</p>
            <svg viewBox="0 0 238 70" className="mt-2 h-[70px] w-full overflow-visible">
              <defs>
                <linearGradient id="dash-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#dafc68" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#dafc68" stopOpacity="0" />
                </linearGradient>
                <clipPath id="dash-clip">
                  <motion.rect initial={false} animate={{ width: p >= 15 ? 238 : p >= 14 ? 110 : 0 }} transition={{ duration: 1.6, ease, delay: 0.7 }} x="0" y="-4" height="80" />
                </clipPath>
              </defs>
              {[18, 40, 62].map((y) => <line key={y} x1="0" x2="238" y1={y} y2={y} stroke="rgba(255,255,255,0.07)" />)}
              <g clipPath="url(#dash-clip)">
                <path d={`${CURVE} L238 70 L0 70 Z`} fill="url(#dash-fill)" />
                <path d={CURVE} fill="none" stroke="#dafc68" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            </svg>
            <div className="mt-3 grid grid-cols-4 gap-1 border-t border-white/10 pt-2.5 text-center">
              {([['Envoyés', 3200, ''], ['Ouverts', 62, ' %'], ['Clics', 101, ''], ['Appels', 9, '']] as const).map(([k, v, u], i) => (
                <p key={k}><b className="block text-[14px] tabular-nums"><Num to={p >= 14 ? v : 0} run={p === 14 && live(14)} ms={1300} delay={500 + i * 120} />{u}</b><span className="text-[9.5px] text-white/50">{k}</span></p>
              ))}
            </div>
          </div>
        </Boom>
      </motion.div>

      </>}
      {/* Bienvenue : le nouvel abonné arrive */}
      <motion.div {...vis(p === 1, 0.08, { y: -90 })} className="absolute inset-x-2 top-9 z-20">
        <Boom on={boomFollow} className="rounded-[18px]">
          <div className="flex items-center gap-2.5 rounded-[18px] bg-white/95 p-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.22)] ring-1 ring-black/5">
            <Avatar name="marie" size={36} />
            <span className="min-w-0"><span className="block truncate text-[12px] font-semibold">marie.guibaud</span><span className="block truncate text-[11px] text-neutral-500">a commencé à te suivre</span></span>
            <span className="ml-auto"><NetDot n="instagram" size={24}/></span>
          </div>
        </Boom>
      </motion.div>

      <Flash on={boomLead} />
      <Flash on={boomSales} />
      <Flash on={boomDm} />
      <Flash on={boomRdv} />
      <Flash on={flashCash} />
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Les cinq scènes et leurs images de passage                          */
/* ------------------------------------------------------------------ */

/** Les images du shooting : l'une devient un post, une abonnée arrive, le message de bienvenue part, sa réponse devient un lead. */
export const D_WELCOME = [530,1680,2990,2610,1870,1950,2490]
export function WelcomeScene({ play, onDone }: SceneProps) {
  const s=useSteps(D_WELCOME,play,onDone)
  const still=useReducedMotion()
  const prospect='/maquette-v5/people/lea.jpg'
  const reply='Oui, je veux bien une démo jeudi !'
  return <div className="absolute inset-0 overflow-hidden bg-white text-black">
    {s<=4&&<Stage p={Math.min(3,s)} still={!play}/>}
    {s===4&&<motion.div initial={{y:-135}} animate={{y:0}} transition={{type:'spring',stiffness:220,damping:24}} className="absolute inset-x-2 top-10 z-30 rounded-[20px] bg-white/95 p-3 text-black shadow-lg ring-1 ring-black/10">
      <div className="flex items-center gap-2 text-xs"><NetDot n="linkedin" size={22}/>LinkedIn<span className="ml-auto text-neutral-500">maintenant</span></div>
      <div className="mt-2 flex items-center gap-2 text-sm"><Avatar name="lea" size={34}/><div><b>Léa</b><p>{reply}</p></div></div>
      {play&&<Gesture x="70%" y="70%" at={1.75} left/>}
    </motion.div>}
    {s>=5&&<motion.div initial={still?false:{scale:.35,opacity:0}} animate={{scale:1,opacity:1}} transition={{duration:.38,ease}} className="absolute inset-0 origin-top bg-white px-3 pt-11 text-black">
      <div className="flex items-center gap-2 border-b pb-3"><NetDot n="linkedin" size={24}/><b>Messagerie</b></div>
      <div className="my-4 flex items-center gap-2"><Avatar name="lea" size={38}/><div><b>Léa</b><p className="text-xs text-green-700">En ligne</p></div></div>
      <p className="mb-2 text-right text-xs text-neutral-500">Envoyé par Empire</p>
      <div className="ml-8 rounded-2xl rounded-br-sm bg-[#0a66c2] p-3 text-sm text-white">Merci de me suivre, Léa ! Tu veux voir comment ça marche en démo ?</div>
      {s>=5&&<motion.div initial={still?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} className="mt-3 mr-7 rounded-2xl rounded-bl-sm bg-neutral-100 p-3 text-sm">{reply}</motion.div>}
      {s>=6&&<motion.div initial={still?false:{y:170}} animate={{y:0}} className="absolute inset-x-3 bottom-7 rounded-2xl bg-[#141513] p-4 text-white">
        <p className="flex items-center gap-2 text-sm font-bold text-empire"><Check size={17}/>Prospect ajouté à Empire</p>
        <div className="mt-3 flex items-center gap-2"><img alt="" className="size-10 rounded-full" src={prospect}/><div><b>Léa</b><p className="text-xs">LinkedIn · Démo demandée</p></div></div>
        <p className="mt-3 text-sm text-white/80">{reply}</p>
      </motion.div>}
    </motion.div>}
  </div>

}
export function WelcomeEndFrame() { return <Stage p={P_SALES} still /> }

// Kevin, 22 décembre 2026 : « j'ai pas compris les posts de vente, mieux un calendrier, et montrer qu'on peut mettre des
// stories, des reels, des carrousels ». Le post qui a vendu est posé chaque semaine, dans chaque format, par un curseur.
export const D_SALES = [1550, 1550, 1550, 1550, 3200]
const SALES_FORMATS = [
  { key: 'story', label: 'Story', day: 0, Icon: CircleDot },
  { key: 'reel', label: 'Reel', day: 1, Icon: Film },
  { key: 'carrousel', label: 'Carrousel', day: 3, Icon: Layers },
  { key: 'linkedin', label: 'Post LinkedIn', day: 4, Icon: Repeat },
] as const
function SalesThumb({ kind, photo }: { kind: string; photo: string }) {
  if (kind === 'story') return <div className="mx-auto h-[46px] w-[28px] rounded-[7px] bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] p-[2px]"><img src={photo} alt="" className="h-full w-full rounded-[5px] object-cover"/></div>
  if (kind === 'reel') return <div className="relative mx-auto h-[46px] w-[28px] overflow-hidden rounded-[6px]"><img src={photo} alt="" className="h-full w-full object-cover"/><span className="absolute inset-0 grid place-items-center"><span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-white/90"><Film size={8} className="text-black"/></span></span></div>
  if (kind === 'carrousel') return <div className="relative mx-auto mt-1.5 h-[30px] w-[30px]"><span className="absolute left-[4px] top-[-3px] h-full w-full rounded-[5px] bg-white/30"/><img src={photo} alt="" className="relative h-full w-full rounded-[5px] object-cover"/><span className="absolute -bottom-1.5 left-1/2 flex -translate-x-1/2 gap-[2px]">{[0,1,2].map(i=><i key={i} className={'block h-[3px] w-[3px] rounded-full '+(i?'bg-white/40':'bg-white')}/>)}</span></div>
  return <div className="relative mx-auto mt-1 h-[34px] w-[30px] rounded-[5px] bg-white p-[3px]"><img src={photo} alt="" className="h-[18px] w-full rounded-[3px] object-cover"/><i className="mt-[3px] block h-[2px] w-full rounded bg-neutral-300"/><i className="mt-[2px] block h-[2px] w-2/3 rounded bg-neutral-300"/><span className="absolute -right-1.5 -top-1.5"><NetDot n="linkedin" size={12}/></span></div>
}
/** L'aperçu du format en cours, en grand, avant que le curseur le pose dans le calendrier. */
function SalesPreview({ kind, photo, avatar, name }: { kind: string; photo: string; avatar: string; name: string }) {
  const offer = 'Mon accompagnement · 1 500 €'
  if (kind === 'story') return <div className="h-full w-[112px] rounded-[14px] bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] p-[3px]">
    <div className="relative h-full w-full overflow-hidden rounded-[11px]"><img src={photo} alt="" className="h-full w-full object-cover object-[50%_30%]"/>
      <span className="absolute inset-x-2 top-2 h-[2px] rounded bg-white/70"/>
      <span className="absolute inset-x-2 bottom-3 rounded-lg bg-white px-1.5 py-1 text-center text-[9px] font-bold leading-tight text-black">Plus que 2 places<br/><span className="text-[#ee2a7b]">Réserver ↗</span></span></div></div>
  if (kind === 'reel') return <div className="relative h-full w-[112px] overflow-hidden rounded-[12px]"><img src={photo} alt="" className="h-full w-full object-cover object-[50%_30%]"/>
    <span className="absolute inset-x-1.5 top-[30%] rounded bg-white px-1 py-0.5 text-center text-[9.5px] font-black leading-tight text-black">30 posts prêts en 1 heure</span>
    <span className="absolute bottom-2 left-2 flex items-center gap-1 text-[9px] font-semibold text-white"><Film size={10}/> Reel</span></div>
  if (kind === 'carrousel') return <div className="flex h-full items-center gap-1.5">
    {['Deux places ce mois-ci.','On prépare tes 30 prochains posts.','Réserve ton appel.'].map((t,i)=><div key={i} className={'relative h-[112px] w-[78px] shrink-0 overflow-hidden rounded-[9px] bg-[#141414] p-2 '+(i?'opacity-60':'')}>
      {i===0&&<img src={photo} alt="" className="absolute right-0 top-0 h-full w-[55%] object-cover opacity-80"/>}
      <p className="relative w-[80%] text-[10.5px] font-black leading-[1.05] text-white">{t}</p>
      <span className="absolute bottom-2 left-2.5 text-[9px] font-bold text-empire">{i+1} / 3</span></div>)}
  </div>
  return <div className="h-full w-[200px] overflow-hidden rounded-[12px] bg-white p-2 text-black">
    <div className="flex items-center gap-1.5"><img src={avatar} alt="" className="h-5 w-5 rounded-full object-cover"/><b className="text-[10px]">{name}</b><span className="ml-auto"><NetDot n="linkedin" size={14}/></span></div>
    <p className="mt-1.5 text-[10px] leading-snug">J’ouvre 2 places ce mois-ci : en 1 heure, on prépare tes 30 prochains posts.</p>
    <img src={photo} alt="" className="mt-1.5 h-[84px] w-full rounded-md object-cover object-[50%_30%]"/>
    <p className="mt-1 truncate text-[9px] font-semibold text-[#0a66c2]">{offer}</p>
  </div>
}
export function SalesScene({ play, onDone }: SceneProps) {
  const step = useSteps(D_SALES,play,onDone)
  const profile = useProfile()
  const still = useReducedMotion()
  // Kevin, 22 décembre 2026 : de vraies photos de lui, une différente par format, pour voir que ce sont quatre visuels.
  const own = (profile?.posts || []).filter(post=>post.thumb&&!post.textOnly).map(post=>post.thumb as string)
  const KEVIN_SHOTS = ['/maquette-v5/shoot-cafe.jpg','/maquette-v5/shoot-veste.jpg','/maquette-v5/shoot-librairie.jpg','/maquette-v5/shoot-atelier.jpg']
  const shots = own.length >= 4 ? own.slice(0,4) : KEVIN_SHOTS
  const photo = profile?.photo || own[0] || '/founders/kevin-ig.jpg'
  const name = profile?.name || 'Kevin Dufraisse'
  // Kevin, 22 décembre 2026 : « c'est mal synchro ». Le visuel reste jusqu'au moment où le curseur le dépose, et la case
  // se remplit pile à ce moment-là, avec les ventes qu'il rapporte.
  const [landedStep, setLanded] = useState(-1)
  useEffect(() => {
    if (!play || still || step > 3) return
    const t = setTimeout(() => setLanded(step), 1000)
    return () => clearTimeout(t)
  }, [step, play, still])
  const placed = still ? 4 : Math.min(4, step + (landedStep === step && step < 4 ? 1 : 0))
  const weekly = still || step >= 4
  const current = SALES_FORMATS[Math.min(3, step)]
  const gone = landedStep === step && !weekly
  const SALES_AT = [4, 11, 19, 28, 37]
  const PRICE = 1500
  const sales = SALES_AT[placed]
  return <div className="absolute inset-0 overflow-hidden bg-[#101114] px-3 pt-11 text-white">
    <div className="flex items-center gap-2">
      <img alt="" src={photo} className="h-9 w-7 rounded-md object-cover object-[50%_30%]"/>
      <div className="min-w-0 flex-1 leading-tight"><b className="block text-[14px] tracking-tight">Ton post qui a vendu</b><span className="text-[11px] text-[#7ee08a]">4 ventes · 6 000 €</span></div>
    </div>
    <p className="mt-3 text-[11px] font-semibold text-neutral-400">{weekly?'Tous les formats sont programmés':'Empire le décline en '+({story:'story',reel:'reel',carrousel:'carrousel',linkedin:'post LinkedIn'} as Record<string,string>)[current.key]}</p>
    <div className="relative mt-1.5 flex h-[196px] items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_40%,rgba(218,252,104,0.10),rgba(255,255,255,0.03)_70%)] ring-1 ring-white/10">
      {!weekly&&<motion.span key={'tag'+current.key} initial={still?false:{opacity:0,x:-8}} animate={{opacity:1,x:0}} className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[9.5px] font-semibold"><NetDot n={current.key==='linkedin'?'linkedin':'instagram'} size={12}/>{({story:'Story · lundi',reel:'Reel · mardi',carrousel:'Carrousel · jeudi',linkedin:'Post LinkedIn · vendredi'} as Record<string,string>)[current.key]}</motion.span>}
      <AnimatePresence mode="wait">
        {!weekly&&!gone&&<motion.div key={current.key} className="mt-5 h-[162px]" initial={still?false:{opacity:0,y:20,scale:.9}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:90,scale:.2}} transition={{duration:.3}}>
          <SalesPreview kind={current.key} photo={shots[Math.min(3, step)]} avatar={photo} name={name}/>
        </motion.div>}
        {weekly&&<motion.div key="done" initial={still?false:{opacity:0,scale:.8}} animate={{opacity:1,scale:1}} className="flex flex-col items-center gap-2 text-center">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-empire text-black"><Check size={22} strokeWidth={3}/></span>
          <b className="text-[15px]">4 formats, chaque semaine</b><span className="text-[11px] text-neutral-400">Tu n’as rien à reprogrammer.</span>
        </motion.div>}
      </AnimatePresence>
    </div>
    <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] text-neutral-400">
      {['L','M','M','J','V','S','D'].map((d,i)=><b key={i} className="font-semibold">{d}</b>)}
      {Array.from({length:14},(_,i)=>{
        const col=i%7, row=Math.floor(i/7)
        const f=SALES_FORMATS.findIndex(x=>x.day===col)
        const fmt=f>=0?SALES_FORMATS[f]:null
        const on=fmt&&(row===0?placed>f:weekly)
        return <div key={i} className={'relative rounded-lg bg-white/[0.06] pt-1 '+(row?'h-[64px]':'h-[64px]')}>
          <span className="block text-[9px]">{i+1}</span>
          {on&&fmt&&<motion.div initial={still?false:row===0?{y:-40,scale:.4,opacity:0}:{opacity:0,scale:.8}} animate={{y:0,scale:1,opacity:1}} transition={row===0?{type:'spring',stiffness:320,damping:20}:{delay:.15+f*.12,duration:.3}}><SalesThumb kind={fmt.key} photo={shots[f]}/></motion.div>}
          {play&&!still&&row===0&&fmt&&step===f&&<Gesture agent={(['marie','theo','ines','hugo'] as const)[f]} carry={shots[f]} from={[138-(col*40+20),-150]} x={16} y={30} at={1} left={col>3} label={fmt.label}/>}
          {on&&fmt&&row===0&&placed===f+1&&!weekly&&!still&&<motion.span key={'pop'+f} initial={{opacity:0,y:4,scale:.6}} animate={{opacity:[0,1,1,0],y:[4,-14,-18,-22],scale:1}} transition={{duration:1.4,times:[0,.15,.7,1]}} className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-empire px-1.5 py-0.5 text-[9px] font-bold text-black">+{SALES_AT[f+1]-SALES_AT[f]} ventes</motion.span>}
        </div>})}
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <div className="rounded-xl bg-white/[0.06] px-3 py-2"><p className="text-[10px] text-neutral-400">Ventes ce mois</p><p className="text-[20px] font-extrabold tabular-nums"><Num key={'v'+placed} to={sales} from={SALES_AT[Math.max(0,placed-1)]} run={!still&&placed>0} ms={600}/></p></div>
      <div className="rounded-xl bg-empire/15 px-3 py-2 ring-1 ring-empire/30"><p className="text-[10px] text-neutral-300">Chiffre d’affaires</p><p className="text-[20px] font-extrabold tabular-nums text-empire"><Num key={'c'+placed} to={sales*PRICE} from={SALES_AT[Math.max(0,placed-1)]*PRICE} run={!still&&placed>0} ms={700}/> €</p></div>
    </div>
  </div>
}
export function SalesEndFrame() { return <Stage p={P_KEYWORD} still /> }

/** Marie commente « PROMPT » : le message privé vérifie l'abonnement, récupère son email, envoie le prompt. Elle rejoint tes prospects. */
export const D_KEYWORD = [700, 2400, 4400, 2600]
export function KeywordScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_KEYWORD, play, onDone, true)
  return <Stage p={P_KEYWORD + s} still={!play} />
}
export function KeywordEndFrame() { return <Stage p={P_MAIL} still /> }

/** Le post devient une newsletter, envoyée, ouverte, cliquée. */
export const D_MAIL = [700, 2800, 2600, 2400]
export function MailScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_MAIL, play, onDone, true)
  return <Stage p={P_MAIL + s} />
}
export function MailEndFrame() { return <Stage p={P_LINK} still /> }

/** La newsletter devient un post LinkedIn avec ton lien, et le tableau de bord du mois monte. */
export const D_LINK = [700, 2400, 3000, 3200]
export function LinkScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_LINK, play, onDone, true)
  return <Stage p={P_LINK + s} />
}
export function LinkEndFrame() { return <Stage p={P_END} still /> }
