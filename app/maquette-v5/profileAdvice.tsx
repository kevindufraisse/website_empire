'use client'

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronRight, X } from 'lucide-react'
import { benefit, cadence, channels, number, profilePlan, type Answers, type Channel, type Plan, type Priority } from './profilePlan'
import { checkOtherProfile, useProfile, type Profile, type ProfileNet } from './profile'

type Data = { temporary?:boolean; profile: Profile; plan: Plan; answers: Answers; edit: (changes: Answers) => void }
const Context = createContext<Data|null>(null)
export const usePlan = () => useContext(Context)

export function ProfileScope({children,temporary}: { children: ReactNode; temporary?:boolean }) {
  const profile = useProfile()
  const key = profile && !profile.example ? 'empire:answers:'+profile.net+':'+profile.handle.toLowerCase() : ''
  const [updates,set] = useState<{key:string;value:Answers}|null>(null)
  const answers = useMemo<Answers>(() => {
    if (updates?.key === key) return updates.value
    if (key && !temporary) try {
      const a = JSON.parse(sessionStorage.getItem(key) || '{}')
      if (a && typeof a==='object' && (!a.active || Array.isArray(a.active)) && (!a.checked || Array.isArray(a.checked))) return a
    } catch { /* mémoire locale indisponible */ }
    return {}
  },[key,temporary,updates])
  const plan = useMemo(()=>profile && key ? profilePlan(profile,answers) : null,[profile,key,answers])
  const edit = (changes: Answers) => {
    const value = {...answers,...changes}
    set({key,value})
    try { if(!temporary) sessionStorage.setItem(key,JSON.stringify(value)) } catch {}
  }
  return <Context.Provider value={profile && plan ? {profile,plan,answers,edit,temporary}:null}>{children}</Context.Provider>
}

const pill = 'inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/15 bg-white/[0.03] px-3 text-[13px] font-medium text-neutral-300 aria-pressed:border-empire/70 aria-pressed:bg-empire/10 aria-pressed:text-empire'
function CheckChannel({data}: { data: Data }) {
  const {profile,answers} = data
  const options = (['instagram','youtube','linkedin','tiktok'] as const).filter(n=>n!==profile.net)
    .sort((a,b)=>Number(!!profile.activity?.networks.includes(b))-Number(!!profile.activity?.networks.includes(a)))
  const [net,choose] = useState<ProfileNet>(options[0])
  const [value,set] = useState('')
  const [busy,working] = useState(false)
  const [error,warn] = useState('')
  const abort = useRef<AbortController|null>(null)
  const current = useRef(data)
  current.current=data
  useEffect(()=>()=>abort.current?.abort(),[])
  const check = async () => {
    const handle = value.trim().replace(/^@/,'')
    if(!/^[a-zA-Z0-9._-]{1,60}$/.test(handle)){warn('Saisis ton identifiant public, sans le lien.');return}
    const request = new AbortController()
    abort.current=request
    working(true);warn('')
    const other=await checkOtherProfile(net,handle,request.signal)
    if(request.signal.aborted)return
    working(false)
    if(!other || other.example || other.net!==net){warn('Compte illisible. Tu peux indiquer tes réseaux manuellement.');return}
    const {count,covered,enough}=cadence(other)
    const result={net,handle:other.handle,count,covered,enough}
    const {edit,answers:latest} = current.current
    const checked=[...(latest.checked??[]).filter(c=>c.net!==net),result]
    const active=(latest.active??[]).filter(n=>n!==net)
    if(count) active.push(net)
    edit({checked,active:count || covered ? active:latest.active})
    set('')
  }
  return <div className="mt-3">
    <p className="text-xs text-neutral-300">Vérifie les publications d’un autre de tes profils publics.</p>
    <div className="mt-2 flex flex-wrap gap-1">
      <select aria-label="Réseau à vérifier" disabled={busy} className="min-h-11 rounded-lg bg-[#27272a] px-1 text-[13px]" value={net}
        onChange={e=>{choose(e.target.value as ProfileNet);set('');warn('')}}>
        {options.map(n=><option key={n} value={n}>{channels[n]}</option>)}
      </select>
      <input aria-label="Autre identifiant public" value={value} onChange={e=>set(e.target.value)} disabled={busy} maxLength={61}
        autoComplete="off" autoCapitalize="none" placeholder="@identifiant" className="min-h-11 w-24 min-w-0 flex-1 rounded-lg border border-white/15 bg-transparent px-2 text-base"
        onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void check()}}}/>
      <button type="button" className="min-h-11 rounded-lg bg-white/10 px-2 text-[13px] text-empire disabled:opacity-50" onClick={check} disabled={busy||!value.trim()}>{busy?'Lecture…':'Vérifier'}</button>
    </div>
    <div aria-live="polite">
      {error && <p className="pt-2 text-xs text-red-300">{error}</p>}
      {answers.checked?.map(c=><p key={c.net} className="mt-2 break-words text-[13px] text-neutral-200">
        {channels[c.net]} · @{c.handle} · {c.count?(c.covered?'':'au moins ')+c.count+' post'+(c.count===1?'':'s')+' sur 28 jours':c.covered?'aucun post repéré sur 28 jours':'dates insuffisantes'}
      </p>)}
    </div>
  </div>
}

