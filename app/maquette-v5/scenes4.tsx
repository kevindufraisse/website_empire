'use client'

/**
 * MAQUETTE V5 : les formats longs (filmés par toi, découpés et écrits par l'équipe) et l'onglet « Clients en ambassadeurs »,
 * annoncé pour bientôt (le pod et le top des membres). Les personnes et les chiffres de l'onglet « bientôt » sont des exemples.
 */

import { type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Heart, ListChecks, MessageCircle, Repeat2, Scissors, Send } from 'lucide-react'
import { Aim, AppScreen, Avatar, Clip, Count, Dots, Img, KEVIN, Rise, Typed, card, ease, useAfter, useSeq, useSteps, type SceneProps } from './phone'
import { Big, Label, NetDot, Tick } from './scenes2'
import { captionedPosts, fmtStat, shortCaption, useProfile, usesReactions } from './profile'

const A = '/maquette-v5'
const LONG_TITLE = 'Fake it until you make it'

/* ------------------------------------------------------------------ */
/* Formats longs                                                       */
/* ------------------------------------------------------------------ */

const frame = 'relative aspect-video w-full overflow-hidden rounded-lg bg-[#141414]'
function LongFace({ position = 'center', photo }: { position?: string; photo?: string | null }) {
  // Avec la photo du visiteur : son visage dans le cadre, sur un fond flou de sa photo (une photo de profil est carrée, le cadre est en 16:9).
  if (photo) {
    return (
      <span className="absolute inset-0 overflow-hidden">
        <Img src={photo} fallback={`${A}/long-face.jpg`} className="absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-md" />
        <span className="absolute inset-0 flex items-center justify-center"><Img src={photo} fallback={`${A}/long-face.jpg`} style={{ objectPosition: '50% 25%' }} className="aspect-square h-full object-cover" /></span>
      </span>
    )
  }
  return <img src={`${A}/long-face.jpg`} alt="" style={{ objectPosition: position }} className="absolute inset-0 h-full w-full object-cover" />
}
/** Les formats longs, dessinés en 16:9 : on voit ce qu'on va filmer. */
const longs = (photo: string | null): { name: string; what: string; art: ReactNode }[] => [
  {
    name: 'Interview', what: 'Empire te pose les questions',
    art: <div className={frame}><LongFace photo={photo} /><span className="absolute inset-x-1.5 bottom-1.5 rounded-md bg-white px-1.5 py-1 text-[7px] font-semibold leading-tight text-black shadow"><i className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-empire ring-1 ring-black/20" />Pourquoi tu dis ça ?</span></div>,
  },
  {
    name: 'Face caméra', what: 'Tu déroules ton sujet',
    art: <div className={frame}><LongFace photo={photo} /><span className="absolute inset-y-1.5 left-1.5 flex w-[38%] flex-col justify-center gap-[3px] rounded-md bg-black/70 px-1.5"><i className="block h-[3px] rounded-full bg-white" /><i className="block h-[3px] w-4/5 rounded-full bg-white/40" /><i className="block h-[3px] w-3/5 rounded-full bg-white/40" /></span></div>,
  },
  {
    name: 'Classement long', what: 'Tu classes et tu commentes',
    art: (
      <div className={`${frame} flex`}>
        <span className="flex w-[58%] flex-col justify-center gap-[2px] px-1.5">
          {([['S', '#ff7f7f', 1], ['A', '#ffbf7f', 2], ['B', '#ffdf7f', 2], ['C', '#bfff7f', 1]] as [string, string, number][]).map(([l, c, n]) => (
            <span key={l} className="flex h-[9px] items-center gap-[2px] bg-white/[0.08]"><i style={{ background: c }} className="flex h-full w-[9px] items-center justify-center text-[6px] font-black not-italic text-black">{l}</i>{Array.from({ length: n }).map((_, k) => <i key={k} className="block h-[6px] w-[9px] rounded-[1.5px] bg-white" />)}</span>
          ))}
        </span>
        <span className="relative flex-1"><LongFace position="38% center" photo={photo} /></span>
      </div>
    ),
  },
  {
    name: 'Cours en slides', what: 'Tes slides, ta tête à côté',
    art: (
      <div className={`${frame} flex gap-1 p-1`}>
        <span className="flex flex-1 flex-col justify-center gap-[3px] rounded-[5px] bg-white px-1.5"><i className="block h-[4px] w-4/5 rounded-full bg-[#111]" /><i className="block h-[3px] rounded-full bg-neutral-300" /><i className="block h-[3px] w-3/5 rounded-full bg-neutral-300" /><i className="mt-[2px] block h-[9px] w-2/5 rounded-[2px] bg-empire" /></span>
        <span className="relative w-[34%] overflow-hidden rounded-[5px]"><LongFace position="38% center" photo={photo} /></span>
      </div>
    ),
  },
]

