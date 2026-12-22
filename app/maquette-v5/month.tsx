'use client'
import { useProfile, shortCaption } from './profile'
import { MouseArrow } from './gesture'

/* Avant / Après façon Cursor : une fenêtre d'app, un calendrier du « monde d'avant » (vide, coûteux).
   Au scroll, plusieurs curseurs « Empire » posent un contenu par jour, publié sur les 7 réseaux. */

import { useCallback, useLayoutEffect, useRef } from 'react'
import { CalendarCheck, Phone, Play, Scissors } from 'lucide-react'

type NetKey = 'linkedin' | 'youtube' | 'instagram' | 'tiktok' | 'x' | 'threads' | 'newsletter' | 'facebook'

const NET_KEYS: NetKey[] = ['instagram','facebook','tiktok','youtube','linkedin','threads','x']

type LeftCellData =
  | { type: 'tool'; logo: string; name: string; cost: number }
  | { type: 'post'; net: NetKey; views: number }
  | { type: 'empty' }

// Thirty days. The paid tools and the two posts stay sparse on purpose.
const LEFT_DAYS: LeftCellData[] = [
  { type: 'tool', logo: '/tools/chatgpt.png', name: 'ChatGPT', cost: 20 },
  { type: 'empty' },
  { type: 'post', net: 'linkedin', views: 142 },
  { type: 'empty' },
  { type: 'tool', logo: '/tools/taplio.png', name: 'Taplio', cost: 65 },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'tool', logo: '/tools/submagic.png', name: 'Submagic', cost: 49 },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'tool', logo: '/tools/claude.png', name: 'Claude', cost: 22 },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'post', net: 'instagram', views: 136 },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'tool', logo: '/tools/capcut.png', name: 'CapCut', cost: 28 },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
  { type: 'empty' },
]
const N_DAYS = LEFT_DAYS.length

// Après : chaque jour, un contenu publié sur les 7 réseaux. Les vues montent au fil du mois.
type JobId = 'video' | 'short' | 'linkedin' | 'carrousel' | 'newsletter' | 'partout'
const JOBS: { id: JobId; fr: string; en: string; tag: string }[] = [
  { id: 'video', fr: 'Monte la vidéo', en: 'Edits the video', tag: 'Vidéo' },
  { id: 'short', fr: 'Découpe un short', en: 'Cuts a short', tag: 'Short' },
  { id: 'linkedin', fr: 'Écrit le post LinkedIn', en: 'Writes the LinkedIn post', tag: 'Post' },
  { id: 'carrousel', fr: 'Crée le carrousel', en: 'Builds the carousel', tag: 'Carrousel' },
  { id: 'newsletter', fr: 'Écrit la newsletter', en: 'Writes the newsletter', tag: 'Newsletter' },
  { id: 'partout', fr: 'Publie sur 7 réseaux', en: 'Posts on 7 networks', tag: '7 réseaux' },
]
const DAY_JOB: number[] = Array.from({ length: N_DAYS }, (_, i) => (i + Math.floor(i / 6)) % JOBS.length)
const VID_IMGS = Array.from({ length: 6 }, (_, i) => `/maquette-v5/cal/v${i + 1}.jpg`)
const SHORT_IMGS = Array.from({ length: 5 }, (_, i) => `/maquette-v5/cal/s${i + 1}.jpg`)
const CAR_IMGS = Array.from({ length: 9 }, (_, i) => `/maquette-v5/ig/ig${i + 1}.jpg`)
const dayImg = (j: number) => {
  const id = JOBS[DAY_JOB[j]].id
  return id === 'video' ? VID_IMGS[j % VID_IMGS.length] : id === 'short' ? SHORT_IMGS[j % SHORT_IMGS.length] : id === 'carrousel' ? CAR_IMGS[j % CAR_IMGS.length] : id === 'partout' ? VID_IMGS[(j + 3) % VID_IMGS.length] : ''
}
const JITTER = [1, 0.72, 1.28, 0.86, 1.12, 0.8, 1.2]
const TARGET_VIEWS = 1_140_000
const TARGET_RDV = 26

const AFTER_DAYS: { views: number }[] = (() => {
  const w = Array.from({ length: N_DAYS }, (_, i) => Math.pow(1 + i, 1.7) * JITTER[(i * 3) % 7])
  const sum = w.reduce((a, b) => a + b, 0)
  return w.map((x) => ({ views: Math.round((x / sum) * TARGET_VIEWS) }))
})()
const CUM_VIEWS = AFTER_DAYS.reduce<number[]>((acc, d) => [...acc, acc[acc.length - 1] + d.views], [0])

function shortViews(n: number): string {
  if (n >= 1000) return `${Math.round(n / 1000)}k`
  return String(n)
}

function NetAppIcon({ net }: { net: NetKey }) {
  switch (net) {
    case 'facebook':
      return <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden><rect width="24" height="24" fill="#1877f2" rx="5"/><path fill="white" d="M13.8 24V14h3.4l.5-4h-3.9V7.5c0-1.1.3-1.9 2-1.9H18V2.1a24 24 0 0 0-3-.2c-3.2 0-5.3 2-5.3 5.4V10H6v4h3.7v10z"/></svg>
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect width="24" height="24" rx="5" fill="#0A66C2" />
          <path
            d="M19.2 19.2h-3.3v-5.1c0-1.22-.02-2.8-1.7-2.8-1.7 0-1.97 1.33-1.97 2.7V19.2H9V8.6h3.15v1.45h.04c.44-.83 1.52-1.7 3.12-1.7 3.34 0 3.95 2.2 3.95 5.05v5.8zM6.35 7.15a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8zM8 19.2H4.7V8.6H8v10.6z"
            fill="#FFFFFF"
          />
        </svg>
      )
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect width="24" height="24" rx="5" fill="#FF0000" />
          <polygon points="9.2,16.8 9.2,7.2 17.4,12" fill="#FFFFFF" />
        </svg>
      )
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect width="24" height="24" rx="5.5" fill="url(#hero-ba-ig-fill)" />
          <rect x="3.5" y="3.5" width="17" height="17" rx="4.6" fill="none" stroke="#FFFFFF" strokeWidth="2.1" />
          <circle cx="12" cy="12" r="4.1" fill="none" stroke="#FFFFFF" strokeWidth="2.1" />
          <circle cx="17.3" cy="6.7" r="1.3" fill="#FFFFFF" />
        </svg>
      )
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect x="0.8" y="0.8" width="22.4" height="22.4" rx="4.6" fill="#09090C" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <path
            d="M16.9 7.3a3.8 3.8 0 0 1-2.9-3.3V3.5h-2.7v10.9a2.25 2.25 0 1 1-1.6-2.15V9.5a5 5 0 1 0 4.3 4.95V9.3a6.4 6.4 0 0 0 3.7 1.2V7.8c-.28 0-.55-.17-.8-.5z"
            fill="#FFFFFF"
          />
        </svg>
      )
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect x="0.8" y="0.8" width="22.4" height="22.4" rx="4.6" fill="#09090C" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <path
            d="M17.2 4.5h2.65l-5.8 6.62 6.82 9.03h-5.34l-4.18-5.47-4.78 5.47H3.9l6.2-7.09L3.56 4.5h5.48l3.78 5 4.38-5zm-.93 14.06h1.47L8.25 6h-1.58l9.6 12.56z"
            fill="#FFFFFF"
          />
        </svg>
      )
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect x="0.8" y="0.8" width="22.4" height="22.4" rx="4.6" fill="#09090C" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="5.2" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          <path
            d="M14.8 12c0 2-1.2 3.2-2.8 3.2-1.5 0-2.5-.9-2.5-2.2 0-1.4 1.1-2.2 2.7-2.2h2.6"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'newsletter':
      return (
        <svg viewBox="0 0 24 24" className="block h-full w-full" aria-hidden>
          <rect width="24" height="24" rx="5" fill="#F59E0B" />
          <rect x="4" y="6.5" width="16" height="11" rx="2" fill="#FFFFFF" />
          <path
            d="m4.5 7.5 7.5 5.2 7.5-5.2"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
  }
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3)
const clamp01 = (x: number) => Math.max(0, Math.min(1, x))

