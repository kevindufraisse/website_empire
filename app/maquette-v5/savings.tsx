'use client'

import { createContext, useContext, useState, useRef, type ReactNode } from 'react'
import { Clock3, Info, X } from 'lucide-react'

/** Pas de crédits sur le site (Kevin) : la colonne et le total en crédits ne sont plus rendus, le calcul reste. */
const SHOW_CREDITS = false
const fmt = (n: number) => Math.round(n).toLocaleString('fr-FR')
const duration = (m: number) => m < 60 ? m+' min' : Math.floor(m/60)+' h'+(m%60 ? ' '+String(m%60).padStart(2,'0') : '')
const Defaults = { minutes: 4, hourly: 30, watch: 30 }
type Settings = typeof Defaults
const Estimate = createContext({rates:Defaults, change:(_key:keyof Settings,_value:number)=>{}})

export function MonthlyEstimate({ children }: { children:ReactNode }) {
  const [rates,set] = useState(Defaults)
  return <Estimate.Provider value={{rates,change:(key,value)=>set(prev=>({...prev,[key]:value}))}}>{children}</Estimate.Provider>
}

// 30 montages distincts (12 + 8 + 10), 30 textes adaptés, 210 diffusions.
// Le tarif horaire s'applique uniquement à la publication. Les abonnements et
// les crédits unitaires de CREDIT_COSTS ne sont pas valorisés en euros.
function monthly({ minutes, hourly, watch }:Settings) {
  function row(id:string, label:string, count:number, time:number, unit=0, credits=0) {
    return {id,label,count,time,minutes:time*count,price:unit*count,credits:credits*count}
  }
  const distribution = (id:string,label:string,count:number) => row(id,label,count,minutes,minutes*hourly/60)
  return [
    row('search','Veille quotidienne',30,watch,0,watch ? 10 : 0),
    row('copy','Reels remontés',12,60,50),
    row('clone','Tournages évités',8,20),
    row('autoreact','Reels de réaction',8,20,50,15),
    row('formats','Reels en différents formats',10,45,50),
    row('long','Sélections d’extraits',4,30),
    row('mcp','Bilans via Claude',4,10),
    row('nets','Posts LinkedIn',30,45,90,85),
    row('nets','Adaptations Threads et X',60,5),
    distribution('nets','Publications sur 7 réseaux',30*7),
    distribution('repost','Republications en plus',8),
    distribution('trial','Reels d’essai en plus',4),
    row('shoot','Images LinkedIn',8,15,0,50),
    row('welcome','Messages de bienvenue',100,1),
    row('sales','Préparations d’offres',4,10),
    row('keyword','Réponses aux commentaires',100,1),
    row('mail','Newsletters',4,60,80,115),
    row('link','Analyses de clics',4,5),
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
      <span>Tu gagnes <strong className="whitespace-nowrap tabular-nums text-empire">{duration(minutes)}</strong> par mois{euros > 0 && <>, soit <strong className="whitespace-nowrap tabular-nums text-empire">{fmt(euros)} €</strong> de prestataire</>}</span>
      <Info size={14} className="shrink-0"/>
    </button>
    <dialog ref={dialog} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}
      className="m-auto max-h-[86svh] w-[min(94vw,510px)] overflow-auto overscroll-contain rounded-2xl border border-white/15 bg-[#161619] text-left text-white backdrop:bg-black/75" aria-label="Estimation sur 30 jours">
      <div className="px-4 pb-5">
        <div className="sticky top-0 bg-[#161619] pb-3 pt-1">
          <div className="flex items-center justify-between"><b>Sur 30 jours</b>
            <button type="button" className="grid h-11 w-11 place-items-center" onClick={()=>dialog.current?.close()} aria-label="Fermer"><X size={20}/></button>
          </div>
          <p className="text-xl font-semibold text-empire">{duration(minutes)}{euros>0 && ' ou '+fmt(euros)+' €'}</p>
        </div>
        <p className="mb-3 text-sm text-neutral-300">Cumul des tâches jusqu’à cette étape. Compare le temps de travail manuel au budget de délégation, avant déduction du prix d’Empire.</p>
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
              {key==='minutes'?'Min par publication':'Publication en €/h'}
              <input type="number" inputMode="numeric" min={0} max={key==='minutes'?60:500} value={rates[key]}
                onChange={e=>change(key,Math.min(Number(e.target.max),Math.max(0,Math.round(Number(e.target.value)))))}
                className="mt-1 h-11 w-full rounded-lg border border-white/20 bg-black/30 px-3 text-base font-bold text-white"/>
            </label>)}
          </div>
        </>}
        <table className="w-full text-xs tabular-nums">
          <thead><tr className="text-neutral-400"><th className="text-left">Tâche × volume</th><th>Min/u</th><th>€</th>{SHOW_CREDITS && <th>Crédits</th>}</tr></thead>
          <tbody>{rows.map(r=><tr key={r.label} className="border-t border-white/10 text-center">
            <td className="py-2 pr-1 text-left">{r.label} × {r.count}</td><td>{r.time}</td><td>{r.price?fmt(r.price):''}</td>{SHOW_CREDITS && <td>{r.credits?fmt(r.credits):''}</td>}
          </tr>)}</tbody>
        </table>
        {SHOW_CREDITS && <p className="mt-4 text-sm font-bold">{fmt(credits)} crédits Empire estimés</p>}
        <p className="mt-2 text-xs leading-relaxed text-neutral-400">Veille sur 30 jours, avec une recherche par jour. Une case vide indique un coût non évalué. Montage à 50 €, post LinkedIn à 90 € et newsletter à 80 €. Le tarif horaire couvre uniquement la diffusion.{SHOW_CREDITS && ' Crédits selon l’offre, hors options.'}</p>
      </div>
    </dialog>
  </>
}