function AnswersForm({data}: {data: Data}) {
  const {profile,plan,answers,edit} = data
  const active = answers.active || []
  const links = (Object.keys(channels) as Channel[]).filter(n=>n!==profile.net && profile.activity?.networks.includes(n))
  function options<T extends 'rhythm'|'greeting'|'help'>(key:T, question:string, items: [NonNullable<Answers[T]>,string][]) {
    return <fieldset>
      <legend className="mb-2 text-sm font-semibold">{question}</legend>
      <div className="flex flex-wrap gap-1.5">
        {items.map(([v,label])=><button type="button" className={pill} key={v} aria-pressed={answers[key]===v}
          onClick={()=>edit({[key]: answers[key]===v?undefined:v, ...(key==='rhythm'?{help:undefined}:{})})}>{label}</button>)}
      </div>
    </fieldset>
  }
  return <div className="space-y-4 pb-2 pt-1">
    {options('rhythm','À quel rythme publies-tu sur '+plan.network+' ?', [['rare','Moins d’une fois par semaine'],['weekly','1 à 3 fois par semaine'],['often','4 fois ou plus par semaine']])}

    {(profile.net==='instagram'||profile.net==='linkedin') && options('greeting','Tu écris déjà à tes nouveaux abonnés ?',[['yes','Oui'],['no','Pas encore']])}
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">Où publies-tu aussi ?</legend>
      <p className="mb-2 text-xs text-neutral-400">{!answers.checked?.length && <>Seul ton profil {plan.network} a été analysé. </>}Indique les autres réseaux actifs.</p>
      {links.length>0 && <p className="mb-2 text-xs text-neutral-300">Liens sur ton profil · {links.map(n=>channels[n]).join(', ')}. Sélectionne les comptes où tu publies.</p>}
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(channels) as Channel[]).filter(n=>n!==profile.net).map(n=>
          <button type="button" className={pill} key={n} aria-pressed={active.includes(n)}
            onClick={()=>edit({active:active.includes(n)?active.filter(x=>x!==n):[...active,n]})}>{active.includes(n)&&<Check size={13}/>}{channels[n]}</button>)}
      </div>
    </fieldset>
    {!data.temporary && <CheckChannel data={data}/>}
  </div>
}

function Earnings() {
  const [values,set] = useState(['','',''])
  const [volume, rate, ticket] = values.map(Number)
  const valid = Number.isSafeInteger(volume) && volume>0 && rate>=0 && rate<=100 && ticket>0 && Number.isFinite(volume*rate*ticket) && values.every(v=>v!=='')
  return <details className="border-t border-white/10">
    <summary className="cursor-pointer py-3 text-sm font-semibold">Simuler le chiffre d’affaires de ces échanges</summary>
    <div className="grid gap-2 sm:grid-cols-3">
      {['Nouveaux échanges par mois','Échanges menant à une vente (%)','Vente moyenne (€)'].map((label,i)=>
        <label className="flex flex-col justify-end gap-1 text-xs text-neutral-300" key={label}>{label}
          <input type="number" min={0} step={i===0?1:'any'} max={i===1?100:undefined} inputMode={i===0?'numeric':'decimal'}
            className="min-h-11 w-full rounded-lg border border-white/15 bg-black/50 px-3 text-base text-white" placeholder={['Exemple : 30','Exemple : 5','Exemple : 200'][i]}
            value={values[i]} onChange={e=>set(values.map((v,k)=>k===i?e.target.value:v))}/>
        </label>)}
    </div>
    <p className="my-3 text-sm text-empire" role="status">{valid ? 'Scénario à '+number(Math.round(volume*rate*ticket/100))+' € de chiffre d’affaires par mois, avant frais. Les ventes dépendent de tes hypothèses.' : 'Entre tes trois hypothèses, avec un taux compris entre 0 et 100 %.'}</p>
  </details>
}