function formatCount(n: number, fr: boolean): string {
  const s = Math.round(n).toString()
  return fr ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

// L'équipe Empire, façon multijoueur : chaque curseur est une personne avec son métier, qui pose ses propres contenus.
const CURSORS: { name: string; face: string; fr: string; en: string; jobs: JobId[]; color: string; ink: string; edge: [number, number] }[] = [
  { name: 'Marc', face: 'marc', fr: 'Monteur', en: 'Video editor', jobs: ['video'], color: '#DAFC68', ink: '#0a0a0a', edge: [-0.04, 0.3] },
  { name: 'Théo', face: 'theo', fr: 'Expert viral', en: 'Viral expert', jobs: ['short'], color: '#7DD3FC', ink: '#0a0a0a', edge: [0.1, -0.06] },
  { name: 'Inès', face: 'ines', fr: 'Script viral', en: 'Viral scripts', jobs: ['short'], color: '#F9A8D4', ink: '#0a0a0a', edge: [1.04, 0.25] },
  { name: 'Sarah', face: 'sarah', fr: 'Copywriter', en: 'Copywriter', jobs: ['linkedin', 'newsletter'], color: '#FDBA74', ink: '#0a0a0a', edge: [0.7, 1.06] },
  { name: 'Paul', face: 'paul', fr: 'Ghostwriter', en: 'Ghostwriter', jobs: ['newsletter', 'linkedin'], color: '#C4B5FD', ink: '#0a0a0a', edge: [-0.04, 0.8] },
  { name: 'Léa', face: 'lea', fr: 'Photographe', en: 'Photographer', jobs: ['carrousel'], color: '#6EE7B7', ink: '#0a0a0a', edge: [0.5, -0.06] },
  { name: 'Hugo', face: 'hugo', fr: 'Content strategist', en: 'Content strategist', jobs: ['carrousel'], color: '#FCA5A5', ink: '#0a0a0a', edge: [1.04, 0.75] },
  { name: 'Marie', face: 'marie', fr: 'Community manager', en: 'Community manager', jobs: ['partout'], color: '#FDE68A', ink: '#0a0a0a', edge: [0.25, 1.06] },
  { name: 'Nadia', face: 'nadia', fr: 'Setter · tes DM', en: 'Setter · your DMs', jobs: [], color: '#5EEAD4', ink: '#0a0a0a', edge: [-0.04, 0.04] },
]
// La setter ne pose pas de contenu : elle répond aux DM et transforme les vues en RDV.
const SETTER = CURSORS.length - 1

const N_CUR = CURSORS.length
// Les RDV que la setter pose dans l'agenda, comme de vrais créneaux. Le compteur monte avec eux.
const RDV_SLOTS: { j: number; calls: [string, string][] }[] = [
  { j: 8, calls: [['Julie', '14h'], ['Marc', '17h']] },
  { j: 11, calls: [['Karim', '10h'], ['Inès', '15h']] },
  { j: 13, calls: [['Sophie', '9h'], ['Paul', '16h']] },
  { j: 15, calls: [['Thomas', '11h'], ['Léa', '14h']] },
  { j: 17, calls: [['Camille', '9h30'], ['Hugo', '18h']] },
  { j: 19, calls: [['Nicolas', '10h'], ['Sarah', '15h']] },
  { j: 20, calls: [['Laura', '11h'], ['Rayan', '17h']] },
  { j: 22, calls: [['Mehdi', '10h'], ['Manon', '14h']] },
  { j: 23, calls: [['Claire', '9h'], ['Lucas', '16h']] },
  { j: 24, calls: [['Antoine', '11h'], ['Zoé', '15h']] },
  { j: 25, calls: [['Emma', '10h'], ['Bilal', '16h']] },
  { j: 26, calls: [['Yanis', '9h'], ['Jade', '14h']] },
  { j: 27, calls: [['Chloé', '11h'], ['Adam', '18h']] },
]
const RDV_TOTAL = RDV_SLOTS.reduce((n, r) => n + r.calls.length, 0)
const RDV_AT: Record<number, [string, string][]> = Object.fromEntries(RDV_SLOTS.map((r) => [r.j, r.calls]))
const LEAD = 6 / N_DAYS
// Une tâche dure au plus LEAD ; entre deux tâches éloignées, la personne ressort de l'écran.
type Task = { j: number; start: number; end: number; chained: boolean }
const TASKS: Task[][] = (() => {
  const out: Task[][] = CURSORS.map(() => [])
  const seen: Partial<Record<JobId, number>> = {}
  for (let j = 0; j < N_DAYS; j++) {
    const id = JOBS[DAY_JOB[j]].id
    const crew = CURSORS.flatMap((c, k) => (c.jobs[0] === id ? [k] : []))
    const pool = crew.length ? crew : CURSORS.flatMap((c, k) => (c.jobs.includes(id) ? [k] : []))
    const n = seen[id] ?? 0
    seen[id] = n + 1
    const k = id === 'linkedin' || id === 'newsletter' ? CURSORS.findIndex((c) => c.jobs[0] === (n % 2 ? 'newsletter' : 'linkedin')) : pool[n % pool.length]
    const end = (j + 1) / N_DAYS
    const prev = out[k][out[k].length - 1]
    const chained = !!prev && prev.end > end - LEAD - 0.5 / N_DAYS
    out[k].push({ j, start: chained ? prev.end : end - LEAD, end, chained })
  }
  // La setter passe juste après le contenu du jour et y pose un appel.
  for (const r of RDV_SLOTS) {
    const s = out[SETTER]
    const end = (r.j + 1.7) / N_DAYS
    const prev = s[s.length - 1]
    const chained = !!prev && prev.end > end - LEAD - 0.5 / N_DAYS
    s.push({ j: r.j, start: chained ? prev.end : end - LEAD, end, chained })
  }
  return out
})()

// Part du scroll où l'« Avant » reste seul à l'écran avant l'arrivée des curseurs.
const HOLD_U = 0.38
// Pendant l'« Avant », le mois se dévoile jour par jour : outils payés, rares posts et jours vides en rouge.
const MISS_END_U = 0.22
// Intro : ton équipe s'assemble au centre, puis chacun part vers son côté de l'écran.
const INTRO_IN_U = 0.2
const INTRO_EX_U = 0.31

// Carte i (grille 4×2) → personne qui viendra de ce côté de l'écran.
const TILE_TO_CURSOR = [8, 1, 5, 2, 0, 4, 7, 3, 6]
const TILE_ROWS = [5, 4]
// Jour j → personne de l'équipe qui l'a rempli.
const DAY_CUR: number[] = (() => {
  const out: number[] = Array(N_DAYS).fill(0)
  TASKS.forEach((ts, k) => k !== SETTER && ts.forEach((t) => (out[t.j] = k)))
  return out
})()
const EMPTY_IDX = LEFT_DAYS.flatMap((d, i) => (d.type === 'empty' ? [i] : []))
const N_EMPTY = EMPTY_IDX.length


const EMP_CSS = `
          @keyframes empTired { 0%, 100% { transform: translate(0, 0); } 25% { transform: translate(0.6px, -0.4px); } 50% { transform: translate(-0.5px, 0.5px); } 75% { transform: translate(0.4px, 0.3px); } }
          .emp-tired { animation: none; }
          @keyframes empTiredRed { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
          .emp-tired-red { animation: empTiredRed 2.6s ease-in-out 2; }
          @keyframes empPop { 0% { opacity: 0; transform: translateY(6px) scale(0.8); } 20% { opacity: 1; transform: translateY(0) scale(1.05); } 100% { opacity: 0; transform: translateY(-22px) scale(1); } }
          .emp-pop-run { animation: empPop 0.9s ease-out forwards; }
          @keyframes empBump { 0% { transform: scale(1); } 30% { transform: scale(1.045); } 100% { transform: scale(1); } }
          .emp-bump-run { animation: empBump 0.3s ease-out; }
          @keyframes empMiss { 0% { opacity: 0; transform: scale(1.35); } 55% { opacity: 1; transform: scale(0.95); } 100% { opacity: 1; transform: scale(1); } }
          [data-miss="1"] .emp-miss, [data-miss="1"] .emp-dayin { opacity: 1; animation: empMiss 0.45s ease-out; }
          .emp-dayin { opacity: 0; }
          .emp-gh > [data-p] { display: none; }
          ${JOBS.map((_, i) => `.emp-gh[data-job="${i}"] > [data-p="${i}"] { display: flex; }`).join('\n          ')}
          .emp-nets > i { opacity: 0.18; transform: scale(0.6); transition: opacity 0.25s ease, transform 0.35s cubic-bezier(.3,1.7,.5,1); transition-delay: calc(0.3s + var(--i) * 80ms); }
          [data-on="1"] .emp-nets > i { opacity: 1; filter: none; transform: none; }
          .emp-rdv { opacity: 0; transform: translateY(8px) scale(0.8); transition: opacity 0.25s ease, transform 0.4s cubic-bezier(.3,1.7,.5,1); }
          [data-rdv="1"] .emp-rdv, [data-rdv="2"] .emp-rdv { opacity: 1; transform: none; }
          .emp-rdv-n2, [data-rdv="2"] .emp-rdv-n1 { display: none; }
          [data-rdv="2"] .emp-rdv-n2 { display: inline; }
          [data-rdv="2"] .emp-rdv { animation: emp-rdv-pop 0.4s cubic-bezier(.3,1.7,.5,1); }
          @keyframes emp-rdv-pop { 50% { transform: scale(1.3); } }
          [data-on="1"] > .emp-dayin, [data-on="1"] > .emp-avant { visibility: hidden; }
          @keyframes empType { 0% { width: 0; } 100% { width: var(--w); } }
          .emp-type { animation: empType 1.1s steps(9) infinite alternate; }
          .emp-phase > span { transition: opacity 0.35s ease, transform 0.35s ease; }
          .emp-phase[data-phase="avant"] > .emp-ph-apres, .emp-phase[data-phase="apres"] > .emp-ph-avant { opacity: 0; transform: translateY(6px) scale(0.92); }
          @keyframes empPhasePop { 0% { transform: scale(1); } 35% { transform: scale(1.12); } 100% { transform: scale(1); } }
          .emp-phase-pop { animation: empPhasePop 0.5s ease-out; }
          @keyframes empWave { 0%, 100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }
          .emp-wave > i { display: block; width: 2px; height: 12px; border-radius: 2px; background: #dafc68; transform-origin: center; animation: empWave 0.9s ease-in-out infinite; }
          @keyframes empSrcRoll { 0%, 28% { transform: translateY(0); } 33%, 61% { transform: translateY(-33.333%); } 66%, 95% { transform: translateY(-66.666%); } 100% { transform: translateY(0); } }
          .emp-src-roll { animation: empSrcRoll 7.5s cubic-bezier(.65,0,.35,1) infinite; }
          @media (prefers-reduced-motion: reduce) { .emp-wave > i, .emp-src-roll { animation: none; } .emp-nets > i, .emp-rdv { transition: none; } }
          @media (prefers-reduced-motion: reduce) { .emp-phase-pop, [data-miss="1"] .emp-miss, [data-miss="1"] .emp-dayin { animation: none; } }
          @media (prefers-reduced-motion: reduce) { .emp-tired, .emp-tired-red, .emp-pop-run, .emp-bump-run { animation: none; } }
        `

/** Ce que le curseur transporte : un aperçu du contenu qu'il est en train de fabriquer. */
function JobPreview({ job }: { job: JobId }) {
  const typed = (w: string, cls: string, delay = 0) => (
    <i className={`emp-type block h-[3px] rounded-full ${cls}`} style={{ ['--w' as string]: w, animationDelay: `${delay}s` }} />
  )
  switch (job) {
    case 'video':
      return (
        <span className="flex w-[54px] flex-col gap-[3px] md:w-[76px]">
          <span className="relative block aspect-video overflow-hidden rounded-[6px]">
            <img src={VID_IMGS[0]} alt="" className="h-full w-full object-cover" />
            <Play className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 fill-white text-white" />
          </span>
          <span className="flex h-[5px] gap-[2px]">
            {[0.3, 0.18, 0.26, 0.26].map((w, i) => (
              <i key={i} className="block h-full rounded-[2px]" style={{ width: `${w * 100}%`, background: i === 1 ? '#dafc68' : 'rgba(255,255,255,0.28)' }} />
            ))}
          </span>
        </span>
      )
    case 'short':
      return (
        <span className="relative block h-[48px] w-[28px] overflow-hidden rounded-[6px] md:h-[64px] md:w-[36px]">
          <img src={SHORT_IMGS[0]} alt="" className="h-full w-full object-cover" />
          <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-bl-[6px] bg-white text-black">
            <Scissors size={9} strokeWidth={2.6} />
          </span>
        </span>
      )
    case 'linkedin':
      return (
        <span className="flex w-[58px] flex-col gap-[4px] rounded-[6px] bg-white p-[5px] md:w-[80px]">
          <span className="flex items-center gap-1">
            <span className="h-[10px] w-[10px] overflow-hidden rounded-[2px]"><NetAppIcon net="linkedin" /></span>
            <i className="block h-[3px] w-5 rounded-full bg-neutral-300" />
          </span>
          {typed('100%', 'bg-neutral-700')}
          {typed('70%', 'bg-neutral-400', 0.3)}
        </span>
      )
    case 'carrousel':
      return (
        <span className="relative block h-[38px] w-[52px] md:h-[50px] md:w-[66px]">
          {[2, 1, 0].map((i) => (
            <img
              key={i}
              src={CAR_IMGS[i]}
              alt=""
              className="absolute top-0 h-[34px] w-[34px] rounded-[5px] object-cover ring-1 ring-black/40 md:h-[46px] md:w-[46px]"
              style={{ left: i * 9, transform: `rotate(${(i - 1) * 5}deg)` }}
            />
          ))}
        </span>
      )
    case 'newsletter':
      return (
        <span className="flex w-[58px] items-start gap-1.5 rounded-[6px] bg-[#fff7e6] p-[5px] md:w-[80px]">
          <span className="h-[14px] w-[14px] shrink-0 overflow-hidden rounded-[3px]"><NetAppIcon net="newsletter" /></span>
          <span className="flex flex-1 flex-col gap-[3px] pt-[2px]">
            {typed('100%', 'bg-neutral-700')}
            {typed('80%', 'bg-neutral-400', 0.25)}
          </span>
        </span>
      )
    case 'partout':
      return (
        <span className="grid grid-cols-4 gap-[3px]">
          {NET_KEYS.map((n) => (
            <span key={n} className="inline-flex h-[11px] w-[11px] overflow-hidden rounded-[3px] md:h-[14px] md:w-[14px]"><NetAppIcon net={n} /></span>
          ))}
        </span>
      )
  }
}

const VSL_IMGS = Array.from({ length: 5 }, (_, i) => `/maquette-v5/vsl-c${i + 1}.jpg`)
const YT_THUMBS: [string, number][] = [['v1', 24], ['s2', 44], ['v4', 28], ['s1', 51], ['v5', 33], ['s3', 37], ['v6', 35]].map(([t, y]) => [`/maquette-v5/cal/${t}.jpg`, y as number])
const REEL_THUMBS: [string, number][] = [['t-melty', 76], ['vsl-c1', 31], ['fmt-tier', 69], ['vsl-c3', 23], ['faq-face', 52], ['vsl-c2', 27], ['tier-face', 43], ['vsl-c4', 33], ['vsl-c5', 31]].map(([t, y]) => [`/maquette-v5/${t}.jpg`, y as number])
const SHOOTS: [string, number][] = [['/demo/kevin-speaking-v11.jpg', 35], ['/maquette-v5/vsl-montage.jpg', 32], ['/demo/hormozi-reaction-v10.jpg', 30], ['/demo/kevin-leadmagnet-claude-20261023.jpg', 71]]
/** Vignette verticale cadrée sur le visage. */
function FaceImg({ src: [src, y], className = '' }: { src: [string, number]; className?: string }) {
  return <img src={src} alt="" className={`h-full w-full object-cover ${className}`} style={{ objectPosition: `50% ${y}%` }} />
}
const LI_HOOKS = [
  'J’ai perdu 3 clients en 1 mois. Voici ce que j’ai appris.',
  'Personne ne te dira ça sur la prospection.',
  'Arrête de poster tous les jours. Fais ça à la place.',
  'Mon premier client m’a payé 300 €. Le dernier, 12 000 €.',
]
const NL_SUBJECTS = ['Le mail du dimanche', 'Ce que j’ai raté cette semaine', '3 idées pour lundi', 'Pourquoi j’ai dit non']
const CAR_TITLES = ['5 erreurs à éviter', 'Ma routine en 4 étapes', '3 hooks qui marchent', 'Trouver son premier client']

/** L'aperçu du contenu publié, plein cadre, pour qu'on reconnaisse au premier coup d'œil un post, une newsletter, une vidéo... */
function DayMini({ j, id }: { j: number; id: JobId }) {
  const profile = useProfile()
  const posts = profile?.posts.filter(p=>p.thumb&&!p.textOnly)||[]
  const post=posts[j%posts.length]
  const face = profile?.photo||VSL_IMGS[j % VSL_IMGS.length]
  const image = post?.thumb || '/maquette-v5/'+['shoot-atelier','faq-face','tier-face','shoot-cafe','clone-api','shoot-studio','t-lego','shoot-veste','vsl-c3','reaction-water'][j%10]+'.jpg'
  const k = Math.floor(j / 6)
  switch (id) {
    case 'video':
      return (
        <span className="relative block h-full w-full overflow-hidden bg-black">
          <FaceImg src={post?[post.thumb,36]:YT_THUMBS[k % YT_THUMBS.length]} className="absolute inset-0" />
          <span className="absolute bottom-1 right-1 rounded-[3px] bg-black/80 px-[3px] text-[7px] font-semibold leading-[10px] text-white md:text-[8px]">12:47</span>
          <span className="absolute left-1/2 top-1/2 flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 md:hidden">
            <Play className="h-2 w-2 fill-white text-white" />
          </span>
        </span>
      )
    case 'short':
      return (
        <span className="relative block h-full w-full overflow-hidden bg-black">
          <span className="absolute inset-0 flex gap-[2px]">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`relative h-full flex-1 overflow-hidden ${i ? 'hidden md:block' : ''}`}>
                <FaceImg src={post?[posts[(j+i)%posts.length].thumb,36]:REEL_THUMBS[(k * 3 + i) % REEL_THUMBS.length]} />
              </span>
            ))}
          </span>
          <span className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: 'linear-gradient(0deg,rgba(0,0,0,0.6),transparent)' }} />
          <Play className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 fill-white text-white opacity-90 md:h-3.5 md:w-3.5" />
          <span className="absolute inset-x-1.5 bottom-[4px] h-[2px] rounded-full bg-white/30">
            <i className="block h-full rounded-full bg-white" style={{ width: `${35 + ((j * 17) % 50)}%` }} />
          </span>
        </span>
      )
    case 'linkedin':
    case 'carrousel':
      return <span className="relative block size-full overflow-hidden">
        <img src={image} alt="" className="size-full object-cover object-[50%_33%]"/>
        <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent"/>
        <span className="absolute bottom-1 left-1 right-1 flex items-center gap-1">
          {id==='linkedin'?<img src={face} alt="" className="size-4 shrink-0 rounded-full object-cover ring-1 ring-white"/>:<b className="rounded bg-empire px-1 text-[8px] text-black">1/8</b>}
          <span className="hidden text-left text-[9px] font-bold leading-tight text-white md:line-clamp-2">{shortCaption(post?.caption,34)||(id==='linkedin'?profile?.name||LI_HOOKS[k%LI_HOOKS.length]:CAR_TITLES[k%CAR_TITLES.length])}</span>
        </span>
      </span>
    case 'newsletter':
      return (
        <span className="flex h-full w-full flex-col bg-[#fbf7ef] text-left">
          <span className="flex items-center gap-1 border-b border-black/10 px-1.5 py-[3px] md:px-2">
            <span className="h-2.5 w-2.5 shrink-0 overflow-hidden rounded-[2px] md:h-3 md:w-3"><NetAppIcon net="newsletter" /></span>
            <span className="hidden truncate text-[7px] font-semibold leading-none text-neutral-500 md:inline">{profile?.firstName||'Kevin'} · newsletter</span>
          </span>
          <span className="flex flex-1 flex-col justify-center gap-[3px] px-1.5 md:px-2">
            <span className="hidden truncate text-[9px] font-bold leading-tight text-neutral-900 md:block lg:text-[10px]">{NL_SUBJECTS[k % NL_SUBJECTS.length]}</span>
            <i className="block h-[3px] w-full rounded-full bg-neutral-800 md:hidden" />
            <i className="block h-[2px] w-[90%] rounded-full bg-neutral-300" />
            <i className="block h-[2px] w-[70%] rounded-full bg-neutral-300" />
          </span>
        </span>
      )
    case 'partout':
      return <img src={image} alt="" className="size-full object-cover object-[50%_32%]"/>
  }
}