/** Les cinq passages que la monteuse garde dans les 33 minutes. */
const KEEP: [number, number][] = [[5, 12], [22, 10], [39, 12], [58, 10], [78, 13]]
const TEAM: { who: string; role: string; doing: string }[] = [
  { who: 'sarah', role: 'Ta monteuse', doing: 'Découpe ta vidéo en reels' },
  { who: 'theo', role: 'Ton rédacteur', doing: 'Écrit tes posts et ta newsletter' },
  { who: 'marie', role: 'Ta relectrice', doing: 'Vérifie tout avant de t’envoyer' },
]
export const D_LONG = [3400, 4000, 5600, 5200]
export function LongScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_LONG, play, onDone)
  const picked = useAfter(s === 0 && play, 2300)
  const sent = useAfter(s === 1 && play, 3000)
  const kept = useSeq(s === 2 && play, [900, 1500, 2100, 2700, 3300])
  const written = useAfter(s === 2 && play, 4000)
  const checked = useAfter(s === 2 && play, 4800)
  const at = KEEP[Math.max(0, Math.min(kept, KEEP.length) - 1)]
  // Avec son compte : c'est lui qu'on voit filmer, sous son nom. Les reels découpés restent ceux de l'exemple.
  const profile = useProfile()
  const photo = profile?.photo ?? null
  const LONGS = longs(photo)
  return (
    <AppScreen title="Format long">
      {s === 0 && (
        <>
          <Label>Tu choisis ce que tu filmes, 20 à 40 minutes</Label>
          <div className="grid grid-cols-2 gap-2">
            {LONGS.map((f, i) => {
              const on = picked && i === 0
              return (
                <Rise key={f.name} cur={`long-${i}`} delay={0.15 + i * 0.12} className={`${card} relative p-1.5 transition duration-200 ${on ? '!bg-empire' : ''}`}>
                  {f.art}
                  <p className="mt-1.5 px-0.5 text-[12px] font-semibold leading-tight">{f.name}</p>
                  <p className={`px-0.5 pb-0.5 text-[10px] leading-tight ${on ? 'text-black/70' : 'text-neutral-500'}`}>{f.what}</p>
                  {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }} className="absolute right-2.5 top-2.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#111] text-empire"><Check size={11} strokeWidth={3.5} /></motion.span>}
                </Rise>
              )
            })}
          </div>
          <Rise delay={0.9} className="pt-1 text-center text-[11.5px] text-neutral-500">Tu filmes une fois. Une vraie monteuse fait le reste.</Rise>
          {play && <Aim to="long-0" from={[230, 470]} tone="person" label="Toi" duration={1} delay={1.3} />}
        </>
      )}

      {s === 1 && (
        <>
          <Rise className={`${card} overflow-hidden p-1.5`}>
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
              <Clip src={`${A}/long-face.mp4`} poster={`${A}/long-face.jpg`} />
              {profile && <span className="absolute bottom-2 left-2 max-w-[60%] truncate rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">{profile.name}</span>}
              <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-white"><motion.i animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1.2, repeat: Infinity }} className="block h-1.5 w-1.5 rounded-full bg-red-500" />33:12</span>
            </div>
            <div className="flex items-start gap-2 px-1.5 pb-1 pt-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#111] text-[10px] font-black text-empire">E</span>
              <p className="min-h-[34px] text-[12.5px] font-medium leading-snug"><Typed text="Pourquoi tu dis qu’il faut faire semblant, au début ?" speed={22} delay={300} /></p>
            </div>
          </Rise>
          <Rise delay={0.3} className="px-1 text-center text-[11px] text-neutral-500">Interview · question 6 sur 7 · tu réponds, c’est tout</Rise>
          <Rise delay={0.5}>
            <motion.p data-cur="send-prod" animate={sent ? { scale: [1, 0.95, 1] } : {}} transition={{ duration: 0.3 }} className={`flex items-center justify-center gap-2 rounded-full py-3 text-[13px] font-semibold transition-colors duration-300 ${sent ? 'bg-[#111] text-empire' : 'bg-empire text-black'}`}>{sent ? <><Check size={14} strokeWidth={3} /> Envoyé à Sarah, ta monteuse</> : <><Send size={14} /> Envoyer à ma monteuse</>}</motion.p>
          </Rise>
          {sent && <Rise className="flex items-center justify-center gap-2 text-[11.5px] text-neutral-500"><Avatar name="sarah" size={20} />Une vraie personne prend le relais. Tu n’ouvres aucun logiciel.</Rise>}
          {play && !sent && <Aim to="send-prod" from={[60, 470]} tone="person" label="Toi" side="left" duration={1} delay={2} />}
        </>
      )}

      {s === 2 && (
        <>
          <Label>Sarah et son équipe s’en occupent, à la main</Label>
          <Rise className={`${card} p-2.5`}>
            <div className="flex items-baseline justify-between text-[11px]"><p className="font-semibold">{LONG_TITLE}</p><p className="tabular-nums text-neutral-500">33 min</p></div>
            <div className="relative mt-2 h-[44px]">
              <img src={`${A}/strip-long.jpg`} alt="" className="h-full w-full rounded-md object-fill opacity-45" />
              {KEEP.map(([x, w], i) => kept > i && (
                <motion.span key={x} initial={{ opacity: 0, scaleX: 0.3 }} animate={{ opacity: 1, scaleX: 1 }} transition={{ duration: 0.3, ease }} style={{ left: `${x}%`, width: `${w}%`, originX: 0 }} className="absolute inset-y-0 overflow-hidden rounded-[5px] ring-2 ring-empire">
                  <span style={{ backgroundImage: `url(${A}/strip-long.jpg)`, backgroundSize: `${10000 / w}% 100%`, backgroundPosition: `${(x / (100 - w)) * 100}% 0` }} className="absolute inset-0" />
                  <span className="absolute bottom-0.5 left-0.5 rounded-[3px] bg-empire px-1 text-[7.5px] font-bold text-black">{i + 1}</span>
                </motion.span>
              ))}
              {/* Le curseur d'une personne : sa photo, pas une icône. */}
              <motion.span initial={false} animate={{ left: `${at[0] + at[1]}%`, opacity: kept > 0 ? 1 : 0 }} transition={{ duration: 0.45, ease }} className="absolute -bottom-3 z-10 -ml-1 flex items-center">
                <span className="relative"><Avatar name="sarah" size={22} /><span className="absolute -right-1.5 -top-1.5 flex h-[14px] w-[14px] items-center justify-center rounded-full bg-empire text-black ring-1 ring-white"><Scissors size={8} strokeWidth={2.6} /></span></span>
              </motion.span>
            </div>
            <p className="mt-4 text-[10.5px] text-neutral-500">Elle regarde tout, garde les meilleurs passages : <b className="font-semibold tabular-nums text-[#111]">{Math.min(kept, 5)} sur 5</b></p>
          </Rise>
          <div className={`${card} divide-y divide-black/[0.05]`}>
            {TEAM.map((m, i) => {
              const done = i === 0 ? kept >= 5 : i === 1 ? written : checked
              const busy = !done && (i === 0 || (i === 1 && kept >= 2) || (i === 2 && written))
              return (
                <Rise key={m.role} delay={0.2 + i * 0.2} className="flex items-center gap-2.5 px-2.5 py-2">
                  <Avatar name={m.who} size={28} />
                  <div className="min-w-0"><p className="text-[12px] font-semibold leading-tight">{m.role}</p><p className="truncate text-[10.5px] text-neutral-500">{m.doing}</p></div>
                  <span className="ml-auto flex h-[18px] items-center">{done ? <Tick /> : busy ? <Dots /> : <span className="text-[10px] text-neutral-400">attend</span>}</span>
                </Rise>
              )
            })}
          </div>
        </>
      )}

      {s === 3 && (
        <>
          <Rise className="flex items-center gap-2 px-0.5"><Avatar name="sarah" size={22} /><p className="text-[11.5px] font-semibold leading-tight">Sarah a rempli ton calendrier<span className="block text-[10px] font-normal text-neutral-500">Tout est vérifié, il ne reste qu’à valider</span></p></Rise>
          <Rise delay={0.15} className={`${card} p-2.5`}>
            <div className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#111] text-empire"><Scissors size={11} /></span><p className="text-[11.5px] font-semibold">5 reels découpés</p><span className="ml-auto text-[10px] text-neutral-500">lundi → vendredi</span></div>
            <div className="mt-2 flex gap-1.5">
              {[1, 2, 3, 4, 5].map((k, i) => (
                <motion.div key={k} initial={{ opacity: 0, y: 14, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 22, delay: 0.35 + i * 0.12 }} className="relative aspect-[9/16] flex-1 overflow-hidden rounded-md">
                  <img src={`${A}/long-r${k}.jpg`} alt="" className="h-full w-full object-cover" />
                  <span className="absolute inset-x-1 bottom-[22%] space-y-[2px]"><i className="mx-auto block h-[3px] w-full rounded-[2px] bg-white" /><i className="mx-auto block h-[3px] w-3/5 rounded-[2px] bg-empire" /></span>
                </motion.div>
              ))}
            </div>
          </Rise>
          <Rise delay={1.2} className={`${card} p-2.5`}>
            <div className="flex items-center gap-2"><NetDot n="linkedin" size={20} /><p className="text-[11.5px] font-semibold">Post LinkedIn</p><span className="ml-auto text-[10px] text-neutral-500">mardi · 8 h</span></div>
            <p className="mt-1.5 text-[12px] leading-snug">« Fake it until you make it : le conseil que personne ne te donne au début. »</p>
            <p className="mt-1 flex items-center gap-1.5 text-[10px] text-neutral-500"><Avatar name="theo" size={14} />écrit par Théo · 6 autres posts cette semaine</p>
          </Rise>
          <Rise delay={1.9} className={`${card} p-2.5`}>
            <div className="flex items-center gap-2"><NetDot n="substack" size={20} /><p className="text-[11.5px] font-semibold">Newsletter</p><span className="ml-auto text-[10px] text-neutral-500">jeudi · 7 h</span></div>
            <p className="mt-1.5 text-[12px] leading-snug">Ce que j’aurais aimé savoir avant de me lancer</p>
            <p className="mt-1 flex items-center gap-1.5 text-[10px] text-neutral-500"><Avatar name="theo" size={14} />écrite par Théo · relue par <Avatar name="marie" size={14} />Marie</p>
          </Rise>
          <Rise delay={2.5}><Big sub="tirés d’une seule vidéo, faits et relus par des humains">19 contenus</Big></Rise>
        </>
      )}
    </AppScreen>
  )
}

