'use client'

/**
 * MAQUETTE V5 : les scènes « Abonnés en clients ».
 * La bonne fin sur chaque réseau (lien ou mot-clé) et son suivi, la réponse aux commentaires, la vente qui repart chaque semaine.
 */

import { AnimatePresence, motion } from 'framer-motion'
import { Bookmark, Check, ChevronLeft, Clapperboard, Compass, FileText, GalleryHorizontalEnd, Heart, Link2, Lock, MessageCircle, MoreHorizontal, Plus, RectangleVertical, RotateCw, Send, UserCheck, X } from 'lucide-react'
import { type Net } from '../maquette-v2/ui'
import { Aim, AppScreen, Avatar, Bubble, Clip, Count, Cursor, DmHeader, Img, Layer, Notif, Rise, Typed, card, ease, useAfter, useSeq, useSteps, type SceneProps } from './phone'
import { Big, Label, NetDot, Tick } from './scenes2'
import { realJob, captionedPosts, shortCaption, slugOf, useInsight, useProfile, type Profile } from './profile'

const A = '/maquette-v5'
const ME = `${A}/shoot-librairie.jpg`

/** Ce que les scènes reprennent du compte du visiteur : nom, @, photo, et son post le plus vu qui a une légende. */
function useMe() {
  const profile: Profile | null = useProfile()
  const top = profile ? captionedPosts(profile.posts)[0] ?? null : null
  return {
    profile,
    name: profile?.name || 'Toi',
    handle: profile?.handle || 'toi',
    /** Son métier quand le réseau le donne (titre LinkedIn, catégorie Instagram). */
    job: realJob(profile),
    photo: profile?.photo ?? null,
    top,
    caption: (max: number) => (top ? shortCaption(top.caption, max) : ''),
  }
}

/* ------------------------------------------------------------------ */
/* Lien ou mot-clé, et son suivi                                       */
/* ------------------------------------------------------------------ */