function Signals({data}:{data:Data}) {
  const {plan:{followers,metrics:m,rhythm:r},answers} = data
  const hasRate = !!answers.rhythm
  return <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-y border-white/10 py-3 text-xs text-neutral-400 sm:gap-x-8">
    <div className="flex items-center gap-2">
      {r.enough && <div className="hidden h-9 items-end gap-[3px] sm:flex" aria-label="Publications par période de sept jours">
        {r.weeks.map((n,i)=><div title={n+' post'+(n>1?'s':'')} key={i} className="flex h-full flex-col items-center justify-end gap-1 text-[10px] text-neutral-300">
          {n}<i style={{height:Math.max(3,19*n/Math.max(1,...r.weeks))}} className={'w-3 rounded-sm '+(n?'bg-empire':'bg-white/25')}/>
        </div>)}
      </div>}
      <div><b className="mb-0.5 block text-[13px] text-white sm:text-sm">{hasRate?({rare:'Moins de 1 par semaine',weekly:'1 à 3 par semaine',often:'4 et plus par semaine'})[answers.rhythm!]:r.label}</b>
        {hasRate?'Rythme indiqué':r.enough?r.active+' semaine'+(r.active>1?'s actives':' active')+' sur 4':'Rythme à préciser'}</div>
    </div>
    {m.median!==null && <p><b className="mb-0.5 block text-[13px] text-white sm:text-sm">{number(m.median)} {m.unit}</b>Médiane · {m.n} post{m.n>1?'s':''}</p>}
    {followers!=null && <p><b className="mb-0.5 block text-[13px] text-white sm:text-sm">{number(followers)}</b>Abonnés</p>}
  </div>
}

function Advice({item}:{item:Priority}) {
  return <div data-priority={item.key}>
    <h3 className="text-balance text-[21px] font-semibold leading-[1.13] tracking-[-0.035em] sm:text-[26px]">{item.title}</h3>
    <p className="mt-2 text-[14px] leading-snug text-neutral-300">{item.why}</p>
    <p className="mt-2 text-[14px] leading-snug text-white">{item.action}</p>
    <p className="mt-3 border-l-2 border-empire/70 pl-3 text-[13px] leading-snug text-neutral-300">{benefit(item.key)}</p>
  </div>
}

export function Diagnostic({onOffer}:{onOffer:()=>void}) {
  const data = usePlan()
  if (!data) return null
  const {plan,profile,answers,edit} = data
  const item = plan.primary
  const next = plan.candidates.slice(1).filter(x=>x.key!=='publish')
  const help = <fieldset className="my-2">
    <legend className="mb-2 text-sm font-semibold">Qu’est-ce qui te freine le plus ?</legend>
    <div className="flex flex-wrap gap-1">
      {([['ideas','Les idées'],['time','Le temps'],['routine','Le rythme']] as const).map(([v,label])=>
        <button type="button" className={pill} key={v} aria-pressed={answers.help===v}
          onClick={()=>edit({help:answers.help===v?undefined:v})}>{label}</button>)}
    </div>
  </fieldset>
  return <div className="text-left text-white" data-diagnostic>
    <Signals data={data}/>
    <div className="mt-3 sm:grid sm:grid-cols-[1.22fr_1fr] sm:gap-6">
      <div>
        {item && <>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.13em] text-empire">Ta priorité sur {plan.network}</p>
          <Advice item={item}/>
          <button type="button" onClick={onOffer} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-empire">Voir l’offre adaptée <ArrowRight size={16}/></button>
        </>}
      </div>
      <div className="text-sm">
        {(plan.irregular || answers.help) && help}
        <details className="group border-y border-white/10 sm:border-t-0">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold">Préciser mon rythme et mes réseaux <ChevronDown size={16} className="shrink-0 group-open:rotate-180"/></summary>
          <AnswersForm data={data} />
          {!plan.irregular && !answers.help && help}
        </details>
        {next.length>0 || item?.key!=='publish' ? <details className="border-b border-white/10">
          <summary className="min-h-11 cursor-pointer py-3 font-semibold">Les autres pistes pour ton compte</summary>
          {next.map(n=><details key={n.key} className="border-b border-white/10">
          <summary className="cursor-pointer py-3 font-medium text-neutral-200">{n.title}</summary>
          <p className="pb-3 leading-snug text-neutral-300">{n.why} {n.action}</p>
        </details>)}
        {item?.key!=='publish' && <p className="py-3 leading-snug text-neutral-300"><b className="text-white">Diffusion</b> · {plan.networkPlan}</p>}
        </details> : null}
      </div>
    </div>
    {item?.chapter===2 && <div className="mt-2"><Earnings key={profile.handle}/></div>}
  </div>
}