/* ------------------------------------------------------------------ */
/* Bientôt : clients en ambassadeurs                                   */
/* ------------------------------------------------------------------ */

type Act = { who: string; did: 'like' | 'comment' | 'share'; text?: string }
const POD: Act[] = [
  { who: 'Marie', did: 'like' },
  { who: 'Théo', did: 'comment', text: 'Je fais pareil depuis un mois, ça change tout.' },
  { who: 'Inès', did: 'like' },
  { who: 'Paul', did: 'comment', text: 'Tu utilises quel message, exactement ?' },
  { who: 'Léa', did: 'share' },
]
const DID = { like: ['a aimé ton post', Heart], comment: ['a commenté', MessageCircle], share: ['a republié ton post', Repeat2] } as const

/** Le pod : tu publies, les membres d'Empire passent sur ton post dans l'heure. */
export const D_POD = [2600, 5200, 4200]
export function PodScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_POD, play, onDone)
  const n = useSeq(s === 1 && play, [500, 1300, 2100, 2900, 3700])
  const seen = s > 1 ? POD.length : s === 1 ? n : 0
  const likes = s > 1 ? 24 : POD.slice(0, seen).filter((a) => a.did === 'like').length * 4
  const comments = s > 1 ? 9 : POD.slice(0, seen).filter((a) => a.did === 'comment').length * 2
  // Avec son compte : c'est son post que les membres poussent, sous son nom et sur son réseau.
  const profile = useProfile()
  const mine = profile ? captionedPosts(profile.posts)[0] ?? null : null
  return (
    <AppScreen title="Le pod Empire">
      <div className={`${card} p-3`}>
        <div className="flex items-center gap-2.5"><Avatar name="toi" src={profile?.photo} fallback={KEVIN} size={30} /><div className="min-w-0"><p className="truncate text-[12.5px] font-semibold leading-tight">{profile?.name || 'Toi'}</p><p className="text-[10px] text-neutral-500">Publié à l’instant</p></div><span className="ml-auto"><NetDot n={profile?.net ?? 'linkedin'} size={22} /></span></div>
        <div className="mt-2 flex items-start gap-2.5">
          {mine && <Img src={mine.thumb} fallback={`${A}/reac-lego.jpg`} className="h-[54px] w-[42px] shrink-0 rounded-md object-cover" />}
          <p className="line-clamp-3 text-[13px] leading-snug">{mine ? shortCaption(mine.caption, 100) : '99 % de mes nouveaux abonnés me répondent, avec un seul message automatique.'}</p>
        </div>
        <div className="mt-2.5 flex items-center gap-4 border-t border-neutral-100 pt-2 text-[11.5px] font-semibold tabular-nums">
          <span className="flex items-center gap-1.5"><Heart size={13} className={likes ? 'fill-[#e0245e] text-[#e0245e]' : 'text-neutral-400'} /> {s > 1 ? <Count to={24} ms={900} /> : likes}</span>
          <span className="flex items-center gap-1.5"><MessageCircle size={13} className={comments ? 'text-[#111]' : 'text-neutral-400'} /> {s > 1 ? <Count to={9} ms={900} /> : comments}</span>
          <span className="ml-auto text-[10.5px] font-medium text-neutral-500">la première heure</span>
        </div>
      </div>
      <Label>{s === 0 ? 'Les membres d’Empire sont prévenus' : 'Ils passent sur ton post'}</Label>
      {s === 0 && <Rise delay={0.4} className="flex justify-center -space-x-2 pt-1">{['marie', 'theo', 'ines', 'paul', 'lea', 'marc', 'sarah', 'hugo'].map((p, i) => <motion.span key={p} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 20, delay: 0.5 + i * 0.12 }} className="rounded-full ring-2 ring-[#f4f4f0]"><Avatar name={p} size={30} /></motion.span>)}</Rise>}
      {s >= 1 && (
        <div className="space-y-1.5">
          <AnimatePresence initial={false}>
            {POD.slice(0, s === 1 ? seen : 3).map((a) => {
              const [label, Icon] = DID[a.did]
              return (
                <motion.div key={a.who} layout initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35, ease }} className={`${card} flex items-start gap-2.5 px-2.5 py-2`}>
                  <Avatar name={a.who} size={26} />
                  <div className="min-w-0 flex-1"><p className="text-[12px] leading-tight"><b className="font-semibold">{a.who}</b> {label}</p>{a.text && <p className="mt-0.5 truncate text-[11px] text-neutral-500">« {a.text} »</p>}</div>
                  <Icon size={14} className={a.did === 'like' ? 'mt-0.5 fill-[#e0245e] text-[#e0245e]' : 'mt-0.5 text-neutral-500'} />
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
      {s === 2 && <Big sub="dans la première heure, celle qui décide de la portée">24 j’aime, 9 commentaires</Big>}
    </AppScreen>
  )
}

/** Le top des membres : les posts qui ont le plus percé cette semaine, avec le format à reprendre. */
type TopPost = { who: string; job: string; hook: string; views: number; format: string; photo?: string | null; thumb?: string; mine?: boolean }
const TOP: TopPost[] = [
  { who: 'Marie', job: 'coach', hook: 'J’ai refusé 12 clients ce mois-ci.', views: 184000, format: 'Chiffre + aveu' },
  { who: 'Paul', job: 'avocat', hook: '3 clauses que personne ne lit.', views: 96000, format: 'Classement' },
  { who: 'Inès', job: 'recruteuse', hook: 'Le CV qui m’a fait dire oui en 8 secondes.', views: 71000, format: 'Réaction' },
  { who: 'Hugo', job: 'expert-comptable', hook: 'Ce que ton comptable ne te dira pas.', views: 52000, format: 'Fausse FAQ' },
]
export const D_TOP = [2600, 4200, 3600]
export function TopScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_TOP, play, onDone)
  const open = useAfter(s === 1 && play, 1150)
  const taken = useAfter(s === 1 && play, 3000)
  const got = s > 1 || taken
  // Avec son compte : son post le plus vu entre dans le classement, à sa place selon ses vraies vues.
  // Celui qu'on ouvre reste le premier post d'un autre membre : on reprend le format des autres, pas le sien.
  const profile = useProfile()
  const mine = profile ? captionedPosts(profile.posts)[0] ?? null : null
  const list: TopPost[] = mine && profile
    ? [...TOP.slice(0, 3), { who: profile.firstName || profile.name, job: usesReactions(profile) ? `toi · ${fmtStat(mine, profile)}` : 'toi', hook: shortCaption(mine.caption, 60), views: mine.views, format: '', photo: profile.photo, thumb: mine.thumb, mine: true }].sort((x, y) => y.views - x.views)
    : TOP
  const target = list.findIndex((p) => !p.mine)
  return (
    <AppScreen title="Le top Empire">
      <Label>Les posts des membres qui ont percé cette semaine</Label>
      {list.map((p, i) => {
        const on = i === target && ((s === 1 && open) || s > 1)
        return (
          <motion.div key={p.mine ? 'mine' : p.who} data-cur={i === target ? 'top-0' : `top-x${i}`} layout="position" initial={{ opacity: 0, x: 30 }} animate={{ opacity: s >= 1 && i !== target && !p.mine ? 0.5 : 1, x: 0 }} transition={{ duration: 0.35, ease, delay: s === 0 ? 0.05 + i * 0.12 : 0 }} className={`${card} relative p-2.5 ${on ? '!ring-2 !ring-[#111]' : ''} ${p.mine ? '!ring-2 !ring-empire' : ''}`}>
            {p.mine && <span className="absolute -top-2 right-3 rounded-full bg-empire px-2 py-0.5 text-[9px] font-semibold text-black">Ton post</span>}
            <div className="flex items-center gap-2.5">
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold ${i === 0 ? 'bg-empire text-black' : 'bg-black/[0.07] text-neutral-600'}`}>{i + 1}</span>
              {p.mine ? <Avatar name={p.who} src={p.photo} fallback={KEVIN} size={26} /> : <Avatar name={p.who} size={26} />}
              <div className="min-w-0 flex-1"><p className="truncate text-[12px] font-semibold leading-tight">{p.hook}</p><p className="truncate text-[10px] text-neutral-500">{p.who} · {p.job}</p></div>
              <p className="shrink-0 text-[11px] font-semibold tabular-nums">{p.mine && usesReactions(profile) ? <span className="text-neutral-500">LinkedIn</span> : <Count to={p.views} delay={400 + i * 250} />}</p>
            </div>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div key="why" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} transition={{ duration: 0.3, ease }} className="overflow-hidden">
                  <div className="mt-2 flex items-center gap-1.5 border-t border-neutral-100 pt-2">
                    <span className="rounded-full bg-[#f4f4f0] px-2 py-1 text-[10px] font-semibold">Format : {p.format}</span>
                    <motion.span data-cur="top-take" animate={got ? { scale: [1, 0.93, 1] } : {}} transition={{ duration: 0.3 }} className={`ml-auto flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors duration-300 ${got ? 'bg-empire text-black' : 'bg-[#111] text-white'}`}>{got ? <><Check size={10} strokeWidth={3} /> Dans ta liste</> : <><ListChecks size={11} /> Reprendre ce format</>}</motion.span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )
      })}
      {s === 2 && <Big sub="repérés chaque lundi chez les membres d’Empire">5 formats à reprendre</Big>}
      {s === 1 && play && !open && <Aim key="t1" to="top-0" from={[230, 470]} tone="person" label="Toi" duration={0.9} delay={0.25} />}
      {s === 1 && play && open && !taken && <Aim key="t2" to="top-take" from="top-0" tone="person" label="Toi" duration={0.8} delay={1.05} />}
    </AppScreen>
  )
}

/* ------------------------------------------------------------------ */
/* Empire dans Claude (MCP)                                            */
/* ------------------------------------------------------------------ */

export const D_MCP = [5200, 4600, 3600]
/**
 * Il parle à Claude, Claude pilote Empire : écrire le post à partir de son reel le plus vu, puis le programmer.
 * Les appels d'outils sont ceux du vrai serveur MCP d'Empire (empire_write_post, empire_schedule).
 */
export function McpScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_MCP, play, onDone)
  const profile = useProfile()
  const top = profile ? captionedPosts(profile.posts)[0] ?? null : null
  const subject = top ? shortCaption(top.caption, 46) : 'mon reel le plus vu'
  const ask = `Écris un post LinkedIn sur « ${subject} » et programme-le demain 8 h.`
  const tools = [
    { t: 'empire_write_post', d: 'Post LinkedIn écrit dans ta voix' },
    { t: 'empire_schedule', d: 'Programmé demain · 08:00' },
  ]
  return (
    <div className="absolute inset-0 bg-[#f7f5f0] px-3.5 pt-11">
      <div className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#d97757] text-[12px] font-black text-white">✳</span><p className="text-[16px] font-bold tracking-tight">Claude</p><span className="ml-auto rounded-full bg-black/[0.06] px-2 py-0.5 text-[9.5px] font-semibold text-neutral-600">Empire connecté</span></div>
      <div className="mt-4 space-y-2.5">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-[#e9e6df] px-3 py-2 text-[12px] leading-snug">
          {play ? <Typed text={ask} speed={26} delay={300} /> : ask}
        </motion.div>
        {s >= 1 && tools.map((x, i) => (
          <motion.div key={x.t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease, delay: i * 1.2 }} className={`${card} flex items-center gap-2 px-2.5 py-2`}>
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#111] text-[9px] font-black text-empire">E</span>
            <div className="min-w-0 flex-1"><p className="font-mono text-[10px] text-neutral-500">{x.t}</p><p className="text-[11.5px] font-semibold">{x.d}</p></div>
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 + i * 1.2, type: 'spring', stiffness: 400, damping: 14 }} className="flex h-4 w-4 items-center justify-center rounded-full bg-empire"><Check size={10} strokeWidth={3} /></motion.span>
          </motion.div>
        ))}
        {s >= 2 && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }} className="max-w-[92%] text-[12px] leading-snug text-neutral-800">
            C’est fait. Ton post est écrit à partir de ton reel et programmé demain à 8 h sur LinkedIn. Tu le retrouves dans ton calendrier Empire.
          </motion.div>
        )}
      </div>
      {s === 2 && <Big sub="écrit, programmé, sans ouvrir Empire">1 phrase à Claude</Big>}
    </div>
  )
}
