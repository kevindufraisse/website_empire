'use client'

import { createContext, useContext, useState, useRef, type ReactNode } from 'react'
import { Clock3, Info, X } from 'lucide-react'

/** Pas de crédits sur le site (Kevin) : la colonne et le total en crédits ne sont plus rendus, le calcul reste. */
const SHOW_CREDITS = false
const fmt = (n: number) => Math.round(n).toLocaleString('fr-FR')
const duration = (m: number) => m < 60 ? m+' minute'+(m > 1 ? 's' : '') : Math.round(m/60)+' heure'+(Math.round(m/60) > 1 ? 's' : '')
const Defaults = { minutes: 5, hourly: 35, watch: 30 }
type Settings = typeof Defaults
const Estimate = createContext({rates:Defaults, change:(_key:keyof Settings,_value:number)=>{}})

export function MonthlyEstimate({ children }: { children:ReactNode }) {
  const [rates,set] = useState(Defaults)
  return <Estimate.Provider value={{rates,change:(key,value)=>set(prev=>({...prev,[key]:value}))}}>{children}</Estimate.Provider>
}

// 30 montages distincts (12 + 8 + 10), 30 textes adaptés, 210 diffusions.
// Kevin, 22 décembre 2026 : « 32 h, 1 000 € de prestataire, c'est mal calculé, j'estime ça beaucoup plus ».
// Temps et prix revus sur ce que coûte vraiment chaque tâche faite à la main ou confiée à un freelance
// (script + tournage + montage d'un reel, ghostwriter LinkedIn, monteur d'interview, community manager).
// Le tarif horaire (réglable) valorise les tâches sans prix unitaire : diffusion, veille, réponses.
function monthly({ minutes, hourly, watch }:Settings) {
  function row(id:string, label:string, count:number, time:number, unit=0, credits=0) {
    return {id,label,count,time,minutes:time*count,price:unit*count,credits:credits*count}
  }
  const hourlyRow = (id:string,label:string,count:number,time:number,credits=0) => row(id,label,count,time,time*hourly/60,credits)
  const distribution = (id:string,label:string,count:number) => row(id,label,count,minutes,minutes*hourly/60)
  return [
    hourlyRow('search','Veille quotidienne',30,watch,watch ? 10 : 0),
    row('copy','Reels remontés (script, tournage, montage)',12,150,120),
    row('clone','Tournages évités',8,60,100),
    row('autoreact','Reels de réaction',8,60,80,15),
    row('formats','Reels en différents formats',10,120,100),
    row('long','Interviews découpées en extraits',4,180,300),
    hourlyRow('mcp','Bilans via Claude',4,30),
    row('nets','Posts LinkedIn',30,60,150,85),
    row('nets','Adaptations Threads et X',60,10,15),
    distribution('nets','Publications sur 7 réseaux',30*7),
    distribution('repost','Republications en plus',8),
    distribution('trial','Reels d’essai en plus',4),
    row('shoot','Images de posts (photo, miniature)',8,45,60,50),
    hourlyRow('welcome','Messages de bienvenue',100,3),
    hourlyRow('sales','Préparations d’offres',4,45),
    hourlyRow('keyword','Réponses aux commentaires',100,3),
    row('mail','Newsletters',4,120,200,115),
    hourlyRow('link','Analyses de clics',4,30),
  ]
}