/** Les réseaux où un lien se clique dans le post. */
const CLICK: Net[] = ['linkedin', 'threads', 'twitter', 'facebook', 'youtube']
export const D_LINK = [4300, 1500, 1600, 2700, 4800]
export function LinkScene({ play, onDone }: SceneProps) {
  // L'ancienne étape « le lien part sur chaque réseau » est retirée : après l'activation, on passe au clic (étape 2).
  const step = useSteps(D_LINK, play, onDone)
  const s = step === 0 ? 0 : step + 1
  const on = useAfter(s === 0 && play, 1400) || s > 0
  // Avec son compte : son nom, sa photo, son post le plus vu, et un lien graab.me à son @.
  const me = useMe()
  const slug = me.profile ? slugOf(me.profile.handle) : 'rdv'
  const link = `graab.me/${slug}`
  const cal = me.profile ? `cal.com/${slug}` : 'cal.com/toi'
  const postText = me.caption(110) || '99 % de mes nouveaux abonnés me répondent, avec un seul message automatique.'
  return (
    <AnimatePresence initial={false}>
      {s < 3 ? (
        <Layer id="post" className="bg-[#f3f2ef] px-2.5 pt-11">
          <div className={`${card} mb-2 flex items-center gap-2.5 px-3 py-2`}>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition duration-300 ${on ? 'bg-empire' : 'bg-[#e9e8e3] text-neutral-400'}`}><Link2 size={15} /></span>
            <div className="min-w-0"><p className="text-[12.5px] font-semibold leading-tight">Promotion automatique</p><p className="whitespace-nowrap text-[10.5px] text-neutral-500">{on ? 'Activée : ton lien finit chaque post' : 'Ton lien à la fin de chaque post'}</p></div>
            <span data-cur="promo-switch" className={`ml-auto flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[2px] transition duration-300 ${on ? 'bg-[#111]' : 'bg-neutral-300'}`}><motion.i animate={{ x: on ? 16 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="block h-[18px] w-[18px] rounded-full bg-white shadow" /></span>
          </div>
          <div className={`${card} p-3.5`}>
            <div className="flex items-center gap-2.5"><Avatar name="toi" src={me.photo} fallback={ME} size={34} /><div className="min-w-0"><p className="truncate text-[12.5px] font-semibold leading-tight">{me.name}</p><p className="truncate text-[10px] text-neutral-500">{me.job || 'Ton post LinkedIn'}</p></div><span className="ml-auto"><NetDot n="linkedin" size={22} /></span></div>
            <p className="mt-2.5 line-clamp-3 text-[13.5px] leading-snug">{postText}</p>
            <p data-cur="post-link" className="mt-2 min-h-[20px] truncate text-[13.5px] font-semibold leading-snug text-[#0a66c2]">{on && <Typed text={`Réserve ton appel : ${link}`} speed={24} delay={250} />}</p>
            {on && <Rise delay={1.2} className="mt-1.5 flex w-fit items-center gap-1.5 rounded-full bg-empire px-2.5 py-1 text-[10.5px] font-semibold"><Link2 size={11} /> Ajouté par Empire, à la fin du post</Rise>}
          </div>
          {on && <Rise delay={1.9} className="mt-3 px-1 text-center text-[11.5px] leading-snug text-neutral-500">Tu l’actives une fois. Chaque post, sur chaque réseau, finit par ton lien.</Rise>}
          {/* Sans étiquette : le « Toi » tombait sur « ton lien finit chaque post ». */}
          {s === 0 && play && !on && <Aim to="promo-switch" from={[150, 330]} tone="person" label="" duration={0.9} delay={0.5} />}
          {s === 2 && <Aim to="post-link" from={[230, 470]} tone="person" label="Marie" dx={-20} duration={1} delay={0.1} />}
        </Layer>
      ) : s === 3 ? (
        /* Le lien quitte l'app : c'est Safari qui s'ouvre, pas le navigateur intégré. */
        <Layer id="leave" className="flex flex-col items-center justify-center bg-[#f2f2f7] px-6 text-center">
          <motion.span initial={{ scale: 0.5, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }} className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-white text-[#0a84ff] shadow-[0_10px_30px_rgba(0,0,0,0.12)]"><Compass size={38} strokeWidth={1.6} /></motion.span>
          <Rise delay={0.25} className="mt-5 text-[15px] font-semibold tracking-tight">Ouverture dans Safari</Rise>
          <Rise delay={0.4} className="mt-1 text-[12px] leading-snug text-neutral-500">Ton lien sort de l’app. Le clic est compté au passage.</Rise>
          <Rise delay={0.6} className="mt-5 flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3.5 py-2 text-[12px] font-semibold shadow-sm"><Link2 size={12} className="shrink-0" /> <span className="truncate">{link}</span> <span className="text-neutral-300">→</span> <Lock size={10} className="shrink-0" /> <span className="truncate">{cal}</span></Rise>
          <Rise delay={0.9} className="mt-3 flex items-center gap-1.5 rounded-full bg-[#111] px-3 py-1.5 text-[11px] font-semibold text-empire"><Check size={12} /> Clic n° 37 enregistré</Rise>
        </Layer>
      ) : s === 4 ? (
        <Layer id="safari" className="flex flex-col bg-white">
          <p className="flex items-center gap-0.5 px-3 pt-[30px] text-[10px] font-semibold text-neutral-500"><ChevronLeft size={11} /> LinkedIn</p>
          <div className="flex-1 px-4 pt-3">
            <div className="flex items-center gap-2.5"><Avatar name="toi" src={me.photo} fallback={ME} size={34} /><div className="min-w-0"><p className="truncate text-[12px] text-neutral-500">{me.name}</p><p className="text-[15px] font-bold leading-tight tracking-tight">Appel découverte · 30 min</p></div></div>
            <p className="mt-4 text-[11px] font-semibold text-neutral-500">Jeudi 14 mars</p>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[12px]">
              {['10:00', '11:30', '14:00', '15:30', '16:00', '17:30'].map((h, i) => <Rise key={h} cur={i === 2 ? 'slot' : undefined} delay={0.2 + i * 0.07} className={`rounded-lg border py-2.5 transition duration-300 ${i === 2 ? 'border-[#111] bg-[#111] font-semibold text-white delay-[1450ms]' : 'border-neutral-200'}`}>{h}</Rise>)}
            </div>
            <Rise delay={1.9} className="mt-3 flex items-center gap-2 rounded-xl bg-empire p-3 text-[12.5px] font-semibold"><Check size={14} /> Rendez-vous confirmé, jeudi à 14 h</Rise>
          </div>
          <div className="border-t border-neutral-200 bg-[#f7f7f8] px-3 pb-4 pt-2">
            <p className="flex items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-[11.5px] shadow-sm"><Lock size={10} /> {cal}</p>
            <div className="mt-2 flex items-center justify-between px-3 text-[#0a84ff]"><ChevronLeft size={18} /><ChevronLeft size={18} className="rotate-180 opacity-30" /><Send size={15} /><Bookmark size={15} /><Compass size={16} /></div>
          </div>
          <Aim to="slot" from={[110, 330]} tone="person" label="Marie" duration={0.8} delay={0.55} />
        </Layer>
      ) : (
        <Layer id="track">
          <AppScreen title="Ce que ton lien rapporte">
            {/* Les clics de la semaine, jour par jour, qui montent. */}
            <Rise className="rounded-2xl bg-[#111] p-3.5 text-white">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-empire text-black"><Link2 size={13} /></span>
                <p className="min-w-0 truncate text-[11.5px] font-semibold">{link}</p>
              </div>
              <p className="mt-2.5 text-[34px] font-semibold leading-none tracking-tight"><Count to={37} ms={900} delay={300} /> <span className="text-[13px] font-medium text-neutral-400">clics cette semaine</span></p>
              <div className="mt-3 flex h-14 items-end gap-1.5">
                {[4, 7, 3, 9, 5, 6, 3].map((v, i) => (
                  <div key={i} className="flex h-full flex-1 flex-col items-center justify-end">
                    <motion.span initial={{ height: 0 }} animate={{ height: `${v * 10}%` }} transition={{ duration: 0.6, ease, delay: 0.4 + i * 0.08 }} className={`w-full rounded-[4px] ${i === 3 ? 'bg-empire' : 'bg-white/25'}`} />
                  </div>
                ))}
              </div>
              <div className="mt-1 flex gap-1.5 text-center text-[9px] text-neutral-500">{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i} className="flex-1">{d}</span>)}</div>
            </Rise>
            {/* Du clic à la vente : chaque marche s'allume. */}
            <Rise delay={1.1} className={`${card} flex items-center justify-between gap-1 p-3`}>
              {[{ n: 37, l: 'clics' }, { n: 3, l: 'rendez-vous' }, { n: 1, l: 'vente', lime: true }].map((x, i) => (
                <div key={x.l} className="flex flex-1 items-center gap-1">
                  <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.45, delay: 1.2 + i * 0.35 }} className="flex-1 text-center">
                    <p className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full text-[16px] font-semibold tabular-nums ${x.lime ? 'bg-empire text-black' : 'bg-[#f1f1ec] text-black'}`}>{x.n}</p>
                    <p className="mt-1 text-[10px] font-medium text-neutral-500">{x.l}</p>
                  </motion.div>
                  {i < 2 && <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.3, delay: 1.35 + i * 0.35 }} className="mb-4 h-[2px] w-4 origin-left bg-neutral-300" />}
                </div>
              ))}
            </Rise>
            {/* Le post qui a amené la vente, et les réseaux d'où viennent les clics. */}
            <Rise delay={2.3} className={`${card} flex items-center gap-2.5 p-2.5`}>
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#f1f1ec]">
                {me.top?.thumb ? <Img src={me.top.thumb} fallback={ME} className="h-full w-full object-cover" /> : <Img src={ME} fallback={ME} className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11.5px] font-semibold">« {me.caption(34) || '99 % de mes nouveaux abonnés…'} »</p>
                <p className="mt-0.5 flex items-center gap-1 text-[10px] text-neutral-500"><NetDot n="linkedin" size={14} /> 21 <NetDot n="instagram" size={14} /> 9 <NetDot n="threads" size={14} /> 7</p>
              </div>
              <p className="shrink-0 rounded-full bg-empire px-2 py-1 text-[12px] font-semibold"><Count to={800} ms={800} delay={2500} /> €</p>
            </Rise>
          </AppScreen>
        </Layer>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ */
/* Mot commenté                                                        */
/* ------------------------------------------------------------------ */

const COMMENTS: { who: string; text: string; reply: string; at: number }[] = [
  { who: 'marie.guibaud', text: 'PROMPT', reply: 'C’est envoyé en privé, Marie.', at: 900 },
  { who: 'theo.b', text: 'prompt stp', reply: 'Envoyé en privé, Théo.', at: 2300 },
  { who: 'ines.rh', text: 'PROMPT', reply: 'Envoyé en privé, Inès.', at: 3300 },
]
export const D_KEYWORD = [2400, 4800, 6200, 4400, 3000]
export function KeywordScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_KEYWORD, play, onDone)
  const shown = useSeq(s === 1, COMMENTS.map((c) => c.at))
  // La conversation privée : abonnement, email, ressource, puis la question ouverte.
  const a = useSeq(s === 2, [100, 600, 2200, 3200, 4700])
  const b = useSeq(s === 3, [300, 1900])
  const dm = s === 2 ? a : s >= 3 ? 5 + b : 0
  // Avec son compte : le mot est commenté sous son post le plus vu, et la conversation part de son @.
  const me = useMe()
  const profile = me.profile
  return (
    <>
      <AnimatePresence initial={false}>
        {s < 2 ? (
          <Layer id="reel" className="bg-black">
            {/* Une vraie vidéo verticale, jamais sa vignette de post (son texte incrusté passait sous la légende). Le poster évite l'écran noir au chargement. */}
            <Clip src={`${A}/efface.mp4`} poster={`${A}/efface.jpg`} />
            <div className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-black/80 to-transparent" />
            <div className="absolute bottom-[104px] right-2.5 flex flex-col items-center gap-3.5 text-white">
              <span className="flex flex-col items-center text-[9.5px] font-semibold"><Heart size={22} />{profile ? '' : '1 204'}</span>
              <span data-cur="reel-comment" className="flex flex-col items-center text-[9.5px] font-semibold"><MessageCircle size={22} />{profile ? '' : '86'}</span>
              <Send size={21} /><Bookmark size={21} />
            </div>
            <div className="absolute inset-x-3 bottom-4 text-white">
              <div className="flex min-w-0 items-center gap-2"><Avatar name="toi" src={me.photo} fallback={ME} size={26} /><p className="truncate text-[12px] font-semibold">{me.profile ? me.name : me.handle}</p></div>
              <p className="mt-1.5 text-[12.5px] leading-snug">Commente <b className="rounded bg-empire px-1 text-black">PROMPT</b> et je t’envoie la méthode.</p>
            </div>
            {s === 0 && <Aim to="reel-comment" from={[80, 300]} tone="person" label="Marie" side="left" dy={-8} duration={1.1} delay={0.7} />}
            <div className={`absolute inset-0 bg-black transition-opacity duration-500 ${s === 1 ? 'opacity-45' : 'opacity-0'}`} />
            <AnimatePresence>
              {s === 1 && (
                <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.5, ease }} className="absolute inset-x-0 bottom-0 flex h-[70%] flex-col rounded-t-[22px] bg-white shadow-[0_-12px_40px_rgba(0,0,0,0.3)]">
                  <span className="mx-auto mt-2 block h-1 w-9 rounded-full bg-neutral-300" />
                  <p className="mt-2 border-b border-neutral-100 pb-2.5 text-center text-[12px] font-semibold">Commentaires</p>
                  <div className="flex-1 space-y-3 overflow-hidden px-3.5 pt-3">
                    {COMMENTS.map((c, i) => (
                      <Rise key={c.who} delay={i * 0.25}>
                        <div className="flex items-start gap-2.5">
                          <Avatar name={c.who} size={28} />
                          <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold">{c.who} <span className="font-normal text-neutral-400">2 min</span></p><p className="text-[12.5px]">{c.text}</p></div>
                          <Heart size={12} className="mt-1 text-neutral-400" />
                        </div>
                        {shown > i && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ duration: 0.35, ease }} className="ml-[38px] mt-2 flex items-start gap-2 overflow-hidden">
                            <Avatar name="toi" src={me.photo} fallback={ME} size={22} />
                            <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 text-[11px] font-semibold"><span className="truncate">{me.profile ? me.name : me.handle}</span> <span className="rounded bg-neutral-100 px-1 text-[9px] font-medium text-neutral-500">Auteur</span></p><p className="text-[12.5px]"><Typed text={c.reply} speed={i === 0 ? 30 : 16} /></p></div>
                          </motion.div>
                        )}
                      </Rise>
                    ))}
                  </div>
                  <p className="mx-3 mb-3 rounded-full border border-neutral-200 px-3.5 py-2 text-[11.5px] text-neutral-400">Empire répond à ta place…</p>
                </motion.div>
              )}
            </AnimatePresence>
          </Layer>
        ) : (
          <Layer id="dm" className="flex flex-col bg-white">
            <DmHeader name="marie.guibaud" />
            <div className="flex flex-1 flex-col justify-end gap-1.5 overflow-hidden p-3">
              {dm >= 1 && <Rise className="mx-auto w-fit rounded-full bg-neutral-100 px-2.5 py-1 text-[10px] text-neutral-500">A commenté « PROMPT » sous ton reel</Rise>}
              {dm >= 2 && <Bubble me>Salut Marie ! Abonne-toi à mon compte et je t’envoie le prompt.</Bubble>}
              {dm >= 2 && profile && (
                <Rise delay={0.3} className="flex items-center justify-end gap-1.5 text-right text-[10px] text-neutral-400">
                  {profile.photo && <Img src={profile.photo} fallback={ME} className="h-4 w-4 rounded-full object-cover" />}
                  <span className="truncate">Envoyé depuis @{profile.handle} par Empire</span>
                </Rise>
              )}
              {dm >= 3 && <Rise className="mx-auto flex w-fit items-center gap-1.5 rounded-full bg-empire px-2.5 py-1 text-[10px] font-semibold"><UserCheck size={11} /> Marie s’est abonnée · vérifié par Empire</Rise>}
              {dm >= 4 && <Bubble me>Parfait. Ton email, pour te l’envoyer aussi ?</Bubble>}
              {dm >= 5 && <Bubble>marie@guibaud-conseil.fr</Bubble>}
              {dm >= 6 && (
                <Rise className="ml-auto w-[80%] overflow-hidden rounded-[20px] border border-neutral-200">
                  <div className="flex h-[58px] flex-col justify-end bg-empire p-3"><span className="text-[9px] font-semibold uppercase tracking-wider">PDF · 4 pages</span><span className="text-[16px] font-black leading-none tracking-tight">Le prompt</span></div>
                  <div className="flex items-center gap-2 p-2.5"><Link2 size={13} /><span className="text-[12px] font-semibold">graab.me/prompt</span><span className="ml-auto rounded-full bg-[#111] px-3 py-1 text-[10.5px] font-semibold text-white">Ouvrir</span></div>
                </Rise>
              )}
              {dm >= 7 && <Bubble me>Est-ce que je peux faire autre chose pour toi ?</Bubble>}
            </div>
            <p className="mx-3 mb-3 rounded-full border border-neutral-300 px-4 py-2.5 text-[11.5px] text-neutral-400">Empire répond à ta place…</p>
          </Layer>
        )}
      </AnimatePresence>
      <Notif show={s === 4} title="Nouveau lead · Marie" body="Abonnée · email récupéré" />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Newsletter                                                          */