const SEEN = 'empire:priority-shown'
function ExitSheet({data,close,action,label}:{data:Data;close:()=>void;action:()=>void;label:string}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current!
    const overflow=document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow='hidden'
    return ()=>{ dialog.close();document.body.style.overflow=overflow }
  },[])
  const item=data.plan.primary!
  const p=data.profile
  return <dialog ref={ref} aria-label="Ta recommandation personnalisée" onCancel={close} onClick={e=>{if(e.target===e.currentTarget) close()}}
    className="m-auto max-h-[92svh] w-[min(94vw,480px)] max-w-none overflow-y-auto rounded-3xl border border-white/15 bg-[#111214] p-0 text-white shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm">
    <div className="relative p-6 text-left sm:p-8">
      <button type="button" aria-label="Fermer la recommandation" onClick={close} className="absolute right-2 top-2 grid size-11 place-items-center rounded-full text-neutral-300 hover:bg-white/10"><X size={20}/></button>
      <div className="mb-5 flex items-center gap-3 pr-7 text-sm font-medium">
        {p.photo&&<img src={p.photo} alt="" className="size-10 rounded-full object-cover"/>}
        <span className="truncate text-empire">Priorité pour @{p.handle}</span>
      </div>
      <Advice item={item} />
      {item.chapter===2 && <div className="mt-4"><Earnings /></div>}
      <button type="button" onClick={()=>{close();action()}} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-empire px-3 py-4 font-bold text-black">{label}<ArrowRight size={18}/></button>
      <button type="button" onClick={close} className="mt-1 min-h-11 w-full text-sm text-neutral-400 hover:text-white">Continuer ma visite</button>
    </div>
  </dialog>
}

// Aucun piège sur le bouton retour. Au toucher, seule la ligne de recommandation ouvre la fiche.
export function ExitOpportunity({enabled,action,label,manual}:{manual?:boolean;enabled:boolean;action:()=>void;label:string}) {
  const data=usePlan()
  const [show,setShow]=useState(false)
  const shown=useRef(false)
  const available=!!data?.plan.primary && enabled
  const open=()=>{
    shown.current=true
    try { if(!manual)sessionStorage.setItem(SEEN,'1') } catch {}
    setShow(true)
  }
  useEffect(()=>{
    if(manual || !available || shown.current || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const readyAt=Date.now()+10000
    let inside=false
    const move=(e:MouseEvent)=>{ if(e.clientY>90)inside=true }
    const leave=(e:MouseEvent)=>{
      if(!inside || e.relatedTarget || e.clientY>3 || e.buttons || document.hidden || Date.now()<readyAt || shown.current) return
      if(document.querySelector('dialog[open],[role="dialog"]') || document.activeElement?.matches('input,textarea,select,[contenteditable=true]'))return
      try { if(sessionStorage.getItem(SEEN))return } catch {}
      open()
    }
    document.addEventListener('mousemove',move,{passive:true})
    document.addEventListener('mouseout',leave)
    return ()=>{document.removeEventListener('mousemove',move);document.removeEventListener('mouseout',leave)}
  },[available,manual])
  if(!available || !data)return null
  return <>
    <button type="button" data-priority-trigger onClick={open} className="mx-auto my-3 flex min-h-12 w-full max-w-[540px] items-center gap-3 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-left text-sm text-white hover:bg-white/[.07]">
      {data.profile.photo&&<img alt="" src={data.profile.photo} className="size-9 rounded-full object-cover"/>}
      <span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-empire">Priorité pour @{data.profile.handle}</span>{data.plan.primary!.title}</span>
      <ChevronRight className="shrink-0" size={18}/>
    </button>
    {show && <ExitSheet data={data} action={action} label={label} close={()=>setShow(false)}/>}
  </>
}
