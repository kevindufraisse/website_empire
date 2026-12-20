'use client'

import { useState } from 'react'
import { ProfileProvider, type Profile, type ProfileNet } from '../profile'
import { Diagnostic, ExitOpportunity, ProfileScope, usePlan } from '../profileAdvice'
import { channels } from '../profilePlan'
import { FirstMonth } from '../firstProject'
import { Modal } from '../gates'
import { offerById } from '../offers'

const regular = [1,3,7,9,16,19,23,26,32]
function profile(name:string, face:string, net:ProfileNet, followers:number, views:number, topic:string, ages=regular):Profile {
  const fetchedAt = Date.UTC(2026,11,19)
  const times = ages.map(age=>fetchedAt-age*86400000)
  return {
    net,handle:name,name,firstName:name.split('.')[0],photo:'/maquette-v5/people/'+face+'.jpg',followers,bio:'',fetchedAt,
    activity:{sample:ages.length,times,networks:net==='instagram'?['youtube']:[]},
    posts:times.map((publishedAt,i)=>({id:String(i),publishedAt,thumb:'/maquette-v5/cal/v'+(1+i%6)+'.jpg',
      views:Math.round(views*(1.4-i*.1)),viewsEstimated:net==='linkedin',likes:net==='linkedin'?120-10*i:undefined,
      caption:i===0?topic:'',url:'https://example.org/'+i})),
  }
}

const cases:[string,Profile][] = [
  ['Irrégulier',profile('lea.studio','lea','instagram',3270,4000,'Le portrait en lumière naturelle',[2,3,22,34,41])],
  ['Peu de vues',profile('theo.atelier','theo','instagram',1620,370,'Comment fixer ses prix ?',regular)],
  ['Petite audience',profile('ines.coach','ines','instagram',284,1740,'Mon premier marathon')],
  ['Grande audience',profile('paul.conseil','paul','linkedin',34620,3000,'Réussir son premier recrutement')],
  ['Commentaires',profile('sarah.cuisine','sarah','instagram',5720,2100,'Commente GUIDE pour recevoir les recettes')],
  ['YouTube',profile('marc.immo','marc','youtube',5210,4700,'Rénover son premier appartement')],
  ['TikTok',profile('nadia.design','nadia','tiktok',17240,9400,'Construire une identité visuelle')],
]

function Result() {
  const {profile:p,plan} = usePlan()!
  const [offer,show] = useState(false)
  const open = ()=>show(true)
  const priority = plan.primary!
  return <>
    <section className="rounded-3xl border border-white/10 bg-[#0d0d0e] p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <img alt="" src={p.photo!} className="size-12 rounded-full object-cover"/>
        <div><p className="text-xs font-medium text-neutral-300">{channels[p.net]} · @{p.handle}</p><h2 className="text-2xl font-semibold tracking-tight">Ton plan de publication</h2></div>
      </div>
      <Diagnostic onOffer={open}/>
    </section>
    <div className="mt-7 text-center text-xs text-neutral-400">Aperçu de la recommandation de sortie</div>
    <ExitOpportunity manual enabled={!offer} label="Voir l’offre adaptée" action={open}/>
    {offer && <Modal onClose={()=>show(false)} wide="xl" steady>
      <FirstMonth demo key={priority.key} handle={p.handle} ask={null} paying={false} error={null} pay={()=>show(false)}/>
      <p className="mt-4 border-t border-white/10 pt-3 text-center text-xs text-neutral-300">
        Exemple fictif · Après la semaine découverte, « {priority.feature} » est inclus dans {offerById(priority.offer).name}.
      </p>
    </Modal>}
  </>
}

export default function Profiles() {
  const [index,select]=useState(0)
  const p=cases[index][1]
  return <main className="min-h-svh bg-[#090909] px-4 py-8 text-white sm:py-14">
    <style>{'[data-chrome=header],[data-chrome=footer]{display:none!important}'}</style>
    <div className="mx-auto max-w-[970px]">
      <p className="text-xs font-semibold uppercase tracking-[.15em] text-empire">Empire · Profils fictifs</p>
      <h1 className="mb-5 mt-2 text-balance text-3xl font-semibold tracking-[-.04em] sm:text-5xl">Quelle priorité pour ce compte ?</h1>
      <div className="mb-6 flex flex-wrap gap-1.5" role="group" aria-label="Choisir un profil fictif">
        {cases.map(([label],i)=><button type="button" key={label} aria-pressed={i===index} onClick={()=>select(i)}
          className="min-h-11 rounded-xl bg-white/[.07] px-3 text-sm font-medium hover:bg-white/15 aria-pressed:bg-white aria-pressed:text-black">{label}</button>)}
      </div>
      <ProfileProvider profile={p} key={p.handle}><ProfileScope temporary><Result/></ProfileScope></ProfileProvider>
    </div>
  </main>
}