/* ------------------------------------------------------------------ */

const SUB = `${A}/mail/substack.png`
const WEEK: { day: string; kind: string; title: string; state: string; img?: string }[] = [
  { day: 'Mar', kind: 'Reel', title: 'Pourquoi LEGO a failli couler', state: 'Publié', img: `${A}/reac-lego.jpg` },
  { day: 'Jeu', kind: 'Newsletter', title: 'LEGO ne vend pas des briques', state: 'Prête' },
  { day: 'Ven', kind: 'Post LinkedIn', title: '99 % de mes nouveaux abonnés me répondent', state: 'Programmé' },
]
const MAIL_STATS: { label: string; n: number; w: string; lime?: boolean }[] = [
  { label: 'Abonnés qui l’ont reçue', n: 1240, w: '100%' },
  { label: 'Ouvertures', n: 512, w: '41%' },
  { label: 'Clics sur ton lien', n: 64, w: '18%' },
  { label: 'Rendez-vous pris', n: 4, w: '9%', lime: true },
]
export const D_MAIL = [5200, 2600, 4800, 5000]
export function MailScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_MAIL, play, onDone)
  // Dans le calendrier : le curseur sélectionne la newsletter, le volet s'ouvre, il clique Publier.
  const n = useSeq(s === 0 && play, [1500, 2100, 4300])
  // Avec son compte : la newsletter est écrite depuis son post le plus vu, signée de son nom.
  const me = useMe()
  const mineTitle = me.caption(48)
  const ins = useInsight()
  const week = me.top
    ? WEEK.map((w, i) => {
      if (i === 0) return { ...w, title: me.caption(60), img: me.top!.thumb }
      if (i === 1) return { ...w, title: (ins.value?.newsletter?.subject) || mineTitle }
      // Le post LinkedIn : son 2e post le plus vu, pas l'exemple de Kevin.
      const second = me.profile ? captionedPosts(me.profile.posts).sort((a, b) => b.views - a.views)[1] : null
      return second ? { ...w, title: shortCaption(second.caption, 60) } : w
    })
    : WEEK
  // L'objet écrit par Empire pour son post, quand il est là ; sinon le début de son post.
  const nlTitle = (me.profile && ins.value?.newsletter?.subject) || mineTitle || 'LEGO ne vend pas des briques'
  return (
    <AnimatePresence initial={false}>
      {s === 0 ? (
        <Layer id="cal">
          <AppScreen title="Calendrier">
            <Label>Cette semaine</Label>
            {week.map((w, i) => (
              <Rise key={w.day} cur={`cal-${i}`} delay={0.1 + i * 0.15} className={`${card} flex items-center gap-2.5 p-2.5 transition duration-300 ${n >= 1 && i === 1 ? '!ring-2 !ring-[#111]' : ''} ${n >= 1 && i !== 1 ? 'opacity-40' : ''}`}>
                <span className="w-7 shrink-0 text-center text-[10.5px] font-semibold text-neutral-500">{w.day}</span>
                {w.img ? <Img src={w.img} fallback={`${A}/reac-lego.jpg`} className="h-[38px] w-[30px] shrink-0 rounded-md object-cover" /> : (i === 1 ? <img src={SUB} alt="" className="h-[38px] w-[30px] shrink-0 rounded-md object-contain bg-[#fff4ec] p-1 ring-1 ring-[#ff6719]/25" /> : <span className="flex h-[38px] w-[30px] shrink-0 items-center justify-center rounded-md bg-[#f1f1ec]"><NetDot n="linkedin" size={18} /></span>)}
                <div className="min-w-0 flex-1"><p className="text-[10px] font-semibold text-neutral-500">{w.kind}</p><p className="line-clamp-2 text-[11.5px] font-semibold leading-tight">{w.title}</p></div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${i === 1 ? 'bg-empire text-black' : 'bg-[#f1f1ec] text-neutral-500'}`}>{w.state}</span>
              </Rise>
            ))}
          </AppScreen>
          <AnimatePresence>
            {n >= 2 && (
              <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.5, ease }} className="absolute inset-x-0 bottom-0 rounded-t-[24px] bg-white p-4 pb-5 shadow-[0_-14px_40px_rgba(0,0,0,0.18)]">
                <span className="mx-auto block h-1 w-9 rounded-full bg-neutral-300" />
                <p className="mt-3 text-[15px] font-bold tracking-tight">Publier ta newsletter</p>
                <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#fff4ec] p-3 ring-1 ring-[#ff6719]/30">
                  <img src={SUB} alt="" className="h-9 w-9 rounded-lg" />
                  <div><p className="text-[13px] font-semibold leading-tight">Substack</p><p className="text-[10.5px] text-neutral-500">Gratuit · envoyée par email à tes abonnés</p></div>
                  <span className="ml-auto"><Tick delay={0.5} /></span>
                </div>
                <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-neutral-600"><Link2 size={12} /> Ton lien suivi graab.me/rdv est déjà dedans</p>
                <motion.p data-cur="mail-publish" animate={n >= 3 ? { scale: [1, 0.94, 1] } : {}} transition={{ duration: 0.3 }} className={`mt-3 rounded-full py-3 text-center text-[14px] font-semibold transition-colors duration-300 ${n >= 3 ? 'bg-empire text-black' : 'bg-[#111] text-white'}`}>{n >= 3 ? 'Publication…' : 'Publier'}</motion.p>
              </motion.div>
            )}
          </AnimatePresence>
          {n < 2 && <Aim key="a" to="cal-1" from={[240, 540]} duration={0.9} delay={0.55} />}
          {n >= 2 && <Aim key="b" to="mail-publish" from="cal-1" duration={1} delay={1.15} />}
        </Layer>
      ) : s === 1 ? (
        /* Le trajet : d'Empire à Substack, sans que tu ouvres Substack. */
        <Layer id="send" className="flex flex-col items-center justify-center bg-[#f4f4f0] px-6 text-center">
          <div className="flex items-center gap-3">
            <motion.span initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-[#111] text-[26px] font-black text-empire shadow-[0_10px_30px_rgba(0,0,0,0.2)]">E</motion.span>
            <span className="relative flex h-1 w-[72px] items-center overflow-hidden rounded-full bg-black/10">
              {[0, 1, 2].map((k) => <motion.i key={k} initial={{ x: -12 }} animate={{ x: 84 }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.3, ease: 'linear' }} className="absolute block h-1 w-3 rounded-full bg-[#ff6719]" />)}
            </span>
            <motion.img src={SUB} alt="" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: [0.7, 1, 1, 1.12, 1], opacity: 1 }} transition={{ duration: 2, times: [0, 0.2, 0.7, 0.85, 1] }} className="h-16 w-16 rounded-[18px] shadow-[0_10px_30px_rgba(255,103,25,0.35)]" />
          </div>
          <Rise delay={0.3} className="mt-6 text-[15px] font-semibold tracking-tight">Empire publie sur Substack</Rise>
          <Rise delay={0.5} className="mt-1 text-[12px] leading-snug text-neutral-500">Le titre, le texte, ton bouton et ton lien suivi partent d’un coup.</Rise>
          <Rise delay={1.5} className="mt-5 flex items-center gap-2 rounded-full bg-[#111] px-3.5 py-2 text-[12px] font-semibold text-empire"><Tick delay={1.6} /> En ligne, et envoyée par email</Rise>
        </Layer>
      ) : s === 2 ? (
        /* La page Substack, comme tes abonnés la lisent. */
        <Layer id="substack" className="flex flex-col bg-white">
          <div className="flex items-center gap-2 border-b border-neutral-200 px-4 pb-2.5 pt-10">
            <img src={SUB} alt="" className="h-6 w-6 rounded-md" />
            <p className="text-[13px] font-bold tracking-tight">Ta newsletter</p>
            <span className="ml-auto rounded-full bg-[#ff6719] px-3 py-1 text-[10.5px] font-semibold text-white">S’abonner</span>
          </div>
          <div className="flex-1 px-4 pt-4">
            <Rise className="line-clamp-3 font-serif text-[23px] font-bold leading-[1.1] tracking-tight">{nlTitle}</Rise>
            <Rise delay={0.15} className="mt-1.5 text-[13px] leading-snug text-neutral-500">{me.top ? 'Ton post le plus vu, en version longue, et ce que ça change pour tes lecteurs.' : 'Ce qui a sauvé LEGO en 2004, et ce que ça change pour ta boîte.'}</Rise>
            <Rise delay={0.3} className="mt-3 flex items-center gap-2.5 border-b border-neutral-200 pb-3"><Avatar name="toi" src={me.photo} fallback={ME} size={30} /><div className="min-w-0"><p className="truncate text-[11.5px] font-semibold leading-tight">{me.name}</p><p className="text-[10.5px] text-neutral-500">à l’instant · 3 min de lecture</p></div></Rise>
            <p className="mt-3 min-h-[76px] line-clamp-4 font-serif text-[14px] leading-relaxed text-neutral-800"><Typed text={me.caption(130) || 'En 2004, LEGO est au bord de la faillite. Ce qui l’a sauvé : arrêter de vendre des briques, et vendre des histoires.'} speed={16} delay={700} /></p>
            <Rise delay={2.6} className="mt-2 rounded-lg bg-[#ff6719] px-4 py-2.5 text-center text-[13px] font-semibold text-white">Réserver un appel</Rise>
            <Rise delay={2.9} className="mx-auto mt-1.5 flex w-fit items-center gap-1.5 rounded-full bg-empire px-2.5 py-1 text-[10.5px] font-semibold"><Link2 size={11} /> graab.me/rdv · lien suivi par Empire</Rise>
          </div>
          <Rise delay={3.2} className="mx-4 mb-4 flex items-center gap-2 rounded-xl bg-[#f4f4f0] px-3 py-2 text-[11.5px] font-semibold"><Tick delay={3.3} /> Envoyée à tes 1 240 abonnés</Rise>
        </Layer>
      ) : (
        <Layer id="stats">
          <AppScreen title="Ta newsletter">
            <Rise className={`${card} flex items-center gap-2.5 p-3`}>
              <img src={SUB} alt="" className="h-8 w-8 rounded-lg" />
              <div className="min-w-0"><p className="truncate text-[13px] font-semibold leading-tight">{nlTitle}</p><p className="text-[10.5px] text-neutral-500">Publiée sur Substack, depuis Empire</p></div>
              <span className="ml-auto"><Tick delay={0.3} /></span>
            </Rise>
            <Rise delay={0.2} className={`${card} space-y-2.5 p-3`}>
              {MAIL_STATS.map((f, i) => (
                <div key={f.label}>
                  <p className="flex items-baseline justify-between text-[11.5px] font-medium text-neutral-600">{f.label}<b className="text-[15px] font-semibold tabular-nums text-black"><Count to={f.n} ms={800} delay={500 + i * 500} /></b></p>
                  <div className="mt-1 h-2 rounded-full bg-[#f1f1ec]"><motion.div initial={{ width: 0 }} animate={{ width: f.w }} transition={{ duration: 0.8, ease, delay: 0.5 + i * 0.5 }} className={`h-full rounded-full ${f.lime ? 'bg-empire ring-1 ring-black/10' : 'bg-[#111]'}`} /></div>
                </div>
              ))}
            </Rise>
            <Big sub="avec une seule newsletter, écrite depuis ton reel"><Count to={4} ms={700} delay={2300} /> rendez-vous</Big>
          </AppScreen>
        </Layer>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ */
/* Vente automatique                                                   */
/* ------------------------------------------------------------------ */

type SaleKind = 'carousel' | 'reel' | 'post' | 'story'
const SALE: Record<SaleKind, { name: string; short: string; Icon: typeof FileText; tone: string; nets: Net[] }> = {
  carousel: { name: 'Carrousel de vente', short: 'Carrousel', Icon: GalleryHorizontalEnd, tone: 'bg-[#111] text-white', nets: ['instagram', 'linkedin'] },
  reel: { name: 'Reel de vente', short: 'Reel', Icon: Clapperboard, tone: 'bg-empire text-black', nets: ['instagram', 'tiktok', 'youtube'] },
  post: { name: 'Post de vente', short: 'Post', Icon: FileText, tone: 'bg-white text-black ring-1 ring-black/15', nets: ['linkedin', 'threads', 'twitter'] },
  story: { name: 'Story de vente', short: 'Story', Icon: RectangleVertical, tone: 'bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] text-white', nets: ['instagram', 'facebook'] },
}
const KINDS: SaleKind[] = ['carousel', 'reel', 'post', 'story']
const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
/** La semaine type : un post le lundi, le carrousel le mardi, une story le mercredi, le reel le jeudi, une story le samedi. */
const WEEK_PLAN: (SaleKind | null)[] = ['post', 'carousel', 'story', 'reel', null, 'story', null]
const WEEK_ROWS: [string, SaleKind][] = [['Lundi', 'post'], ['Mardi', 'carousel'], ['Mercredi', 'story'], ['Jeudi', 'reel'], ['Samedi', 'story']]
function KindIcon({ k, size = 28 }: { k: SaleKind; size?: number }) {
  const { Icon, tone } = SALE[k]
  return <span style={{ width: size, height: size }} className={`flex shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon size={Math.round(size * 0.52)} /></span>
}
/** Le mois : chaque semaine reçoit les mêmes contenus de vente, rangés tout seuls. */
function SaleMonth() {
  return (
    <div className={`${card} p-2.5`}>
      <div className="grid grid-cols-[30px_repeat(7,minmax(0,1fr))] gap-1 text-center text-[9.5px] text-neutral-400"><span />{DAYS.map((d, i) => <span key={i}>{d}</span>)}</div>
      {[0, 1, 2, 3].map((w) => (
        <div key={w} className="mt-1 grid grid-cols-[30px_repeat(7,minmax(0,1fr))] items-center gap-1">
          <span data-cur={`wk-${w}`} className="text-[9.5px] font-semibold text-neutral-500">S{w + 1}</span>
          {WEEK_PLAN.map((k, i) => (
            <span key={i} className="flex h-[27px] items-center justify-center rounded-md bg-[#f4f4f0]">
              {k && <motion.span initial={{ scale: 0, y: -8 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 20, delay: 0.55 + w * 0.6 + i * 0.06 }}><KindIcon k={k} size={25} /></motion.span>}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
/** Le curseur de la personne coche les quatre contenus l'un après l'autre, puis passe la story à 2 par semaine. */
function SaleCursor({ n, on }: { n: number; on: boolean }) {
  // Sans étiquette : le « Toi » se posait sur le texte de l'interrupteur et des cartes.
  if (!on) return <Aim key="sw" to="sale-switch" from={[236, 520]} tone="person" label="" duration={0.9} delay={0.4} />
  if (n >= 5) return null
  const to = n < 4 ? `sale-${n}` : 'sale-plus'
  const from: string | [number, number] = n === 0 ? 'sale-switch' : `sale-${n - 1}`
  return <Aim key={n} to={to} from={from} tone="person" label="" dy={n < 4 ? -24 : 0} duration={n === 0 ? 0.65 : 0.5} delay={n === 0 ? 0.3 : 0.22} />
}
export const D_SALES = [6600, 4800, 3800, 3800, 4400]
export function SalesScene({ play, onDone }: SceneProps) {
  const s = useSteps(D_SALES, play, onDone)
  const on = useAfter(s === 0 && play, 1500) || s > 0
  const n = useSeq(s === 0 && play, [2300, 3080, 3860, 4640, 5420])
  // Avec son compte : le carrousel et la story de vente reprennent ses posts les plus vus, sous son @ et avec sa photo.
  const me = useMe()
  const posts = me.profile?.posts ?? []
  // Sa photo de profil plutôt qu'un de ses posts (un post peut montrer d'autres gens, ou un écran) : c'est lui qui vend.
  const carouselImg = me.photo ?? posts[0]?.thumb ?? `${A}/ig/ig-hero.jpg`
  const storyImg = me.photo ?? posts[1]?.thumb ?? posts[0]?.thumb ?? `${A}/ig/ig2.jpg`
  const saleLink = me.profile ? `graab.me/${slugOf(me.profile.handle)}` : 'graab.me/demo'
  return (
    <AnimatePresence initial={false}>
      {s === 0 ? (
        <Layer id="choose">
          <AppScreen title="Vente automatique">
            <div className={`${card} flex items-center gap-2.5 p-2.5`}>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition duration-300 ${on ? 'bg-empire' : 'bg-[#e9e8e3] text-neutral-400'}`}><RotateCw size={16} /></span>
              <div className="min-w-0"><p className="text-[12.5px] font-semibold leading-tight">Vente automatique</p><p className="whitespace-nowrap text-[10.5px] text-neutral-500">{on ? 'Activée : Empire vend chaque semaine' : 'Empire vend pour toi, chaque semaine'}</p></div>
              <span data-cur="sale-switch" className={`ml-auto flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[2px] transition duration-300 ${on ? 'bg-[#111]' : 'bg-neutral-300'}`}><motion.i animate={{ x: on ? 16 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="block h-[18px] w-[18px] rounded-full bg-white shadow" /></span>
            </div>
            <div className={`${card} flex items-center gap-2.5 p-2.5`}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#111] text-empire"><Link2 size={16} /></span>
              <div className="min-w-0"><p className="text-[10.5px] text-neutral-500">Tu vends ta démo</p><p className="truncate text-[12.5px] font-semibold leading-tight">{saleLink}</p></div>
              <span className="ml-auto shrink-0 rounded-full bg-empire px-2 py-1 text-[10px] font-semibold">Mot : DEMO</span>
            </div>
            <Label>Tu choisis ce qu’Empire publie pour vendre</Label>
            <div className={`grid grid-cols-2 gap-2 transition duration-300 ${on ? '' : 'pointer-events-none opacity-40'}`}>
              {KINDS.map((k, i) => {
                const picked = n > i
                const twice = k === 'story' && n >= 5
                return (
                  <div key={k} data-cur={`sale-${i}`} className={`${card} relative p-2.5 transition duration-200 ${picked ? '!ring-2 !ring-[#111]' : ''}`}>
                    <div className={`transition duration-200 ${picked ? '' : 'opacity-45 grayscale'}`}><KindIcon k={k} size={32} /></div>
                    <p className="mt-2 text-[12px] font-semibold leading-tight">{SALE[k].name}</p>
                    <p className="mt-1 flex h-[20px] items-center gap-1.5 text-[10.5px] text-neutral-500">
                      {picked ? <motion.b key={twice ? 2 : 1} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="font-semibold text-black">{twice ? '2 par semaine' : '1 par semaine'}</motion.b> : 'Pas choisi'}
                      {picked && k === 'story' && <span data-cur="sale-plus" className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#f1f1ec] text-black"><Plus size={11} strokeWidth={3} /></span>}
                    </p>
                    {picked && <span className="absolute right-2 top-2"><Tick /></span>}
                  </div>
                )
              })}
            </div>
            {n >= 5 && <Rise className="rounded-2xl bg-[#111] p-3 text-white"><p className="flex items-center gap-2 text-[12.5px] font-semibold leading-snug"><Tick /> C’est réglé. Empire les crée, les programme et les republie chaque semaine.</p></Rise>}
            {play && <SaleCursor n={n} on={on} />}
          </AppScreen>
        </Layer>
      ) : s === 1 ? (
        <Layer id="cal">
          <AppScreen title="Calendrier">
            <Label>Empire les range dans ton calendrier, tout seul</Label>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5">{KINDS.map((k) => <span key={k} className="flex items-center gap-1.5 text-[10.5px] font-semibold"><KindIcon k={k} size={18} />{SALE[k].short}</span>)}</div>
            <SaleMonth />
            <Rise delay={3.1} className={`${card} p-3`}>
              <p className="flex items-center gap-2 text-[12.5px] font-semibold"><RotateCw size={13} /> Chaque semaine, sur tes 7 réseaux</p>
              <div className="mt-2 flex items-center gap-1.5">{(['instagram', 'linkedin', 'tiktok', 'youtube', 'threads', 'twitter', 'facebook'] as Net[]).map((net, i) => <motion.span key={net} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 3.3 + i * 0.08 }}><NetDot n={net} size={24} /></motion.span>)}</div>
            </Rise>
            <Aim to={['wk-0', 'wk-1', 'wk-2', 'wk-3']} from={[150, 150]} dx={130} side="left" duration={2.4} delay={0.25} click={false} />
          </AppScreen>
        </Layer>
      ) : s === 2 ? (
        /* Exemple 1 : le carrousel de vente du mardi, dans le fil Instagram. */
        <Layer id="feed" className="bg-white">
          <div className="flex items-center gap-2 px-3 pb-2 pt-11"><Avatar name="toi" src={me.photo} fallback={ME} size={28} /><p className="truncate text-[12.5px] font-semibold">{me.profile ? me.name : me.handle}</p><MoreHorizontal size={16} className="ml-auto shrink-0" /></div>
          <div className="relative h-[330px] w-full overflow-hidden bg-black">
            <Img src={carouselImg} fallback={`${A}/shoot-veste.jpg`} className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-14"><p className="text-[21px] font-black leading-[1.05] tracking-tight text-white">Je prends 2 nouveaux clients ce mois-ci.</p></div>
            <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">1/5</span>
            <Rise delay={0.5} className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-empire px-2.5 py-1 text-[10.5px] font-semibold text-black"><RotateCw size={11} /> Carrousel de vente · mardi</Rise>
          </div>
          <div className="relative flex items-center gap-3.5 px-3 pt-2.5"><Heart size={21} /><MessageCircle size={21} /><Send size={20} /><span className="absolute inset-x-0 top-[18px] flex justify-center gap-1">{[0, 1, 2, 3, 4].map((d) => <i key={d} className={`block h-[5px] w-[5px] rounded-full ${d === 0 ? 'bg-[#3797f0]' : 'bg-neutral-300'}`} />)}</span><Bookmark size={20} className="ml-auto" /></div>
          <p className="px-3 pt-2 text-[12.5px] leading-snug"><b>{me.profile ? me.name : me.handle}</b> Si tu veux qu’on regarde ton compte ensemble, commente <b className="rounded bg-empire px-1">DEMO</b> et je t’envoie le lien.</p>
          <Rise delay={1.6} className="mx-3 mt-2.5 flex items-center gap-2 rounded-xl bg-[#f4f4f0] px-3 py-2 text-[11.5px] font-semibold"><Tick delay={1.7} /> Publié tout seul, avec ton mot à commenter</Rise>
        </Layer>
      ) : s === 3 ? (
        /* Exemple 2 : la story de vente, comme on la voit sur Instagram. */
        <Layer id="story" className="bg-black text-white">
          <Img src={storyImg} fallback={`${A}/shoot-cafe.jpg`} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/60 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="absolute inset-x-2 top-9 flex gap-1">
            <span className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/40"><motion.i initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 3.8, ease: 'linear' }} className="block h-full bg-white" /></span>
            <span className="h-[2px] flex-1 rounded-full bg-white/40" />
          </div>
          <div className="absolute inset-x-3 top-[46px] flex items-center gap-2">
            <Avatar name="toi" src={me.photo} fallback={ME} size={28} /><p className="min-w-0 truncate text-[12px] font-semibold">{me.profile ? me.name : me.handle} <span className="font-normal text-white/70">à l’instant</span></p>
            <MoreHorizontal size={16} className="ml-auto" /><X size={18} />
          </div>
          <Rise delay={0.5} className="absolute left-3 top-[86px] flex items-center gap-1.5 rounded-full bg-empire px-2.5 py-1 text-[10.5px] font-semibold text-black"><RotateCw size={11} /> Story de vente · mercredi et samedi</Rise>
          <motion.p initial={{ opacity: 0, scale: 0.8, rotate: -6 }} animate={{ opacity: 1, scale: 1, rotate: -3 }} transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.9 }} className="absolute left-5 top-[330px] max-w-[210px] rounded-lg bg-white px-3 py-2 text-[17px] font-black leading-tight tracking-tight text-black shadow-lg">2 places pour une démo cette semaine</motion.p>
          <div className="absolute inset-x-0 top-[420px] flex justify-center"><motion.p data-cur="story-link" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 1.5 }} className="flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-3.5 py-2 text-[12.5px] font-bold text-[#0a66c2] shadow-lg"><Link2 size={13} /> RÉSERVER MA DÉMO</motion.p></div>
          <div className="absolute inset-x-3 bottom-4 flex items-center gap-3">
            <p className="flex-1 rounded-full border border-white/60 px-4 py-2 text-[11.5px] text-white/80">Envoyer un message</p><Heart size={22} /><Send size={21} />
          </div>
          <Aim to="story-link" from={[240, 560]} tone="person" label="Marie" duration={1} delay={2.2} />
        </Layer>
      ) : (
        <Layer id="bilan">
          <AppScreen title="Vente automatique">
            <Label>Cette semaine, publié sans toi</Label>
            <div className={`${card} divide-y divide-black/[0.05]`}>
              {WEEK_ROWS.map(([day, k], i) => (
                <motion.div key={day} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease, delay: 0.15 + i * 0.22 }} className="flex h-[44px] items-center gap-2.5 px-2.5">
                  <KindIcon k={k} size={28} />
                  <p className="text-[12px] font-semibold leading-tight">{SALE[k].name}<span className="block text-[10px] font-normal text-neutral-500">{day}</span></p>
                  <span className="ml-auto flex items-center gap-2"><span className="flex -space-x-1">{SALE[k].nets.map((net) => <NetDot key={net} n={net} size={18} />)}</span><Tick delay={0.4 + i * 0.22} /></span>
                </motion.div>
              ))}
            </div>
            <Big sub="ce mois-ci, sans rien publier toi-même"><Count to={3} ms={700} delay={1600} /> démos réservées</Big>
          </AppScreen>
        </Layer>
      )}
    </AnimatePresence>
  )
}