export function Savings({ ids }: { ids: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const {rates,change} = useContext(Estimate)
  const rows = monthly(rates).filter(r=>ids.includes(r.id))
  const minutes = rows.reduce((a,r)=>a+r.minutes,0)
  const euros = rows.reduce((a,r)=>a+r.price,0)
  const credits = rows.reduce((a,r)=>a+r.credits,0)
  return <>
    <button type="button" onClick={()=>dialog.current?.showModal()} aria-label="Voir le détail du cumul mensuel estimé"
      className="mx-auto flex min-h-11 items-center justify-center gap-1.5 text-xs text-neutral-300 hover:text-white md:mx-0 lg:text-sm">
      <Clock3 size={14} className="shrink-0"/>
      <span>Tu gagnes <strong className="whitespace-nowrap tabular-nums text-empire">{duration(minutes)}</strong> par mois{euros > 0 && <>, soit <strong className="whitespace-nowrap tabular-nums text-empire">{fmt(euros)}&nbsp;€</strong> de prestataire</>}</span>
      <Info size={14} className="shrink-0"/>
    </button>
    <dialog ref={dialog} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}
      className="m-auto max-h-[86svh] w-[min(94vw,510px)] overflow-auto overscroll-contain rounded-2xl border border-white/15 bg-[#161619] text-left text-white backdrop:bg-black/75" aria-label="Estimation sur 30 jours">
      <div className="px-4 pb-5">
        <div className="sticky top-0 bg-[#161619] pb-3 pt-1">
          <div className="flex items-center justify-between"><b>Sur 30 jours</b>
            <button type="button" className="grid h-11 w-11 place-items-center" onClick={()=>dialog.current?.close()} aria-label="Fermer"><X size={20}/></button>
          </div>
          <p className="text-xl font-semibold text-empire">{duration(minutes)}{euros>0 && ' ou '+fmt(euros)+'\u00a0€'}</p>
        </div>
        <p className="mb-3 text-sm text-neutral-300">Cumul des tâches jusqu’à cette étape. Voici le temps que ces tâches te prennent, et leur prix chez un prestataire. Le prix d’Empire n’est pas déduit.</p>
        <label className="mb-4 flex items-center justify-between gap-3 text-sm text-neutral-300">
          Veille en minutes par jour
          <input type="number" min="0" max="240" inputMode="numeric" value={rates.watch}
            onChange={e=>change('watch',Math.max(0,Math.min(240,Math.round(Number(e.target.value)))))}
            className="h-11 w-20 rounded-lg border border-white/20 bg-black/30 px-3 text-base font-bold text-white"/>
        </label>
        {ids.includes('nets') && <>
          <p className="text-sm font-bold">30 jours × 7 réseaux = 210 publications</p>
          <p className="my-2 text-xs leading-relaxed text-neutral-300">Chaque jour, un Reel sur 4 réseaux et un texte adapté à LinkedIn, Threads et X. Les republications et essais s’ajoutent à ce rythme.</p>
          <div className="mb-4 grid grid-cols-2 gap-3">
            {(['minutes','hourly'] as const).map(key=><label key={key} className="text-xs text-neutral-300">
              {key==='minutes'?'Minutes par publication':'Tarif horaire en €'}
              <input type="number" inputMode="numeric" min={0} max={key==='minutes'?60:500} value={rates[key]}
                onChange={e=>change(key,Math.min(Number(e.target.max),Math.max(0,Math.round(Number(e.target.value)))))}
                className="mt-1 h-11 w-full rounded-lg border border-white/20 bg-black/30 px-3 text-base font-bold text-white"/>
            </label>)}
          </div>
        </>}
        <table className="w-full text-xs tabular-nums">
          <thead><tr className="text-neutral-400"><th className="text-left">Tâche × volume</th><th className="px-1">Minutes par tâche</th><th className="px-1">Total en €</th>{SHOW_CREDITS && <th>Crédits</th>}</tr></thead>
          <tbody>{rows.map(r=><tr key={r.label} className="border-t border-white/10 text-center">
            <td className="py-2 pr-1 text-left">{r.label} × {r.count}</td><td>{r.time}</td><td>{r.price?fmt(r.price):''}</td>{SHOW_CREDITS && <td>{r.credits?fmt(r.credits):''}</td>}
          </tr>)}</tbody>
        </table>
        {SHOW_CREDITS && <p className="mt-4 text-sm font-bold">{fmt(credits)} crédits Empire estimés</p>}
        <p className="mt-2 text-xs leading-relaxed text-neutral-400">Estimation sur 30 jours, à partir des tarifs freelances courants : reel écrit, tourné et monté à 120&nbsp;€, post LinkedIn par un ghostwriter à 150&nbsp;€, interview découpée à 300&nbsp;€, newsletter à 200&nbsp;€. Les tâches sans prix de prestataire sont comptées au tarif horaire.{SHOW_CREDITS && ' Crédits selon l’offre, hors options.'}</p>
      </div>
    </dialog>
  </>
}