/** Un jour rempli : l'aperçu plein cadre, et en haut ses 7 réseaux qui s'allument un par un. */
function DayContent({ j }: { j: number }) {
  const id = JOBS[DAY_JOB[j]].id
  return (
    <div className="relative h-full w-full">
      <div className="h-full w-full overflow-hidden rounded-lg border border-white/15 bg-[#131316] md:rounded-xl">
        <DayMini j={j} id={id} />
      </div>
      <span className="emp-nets absolute -top-1 left-1/2 z-[4] flex -translate-x-1/2 rounded-full bg-[#111217] p-px shadow-sm" aria-label="7 réseaux">
        {NET_KEYS.map((net,i)=><i key={net} style={{transitionDelay:i*55+'ms'}} className="block size-[8px] shrink-0 overflow-hidden rounded-full ring-1 ring-black/60 max-sm:[&:not(:first-child)]:-ml-[3px] sm:size-[11px] sm:[&:not(:first-child)]:-ml-[3px] lg:size-[14px] lg:[&:not(:first-child)]:-ml-[2px]"><NetAppIcon net={net}/></i>)}
      </span>
    </div>
  )
}

export function MonthBeforeAfter({ fr = true }: { fr?: boolean }) {
  const profile=useProfile()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const srcRef = useRef<HTMLSpanElement | null>(null)
  const cellRefs = useRef<(HTMLDivElement | null)[]>([])
  const cursorRefs = useRef<(HTMLDivElement | null)[]>([])
  const ghostRefs = useRef<(HTMLDivElement | null)[]>([])
  const introDimRef = useRef<HTMLDivElement | null>(null)
  const introTagRef = useRef<HTMLDivElement | null>(null)
  const tileRefs = useRef<(HTMLDivElement | null)[]>([])
  const publishedRef = useRef<HTMLSpanElement | null>(null)
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([])

  const viewsRef = useRef<HTMLSpanElement | null>(null)
  const rdvRef = useRef<HTMLSpanElement | null>(null)
  const rdvCardRef = useRef<HTMLDivElement | null>(null)
  const rdvPopRef = useRef<HTMLSpanElement | null>(null)
  const rdvLastRef = useRef(0)
  const avantStatRef = useRef<HTMLDivElement | null>(null)
  const costStrikeRef = useRef<HTMLSpanElement | null>(null)
  const dailyRef = useRef<HTMLDivElement>(null)
  const costTotalRef = useRef<HTMLSpanElement | null>(null)
  const missBoxRef = useRef<HTMLDivElement | null>(null)
  const missDaysRef = useRef<HTMLSpanElement | null>(null)
  const missViewsRef = useRef<HTMLSpanElement | null>(null)
  const missRdvRef = useRef<HTMLSpanElement | null>(null)
  const avantInfoRef = useRef<HTMLDivElement | null>(null)
  const popRef = useRef<HTMLSpanElement | null>(null)
  const lastFiRef = useRef(0)
  const phaseRef = useRef<HTMLDivElement | null>(null)
  const tasksRef = useRef(TASKS)
  const mobileRef = useRef(false)

  const trackRef = useRef<HTMLDivElement | null>(null)
  const stickyRef = useRef<HTMLDivElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)
  const zoomRef = useRef<HTMLDivElement | null>(null)

  const geoRef = useRef<{ src: { x: number; y: number }; cells: { x: number; y: number }[]; rdv: { x: number; y: number }; w: number; h: number }>({
    src: { x: 0, y: 0 },
    rdv: { x: 0, y: 0 },
    cells: [],
    w: 1,
    h: 1,
  })
  const sizesRef = useRef({
    tileW: 120, tileH: 110,
    labels: [] as { left: number; width: number }[],
    ghosts: [] as number[][],
  })
  const frRef = useRef(fr)
  frRef.current = fr

  // Positions de mise en page (insensibles au zoom) de chaque case.
  const measure = useCallback(() => {
    const root = rootRef.current
    if (!root) return
    const at = (el: HTMLElement) => {
      let x = 0
      let y = 0
      let n: HTMLElement | null = el
      while (n && n !== root) {
        x += n.offsetLeft
        y += n.offsetTop
        n = n.offsetParent as HTMLElement | null
      }
      return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 }
    }
    sizesRef.current = {
      tileW: tileRefs.current[0]?.offsetWidth || 120,
      tileH: tileRefs.current[0]?.offsetHeight || 110,
      labels: labelRefs.current.map((el) => ({ left: el?.offsetLeft ?? 0, width: el?.offsetWidth ?? 0 })),
      ghosts: [],
    }
    geoRef.current = {
      src: srcRef.current ? at(srcRef.current) : { x: root.offsetWidth - 90, y: 20 },
      cells: cellRefs.current.map((c) => (c ? at(c) : { x: 0, y: 0 })),
      rdv: rdvCardRef.current ? at(rdvCardRef.current) : { x: 60, y: 20 },
      w: root.offsetWidth,
      h: root.offsetHeight,
    }
  }, [])

  // Position du curseur k à l'instant p (fonction pure : sert aussi à dessiner sa traînée).
  const cursorAt = useCallback((k: number, p: number) => {
    const g = geoRef.current
    const tasks = tasksRef.current[k]
    const c = CURSORS[k]
    const spawn = { x: g.w * c.edge[0], y: g.h * c.edge[1] }
    let idx = tasks.findIndex((x) => p < x.end)
    if (idx < 0) idx = tasks.length - 1
    const t = tasks[idx]
    const prev = idx > 0 ? tasks[idx - 1] : null
    // Entre deux tâches : la personne repart vers son bord en s'effaçant.
    if (p < t.start) {
      const at = prev ? g.cells[prev.j] ?? spawn : spawn
      const b = prev ? easeInOut(clamp01((p - prev.end) / 0.04)) : 1
      return { x: at.x + (spawn.x - at.x) * b, y: at.y + (spawn.y - at.y) * b, carrying: false, pressed: false, j: prev ? prev.j : t.j, op: prev ? 1 - b : 0 }
    }
    const from = t.chained && prev ? g.cells[prev.j] ?? spawn : spawn
    const to = g.cells[t.j] ?? spawn
    const a = clamp01((p - t.start) / (t.end - t.start))
    const op = t.chained ? 1 : clamp01(a / 0.12)
    const b = easeInOut(clamp01(a / 0.96))
    const mx = (from.x + to.x) / 2 - (to.y - from.y) * 0.2
    const my = (from.y + to.y) / 2 + (to.x - from.x) * 0.12
    const x = (1 - b) * (1 - b) * from.x + 2 * (1 - b) * b * mx + b * b * to.x
    const y = (1 - b) * (1 - b) * from.y + 2 * (1 - b) * b * my + b * b * to.y
    return { x, y, carrying: a > 0.04 && a < 1, pressed: a > 0.94 && a < 0.99, j: t.j, op }
  }, [])

  // p ∈ [-LEAD, 1] : la case j est posée quand p atteint (j+1)/N.
  const apply = useCallback((u: number) => {
    const write = (node: HTMLElement, value: string) => {
      if (node.textContent !== value) node.textContent = value
    }
    const isFr = frRef.current
    const p = clamp01((u - HOLD_U) / 0.58) * (1 + LEAD + 0.08) - LEAD
    const filled = Math.max(0, Math.min(N_DAYS, p * N_DAYS))

    cellRefs.current.forEach((el, j) => {
      if (!el) return
      const on = filled >= j + 1
      if (el.dataset.on !== (on ? '1' : '0')) el.dataset.on = on ? '1' : '0'
    })
    let booked = 0
    for (const t of tasksRef.current[SETTER]) {
      const el = cellRefs.current[t.j]
      const n = p >= t.end + 0.45 / N_DAYS ? 2 : p >= t.end ? 1 : 0
      booked += n
      const r = String(n)
      if (el && el.dataset.rdv !== r) el.dataset.rdv = r
    }

    // Cascade des jours ratés, puis bascule vers le bilan « Avant » dès qu'Empire remplit.
    const dayN = Math.floor(clamp01((u - 0.02) / (MISS_END_U - 0.02)) * LEFT_DAYS.length + 1e-6)
    LEFT_DAYS.forEach((_, j) => {
      const el = cellRefs.current[j]
      if (!el) return
      const m = j < dayN ? '1' : '0'
      if (el.dataset.miss !== m) el.dataset.miss = m
    })
    if (costTotalRef.current) write(costTotalRef.current, String(LEFT_DAYS.reduce((t, d, i) => t + (i < dayN && d.type === 'tool' ? d.cost : 0), 0)))
    const missN = EMPTY_IDX.filter((j) => j < dayN).length
    const missFrac = missN / N_EMPTY
    if (missDaysRef.current) write(missDaysRef.current, isFr ? `${missN} jour${missN > 1 ? 's' : ''} sans post` : `${missN} day${missN === 1 ? '' : 's'} without a post`)
    if (missViewsRef.current) write(missViewsRef.current, `−${formatCount(Math.round((TARGET_VIEWS * missFrac) / 1000) * 1000, isFr)}`)
    if (missRdvRef.current) write(missRdvRef.current, `−${Math.round(TARGET_RDV * missFrac)}`)
    const swap = clamp01(filled / 3)
    if (dailyRef.current) dailyRef.current.style.opacity = String(swap)
    if (missBoxRef.current) missBoxRef.current.style.opacity = String(1 - swap)
    if (avantInfoRef.current) avantInfoRef.current.style.opacity = String(swap)

    const fi = Math.floor(filled)
    const views = 278 + CUM_VIEWS[fi]
    if (viewsRef.current) write(viewsRef.current, formatCount(views, isFr))
    const rdv = Math.round((TARGET_RDV * booked) / RDV_TOTAL)
    if (rdvRef.current) {
      write(rdvRef.current, `+${rdv}`)
    }
    const card = rdvCardRef.current
    if (card) {
      const on = clamp01(filled / 4)
      card.style.opacity = String(0.45 + 0.55 * on)
      card.style.filter = `grayscale(${1 - on})`
    }
    if (rdv > rdvLastRef.current && rdvPopRef.current) {
      write(rdvPopRef.current, `+${rdv - rdvLastRef.current}`)
      rdvPopRef.current.animate(
        [{ opacity: 0, transform: 'translateY(4px) scale(0.8)' }, { opacity: 1, transform: 'translateY(-8px) scale(1)', offset: 0.3 }, { opacity: 0, transform: 'translateY(-22px) scale(1)' }],
        { duration: 900, easing: 'ease-out' },
      )
    }
    rdvLastRef.current = rdv
    const s = filled / N_DAYS
    const st = avantStatRef.current
    if (st) {
      st.style.opacity = String(1 - 0.6 * s)
      st.style.transform = `scale(${(1 - 0.18 * s).toFixed(3)})`
      st.style.filter = `grayscale(${s})`
    }
    const cp = easeOutCubic(clamp01((s - 0.55) / 0.15))
    if (costStrikeRef.current) costStrikeRef.current.style.transform = `scaleX(${cp})`

    // Chaque curseur : retour en haut de la fenêtre, prise, puis dépôt sur sa case.
    for (let k = 0; k < N_CUR; k++) {
      const cur = cursorRefs.current[k]
      const gh = ghostRefs.current[k]
      if (!cur || !gh) continue
      const tasks = tasksRef.current[k]
      if (!tasks.length) {
        cur.style.opacity = '0'
        gh.style.opacity = '0'
        continue
      }
      const last = tasks[tasks.length - 1]
      const c = cursorAt(k, p)
      const fadeOut = p >= last.end ? clamp01(1 - (p - last.end) / 0.05) : 1
      const op = Math.min(c.op, fadeOut, clamp01((u - HOLD_U + 0.02) / 0.04))
      cur.style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px) scale(${c.pressed ? 0.9 : 1})`
      cur.style.opacity = String(op)
      gh.style.opacity = c.carrying && k !== SETTER ? String(op) : '0'
      const jobIdx = String(DAY_JOB[c.j])
      if (gh.dataset.job !== jobIdx) gh.dataset.job = jobIdx
      const rootW = geoRef.current.w
      const widths = sizesRef.current.ghosts[k] ?? (sizesRef.current.ghosts[k] = [])
      // La largeur dépend du métier affiché. On ne la mesure qu'à son premier passage.
      const gw = widths[Number(jobIdx)] ?? (widths[Number(jobIdx)] = gh.offsetWidth)
      const gx = c.x + (mobileRef.current ? 14 : 22) + gw > rootW - 6 ? c.x - gw - 4 : c.x + (mobileRef.current ? 14 : 22)
      const lb = labelRefs.current[k]
      if (lb) {
        const size = sizesRef.current.labels[k] ?? { left: 0, width: 0 }
        const flip = c.x + size.left + size.width > rootW - 6
        lb.style.transform = flip ? `translateX(${-(size.width + size.left + 4)}px)` : ''
      }
      gh.style.transform = `translate(${gx.toFixed(1)}px, ${(c.y + (mobileRef.current ? 36 : 52)).toFixed(1)}px)`
    }

    {
      const g = geoRef.current
      const mob = mobileRef.current
      const { tileW: tw, tileH: th } = sizesRef.current
      const gap = mob ? 6 : 12
      const cx = g.w / 2
      const cy = g.h * 0.55
      const aEx = clamp01((u - INTRO_EX_U) / 0.05)
      const ex = easeInOut(aEx)
      const vis = u > INTRO_IN_U && aEx < 1
      const aAll = easeOutCubic(clamp01((u - INTRO_IN_U) / 0.035))
      if (introDimRef.current) introDimRef.current.style.opacity = String(aAll * (1 - ex) * 0.75)
      tileRefs.current.forEach((el, i) => {
        if (!el) return
        if (!vis) {
          el.style.opacity = '0'
          return
        }
        const aIn = easeOutCubic(clamp01((u - INTRO_IN_U - 0.012 - i * 0.008) / 0.022))
        const row = i < TILE_ROWS[0] ? 0 : 1
        const col = row ? i - TILE_ROWS[0] : i
        const hx = cx + (col - (TILE_ROWS[row] - 1) / 2) * (tw + gap)
        const hy = cy + (row - 0.5) * (th + gap)
        const cur = CURSORS[TILE_TO_CURSOR[i]]
        const tx = cur.edge[0] * g.w
        const ty = cur.edge[1] * g.h
        const x = hx + (tx - hx) * ex * 0.75
        const y = hy + (ty - hy) * ex * 0.75 + (1 - aIn) * 18
        el.style.transform = `translate(${(x - tw / 2).toFixed(1)}px, ${(y - th / 2).toFixed(1)}px) scale(${((0.9 + 0.1 * aIn) * (1 - 0.5 * ex)).toFixed(3)})`
        el.style.opacity = String(aIn * (1 - clamp01((ex - 0.5) / 0.5)))
      })
      const tag = introTagRef.current
      if (tag) {
        const y0 = cy - th - gap / 2 - (mob ? 24 : 34)
        const tx = cx + (g.src.x - cx) * ex
        const ty = y0 + (g.src.y - y0) * ex
        tag.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) translate(-50%, -50%) scale(${(1 - 0.4 * ex).toFixed(3)})`
        tag.style.opacity = vis ? String(aAll * (1 - clamp01((ex - 0.6) / 0.4))) : '0'
      }
      if (publishedRef.current) write(publishedRef.current, String(Math.floor(filled) * NET_KEYS.length))
      const src = srcRef.current
      if (src) {
        const pop = aEx > 0.85 && aEx < 1 ? 1 : 0
        src.style.transform = pop ? 'scale(1.12)' : ''
        src.style.borderColor = u >= INTRO_EX_U + 0.04 ? 'rgba(234,255,104,0.6)' : ''
      }
    }

    // Monde d'avant terne, qui s'allume au fil des dépôts.
    const lit = clamp01(filled / 8)
    if (viewsRef.current) {
      const mix = (a: number, b: number) => Math.round(a + (b - a) * lit)
      viewsRef.current.style.color = `rgb(${mix(248, 218)}, ${mix(113, 252)}, ${mix(113, 104)})`
    }

    const ph = phaseRef.current
    const phase = fi >= 1 ? 'apres' : 'avant'
    if (ph && ph.dataset.phase !== phase) {
      ph.dataset.phase = phase
      if (phase === 'apres') {
        ph.classList.add('emp-phase-pop')
        ph.getAnimations().forEach(animation => { animation.currentTime = 0; animation.play() })
      }
    }

    // À chaque nouveau jour posé : « +12k » qui saute et le compteur qui tressaute.
    if (fi > lastFiRef.current) {
      const pop = popRef.current
      if (pop) {
        pop.textContent = `+${shortViews(AFTER_DAYS[fi - 1].views)}`
        pop.classList.add('emp-pop-run')
        pop.getAnimations().forEach(animation => { animation.currentTime = 0; animation.play() })
      }
      const v = viewsRef.current
      if (v) {
        v.classList.add('emp-bump-run')
        v.getAnimations().forEach(animation => { animation.currentTime = 0; animation.play() })
      }
    }
    lastFiRef.current = fi
  }, [cursorAt])

  const readProgress = useCallback(() => {
    const track = trackRef.current
    const sticky = stickyRef.current
    if (!track || !sticky) return 0
    const stickyTop = Number.parseFloat(sticky.style.top) || 76
    const pinDistance = Math.max(1, track.offsetHeight - window.innerHeight)
    const hold = Math.min(180, pinDistance * 0.12)
    const animDistance = Math.max(1, pinDistance - hold)
    const passed = stickyTop - track.getBoundingClientRect().top
    return clamp01(passed / animDistance)
  }, [])

  const placeSticky = useCallback(() => {
    const sticky = stickyRef.current
    if (!sticky) return
    const header = 64
    const cardH = boardRef.current?.offsetHeight || sticky.offsetHeight || 420
    const top = Math.max(header + 8, Math.round(header + (window.innerHeight - header - cardH) / 2))
    sticky.style.top = `${top}px`
  }, [])

  const applyZoom = useCallback((reduced: boolean) => {
    const zoom = zoomRef.current
    const track = trackRef.current
    if (!zoom || !track) return
    if (reduced) {
      zoom.style.transform = ''
      zoom.style.opacity = ''
      return
    }
    const e = clamp01((window.innerHeight - track.getBoundingClientRect().top) / window.innerHeight)
    const k = 1 - Math.pow(1 - e, 3)
    zoom.style.transform = `perspective(1400px) rotateX(${(22 * (1 - k)).toFixed(2)}deg) scale(${(0.78 + 0.22 * k).toFixed(4)})`
    zoom.style.opacity = String(0.35 + 0.65 * Math.min(1, k * 1.6))
  }, [])

  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mq = window.matchMedia('(max-width: 767px)')
    const setMode = () => {
      mobileRef.current = mq.matches
      tasksRef.current = TASKS
    }
    setMode()
    const track = trackRef.current
    if (track) track.style.height = reduced ? 'auto' : ''

    measure()
    placeSticky()
    applyZoom(reduced)

    const sync = () => {
      apply(reduced ? 1 : readProgress())
    }
    sync()
    if (reduced) return

    // Cette scène est longue. Ne rien recalculer pendant le défilement des autres sections.
    const element = trackRef.current
    if (!element) return
    const bounds = element.getBoundingClientRect()
    let visible = bounds.bottom > -200 && bounds.top < window.innerHeight + 200
    element.dataset.visible = visible ? '1' : '0'
    let frame = 0
    let needsMeasure = false
    let displayed = readProgress()
    let lastFrame = 0
    const schedule = (remeasure = false) => {
      needsMeasure = needsMeasure || remeasure
      if (frame) return
      frame = requestAnimationFrame((now) => {
        frame = 0
        if (needsMeasure) {
          needsMeasure = false
          setMode()
          measure()
          placeSticky()
        }
        if (visible) {
          const target = readProgress()
          const dt = Math.min(42, now - lastFrame)
          lastFrame = now
          displayed += (target - displayed) * (1 - Math.exp(-dt / (window.innerWidth >= 1024 ? 28 : 52)))
          const settling = Math.abs(target - displayed) > .0003
          if (!settling) displayed = target
          applyZoom(false)
          apply(displayed)
          if (settling) schedule()
        }
      })
    }
    const observer = new IntersectionObserver(([entry]) => {
      const wasVisible = visible
      visible = entry.isIntersecting
      element.dataset.visible = visible ? '1' : '0'
      if (visible) { displayed = readProgress(); schedule() }
      else if (wasVisible) sync()
    }, { rootMargin: '200px 0px' })
    observer.observe(element)
    const onScroll = () => { if (visible) schedule() }
    const onResize = () => schedule(true)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      observer.disconnect()
      delete element.dataset.visible
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [apply, applyZoom, measure, placeSticky, readProgress, fr])

  const weekdays = fr
    ? ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const avantCell =
    'absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-[18px] md:rounded-[20px] transition-opacity duration-300 group-data-[on=1]:opacity-0'

  return (
    <div
      ref={trackRef}
      className="empire-month-scene relative w-full border-b border-white/[0.08] bg-[#09090b] h-[calc(100svh+3800px)] md:h-[calc(100svh+6800px)] lg:h-[calc(100svh+3400px)]"
    >
      <div
        ref={stickyRef}
        className="sticky mx-auto w-full max-w-[min(1180px,calc((100svh-96px)*1.75))] px-3 pb-6 pt-1 text-left md:px-6"
        style={{ top: 76 }}
      >
        <style dangerouslySetInnerHTML={{ __html: EMP_CSS }} />
        <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden>
          <defs>
            <linearGradient id="hero-ba-ig-fill" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FD5949" />
              <stop offset="50%" stopColor="#D6249F" />
              <stop offset="100%" stopColor="#285AEB" />
            </linearGradient>
          </defs>
        </svg>

        <div
          ref={zoomRef}
          className="origin-top will-change-transform"
          style={{ transform: 'perspective(1400px) rotateX(22deg) scale(0.78)', opacity: 0.35 }}
        >
          <div ref={boardRef}>
            <div className="mb-3 flex justify-center md:mb-4">
              <div
                ref={phaseRef}
                data-phase="avant"
                className="emp-phase relative grid place-items-center [&>span]:col-start-1 [&>span]:row-start-1"
              >
                <span className="emp-ph-avant inline-flex items-center gap-2 rounded-full border border-red-400/40 bg-red-500/15 px-4 py-1.5 font-mono text-[12px] font-bold uppercase tracking-[0.16em] text-red-300 md:px-5 md:py-2 md:text-[14px]">
                  <span className="h-2 w-2 rounded-full bg-red-400" aria-hidden />
                  {fr ? 'Avant' : 'Before'}
                </span>
                <span className="emp-ph-apres inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-empire px-4 py-1.5 font-mono text-[12px] font-bold uppercase tracking-[0.16em] text-black md:px-5 md:py-2 md:text-[14px]">
                  <span className="h-2 w-2 rounded-full bg-black" aria-hidden />
                  {fr ? 'Après, avec Empire' : 'After, with Empire'}
                </span>
              </div>
            </div>
            {/* Fenêtre d'app sombre, façon Cursor */}
            <div
              ref={rootRef}
              className="relative overflow-hidden rounded-[28px] border border-white/[0.1] bg-[#0c0c0f] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]"
            >

              <div className="relative flex h-10 items-center gap-3 border-b border-white/[0.07] bg-[#0f0f13] px-4">
                <span className="hidden gap-1.5 sm:flex" aria-hidden>
                  <span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" />
                </span>
                <span className="min-w-0 truncate font-mono text-[11px] max-[389px]:text-[8px] text-zinc-500">
                  <span className="hidden sm:inline">{profile?'@'+profile.handle:'empire'} / {fr ? 'calendrier' : 'calendar'} / </span>{fr ? 'Simulation · 30 jours' : 'Simulation · 30 days'}
                </span>
                <span
                  ref={srcRef}
                  className="ml-auto inline-flex h-7 shrink-0 items-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.06] pl-1 pr-3 text-[11px] font-semibold text-white  transition-transform duration-200"
                  style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16)' }}
                >
                  <span className="flex -space-x-1.5" aria-hidden>
                    {CURSORS.map((c, k) => (
                      <img key={c.name} src={`/maquette-v5/people/${c.face}.jpg`} alt="" width={20} height={20} draggable={false} className={`h-5 w-5 rounded-full object-cover ring-2 ring-[#0f0f13] ${k >= 4 ? 'hidden md:block' : ''}`} />
                    ))}
                  </span>
                  <span className="tabular-nums">
                    <span className="text-empire" ref={publishedRef}>0</span> {fr ? 'publications' : 'posts'}
                  </span>
                </span>
              </div>

              <div className="relative px-3 pb-4 pt-4 md:px-6 md:pb-5 md:pt-5">
                <div className="mb-4 flex h-[112px] items-end justify-between gap-2 md:h-[124px] lg:h-[94px] md:gap-6">
                  <div className="min-w-0">
                    <div className="mb-1 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                      {fr ? 'Vues ce mois-ci' : 'Views this month'}
                    </div>
                    <div className="relative flex flex-col items-start gap-2 lg:flex-row lg:items-center lg:gap-6">
                      <span
                        ref={viewsRef}
                        className="inline-block w-[8ch] whitespace-nowrap origin-left text-[min(8.7vw,40px)] font-bold md:text-[50px] xl:text-[64px] leading-none tracking-[-0.045em] text-zinc-500 tabular-nums"
                      >
                        278
                      </span>
                      <span
                        ref={popRef}
                        aria-hidden
                        className="pointer-events-none absolute -top-5 right-0 hidden font-mono text-[15px] lg:block font-semibold text-empire opacity-0 tabular-nums"
                      />
                      <div
                        ref={rdvCardRef}
                        className="relative inline-flex items-center gap-2 rounded-2xl border border-white/[0.14] bg-white/[0.06] py-1.5 pl-1.5 pr-3  md:gap-2.5 md:py-2 md:pl-2 md:pr-4"
                        style={{ opacity: 0.45, filter: 'grayscale(1)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16)' }}
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-empire text-black md:h-9 md:w-9">
                          <CalendarCheck size={16} strokeWidth={2.4} />
                        </span>
                        <span className="flex flex-col leading-none">
                          <span ref={rdvRef} className="text-[18px] font-bold tracking-[-0.03em] text-empire tabular-nums md:text-[24px]">+0</span>
                          <span className="mt-0.5 text-[10px] font-medium text-zinc-400 md:text-[11px]">{fr ? 'rendez-vous' : 'calls booked'}</span>
                        </span>
                        <span ref={rdvPopRef} aria-hidden className="pointer-events-none absolute -right-1 -top-2 rounded-full bg-empire px-1.5 py-0.5 text-[10px] font-bold text-black opacity-0 tabular-nums" />
                      </div>
                    </div>
                  </div>
                  <div
                    ref={avantStatRef}
                    className="origin-bottom-right w-[42%] max-w-[211px] shrink-0 rounded-xl border border-white/[0.08] bg-white/[0.02] px-2 py-1.5 text-right md:px-3 md:py-2"
                  >
                    <div className="grid">
                      <div ref={avantInfoRef} className="[grid-area:1/1]" style={{ opacity: 0 }}>
                        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-600">{fr ? 'Avant' : 'Before'}</div>
                        <div className="text-[13px] font-semibold text-zinc-400 tabular-nums md:text-[15px]">{fr ? '278 vues' : '278 views'}</div>
                        <div className="text-[12px] text-zinc-600">{fr ? '0 rendez-vous' : '0 calls booked'}</div>
                      </div>
                      <div ref={missBoxRef} className="[grid-area:1/1] text-red-400">
                        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-red-400/80">{fr ? 'Ce que tu rates' : 'What you miss'}</div>
                        <div className="whitespace-nowrap text-[13px] font-semibold tabular-nums md:text-[15px]">
                          <span ref={missDaysRef}>{fr ? '0 jour sans post' : '0 days without a post'}</span>
                        </div>
                        <div className="text-[11px] tabular-nums text-red-300/90 md:text-[13px]">
                          <span ref={missViewsRef}>−0</span> {fr ? 'vues' : 'views'}<span className="block whitespace-nowrap"><span ref={missRdvRef}>−0</span> {fr ? 'rendez-vous' : 'calls'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mb-2 grid grid-cols-7 gap-1.5 text-center md:gap-3">
                  {weekdays.map((d) => (
                    <span key={d} className="font-mono text-[9px] uppercase tracking-[0.06em] text-zinc-600 md:text-[10px] md:tracking-[0.12em]">
                      {d}
                    </span>
                  ))}
                </div>

                {/* Le calendrier : le monde d'avant, que les curseurs Empire remplissent jour après jour */}
                <div className="grid grid-cols-7 grid-rows-[repeat(5,40px)] gap-x-1.5 gap-y-2 md:grid-rows-[repeat(5,52px)] md:gap-x-3 md:gap-y-3.5">
                  {LEFT_DAYS.map((item, idx) => {
                    return (
                      <div
                        key={idx}
                        ref={(el) => {
                          cellRefs.current[idx] = el
                        }}
                        data-on="0"
                        className="group relative"
                        style={{ transform: `translateY(${((idx * 7) % 5) - 2}px) rotate(${(((idx * 5) % 7) - 3) * 0.45}deg)` }}
                      >
                        {item.type === 'tool' ? (
                          <div className="emp-dayin absolute inset-0">
                          <div className={`${avantCell} emp-tired-red bg-red-400/[0.07]`} style={{ animationDelay: `${-(idx * 0.37) % 2.6}s` }}>
                            <img
                              src={item.logo}
                              alt={item.name}
                              width={16}
                              height={16}
                              loading="eager"
                              draggable={false}
                              className="h-5 w-5 rounded-[5px] object-cover md:h-6 md:w-6"
                            />
                            <span className="font-mono text-[10px] font-semibold leading-none text-red-300 tabular-nums md:text-[12px]">
                              {fr ? `−${item.cost} €` : `−€${item.cost}`}
                            </span>
                          </div>
                          </div>
                        ) : item.type === 'post' ? (
                          <div className="emp-dayin absolute inset-0">
                          <div className={`${avantCell} emp-tired bg-white/[0.04]`} style={{ animationDelay: `${-(idx * 0.37) % 2.6}s` }}>
                            <span className="h-3.5 w-3.5 overflow-hidden rounded-[3px]">
                              <NetAppIcon net={item.net} />
                            </span>
                            <span className="whitespace-nowrap font-mono text-[9px] leading-none tracking-tighter text-zinc-500 tabular-nums md:text-[10px] md:tracking-normal">
                              {item.views} {fr ? 'vues' : 'views'}
                            </span>
                          </div>
                          </div>
                        ) : (
                          <div className={`${avantCell} emp-avant`}>
                            <span className="h-1 w-1 rounded-full bg-white/[0.14]" />
                            <div className="emp-miss absolute inset-0 flex flex-col items-center justify-center gap-0.5 rounded-[18px] md:rounded-[20px] bg-red-500/[0.1] opacity-0">
                              <span className="font-mono text-[10px] font-semibold leading-none text-red-400 md:text-[11px]">0</span>
                              <span className="font-mono text-[8px] uppercase leading-none tracking-[0.04em] text-red-400/80 md:text-[9px]">{fr ? 'post' : 'post'}</span>
                            </div>
                          </div>
                        )}

                        <div className="absolute inset-0 scale-90 opacity-0 transition-[opacity,transform] duration-300 ease-out group-data-[on=1]:scale-100 group-data-[on=1]:opacity-100">
                          <DayContent j={idx} />
                        </div>
                        {RDV_AT[idx] && (
                          <span
                            className="emp-rdv pointer-events-none absolute -bottom-1 -right-1 z-[5] flex items-center gap-[3px] rounded-full px-1 py-[2px] text-[8px] font-bold leading-none shadow-[0_3px_10px_rgba(0,0,0,0.55)] md:-bottom-1.5 md:-right-1.5 md:px-1.5 md:py-[3px] md:text-[10px]"
                            style={{ background: CURSORS[SETTER].color, color: '#0a0a0a' }}
                          >
                            <Phone className="h-2 w-2 shrink-0 md:h-2.5 md:w-2.5" strokeWidth={2.8} aria-hidden />
                            <span className="emp-rdv-n1 tabular-nums">1</span>
                            <span className="emp-rdv-n2 tabular-nums">2</span>
                            <span className="hidden lg:inline">{fr ? 'appel' : 'call'}<span className="emp-rdv-n2">s</span></span>
                          </span>
                        )}
                      </div>
                    )
                  })}
                  <div ref={dailyRef} className="col-span-5 flex flex-col items-center justify-center gap-1 rounded-lg bg-white/5 text-[10px] font-bold text-empire sm:flex-row sm:gap-3 sm:text-sm" style={{opacity:0}}>
                    <span className="flex gap-1">{NET_KEYS.map(n=><span key={n} className="size-3 sm:size-5"><NetAppIcon net={n}/></span>)}</span>
                    {fr?'7 réseaux, tous les jours':'7 networks, every day'}
                  </div>
                </div>

                <div className="relative mt-3 flex items-center justify-between gap-3 text-[11px] text-zinc-500 md:mt-4 md:text-[12px]">
                  <span className="inline-flex items-center gap-2">
                    <span className="relative text-[13px] font-semibold text-red-300 md:text-[14px]">
                      {fr ? '−' : '−€'}<span ref={costTotalRef} className="tabular-nums">0</span>{fr ? ' € / mois d’outils' : ' / mo in tools'}
                      <span
                        ref={costStrikeRef}
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 top-1/2 h-[1.5px] origin-left bg-red-400"
                        style={{ transform: 'scaleX(0)' }}
                      />
                    </span>
                  </span>

                </div>
              </div>


              <div ref={introDimRef} className="pointer-events-none absolute inset-0 z-[24] bg-black" style={{ opacity: 0 }} aria-hidden />
              {TILE_TO_CURSOR.map((k, i) => {
                const c = CURSORS[k]
                return (
                  <div
                    key={`t${i}`}
                    ref={(el) => {
                      tileRefs.current[i] = el
                    }}
                    className="pointer-events-none absolute left-0 top-0 z-[25] flex h-[88px] w-[64px] flex-col items-center justify-center gap-1 rounded-2xl border bg-[#222426] px-1 text-center  md:h-[124px] md:w-[132px] md:gap-1.5 md:px-2"
                    style={{ opacity: 0, borderColor: `${c.color}66`, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16), 0 18px 50px rgba(0,0,0,0.55)' }}
                    aria-hidden
                  >
                    <img src={`/maquette-v5/people/${c.face}.jpg`} alt="" width={44} height={44} draggable={false} className="h-8 w-8 rounded-full object-cover md:h-11 md:w-11" style={{ boxShadow: `0 0 0 2px ${c.color}` }} />
                    <span className="text-[11px] font-semibold leading-none text-white md:text-[13px]">{c.name}</span>
                    <span className="text-[9px] leading-tight md:text-[11px]" style={{ color: c.color }}>{fr ? c.fr : c.en}</span>
                  </div>
                )
              })}
              <div
                ref={introTagRef}
                className="pointer-events-none absolute left-0 top-0 z-[26] whitespace-nowrap text-center"
                style={{ opacity: 0 }}
                aria-hidden
              >
                <div className="text-[18px] font-bold tracking-[-0.03em] text-white md:text-[26px]">{fr ? 'Ton équipe Empire' : 'Your Empire team'}</div>
                <div className="mt-0.5 text-[11px] text-zinc-400 md:text-[13px]">{fr ? '9 personnes sur ton compte, toi tu ne fais rien' : '9 people on your account, you do nothing'}</div>
              </div>
              {CURSORS.map((c, k) => (
                <div key={`g${k}`}>
                  <div
                    ref={(el) => {
                      ghostRefs.current[k] = el
                    }}
                    className="emp-gh pointer-events-none absolute left-0 top-0 z-30 rounded-[9px] border-2 bg-[#14161a] p-[3px] shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
                    style={{ opacity: 0, borderColor: c.color }}
                    aria-hidden
                  >
                    {JOBS.map((jb, i) => (
                      <span key={jb.id} data-p={i}>
                        <JobPreview job={jb.id} />
                      </span>
                    ))}
                  </div>
                  <div
                    ref={(el) => {
                      cursorRefs.current[k] = el
                    }}
                    className="pointer-events-none absolute left-0 top-0 z-40 origin-top-left"
                    style={{ opacity: 0 }}
                    aria-hidden
                  >
                    <MouseArrow color={c.color}/>
                    <span
                      className="absolute left-5 top-5 inline-flex w-max items-center gap-1 whitespace-nowrap rounded-full py-0.5 pl-0.5 pr-2 text-[10px] font-bold md:left-8 md:top-7 md:gap-1.5 md:pr-2.5 md:text-[12px] shadow-[0_4px_14px_rgba(0,0,0,0.5)]"
                      style={{ background: c.color, color: c.ink }}
                      ref={(el) => {
                        labelRefs.current[k] = el
                      }}
                    >
                      <img src={`/maquette-v5/people/${c.face}.jpg`} alt="" width={20} height={20} draggable={false} className="h-4 w-4 rounded-full object-cover md:h-5 md:w-5" />
                      <span className="shrink-0">{c.name}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
