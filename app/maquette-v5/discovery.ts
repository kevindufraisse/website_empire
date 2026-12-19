import { useEffect, useState } from 'react'
import { creators } from './creators'
import { fetchViralMany, useCompetitors, useProfile, type Reel } from './profile'

let pending: Promise<Reel[]> | undefined
// Les scènes montent au fil du scroll. Garder les mêmes sources pendant toute la visite.
let sessionReels: Reel[] = []

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

export function distinctCreators(items: Reel[], own = '') {
  const seen = new Set(['kevindufraisse', 'dufraissekevin', normalize(own)])
  return items.filter(r => r?.thumb && r.author && Number.isFinite(r.views) && r.views > 0)
    .sort((a,b) => b.views - a.views)
    .filter(r => {
      const key = normalize(r.author!)
      if (seen.has(key) || key.includes('kevindufraisse')) return false
      seen.add(key)
      return true
    })
}

export function useDiscovery() {
  const profile = useProfile()
  const comp = useCompetitors()
  const [wall, setWall] = useState<Reel[]>(sessionReels)
  useEffect(() => {
    if (sessionReels.length) { setWall(sessionReels); return }
    let alive = true
    pending ??= fetchViralMany(['entrepreneur', 'business']).then(lists => {
        const rows = lists.flat()
        if (distinctCreators(rows).length >= 2) sessionReels = rows
        return rows
      }).catch(() => [])
      .finally(() => { pending = undefined })
    pending.then(rows => { if (alive) setWall(rows) })
    return () => { alive = false }
  }, [])
  const choose = (rows: Reel[]) => distinctCreators(rows, profile?.handle)
  const personal = comp.example ? [] : choose(comp.list.map(c => c.best))
  // Les liens signés de ces mêmes Reels expirent. Garder les médias locaux quand l’URL du post correspond.
  const general = choose(wall.map(r => {
    const saved = creators.find(c => c.url === r.url)
    return saved ? {...r, thumb:saved.thumb, authorPhoto:saved.authorPhoto, video:saved.video || r.video} : r
  }))
  const niche = personal.length >= 2
  return { reels: niche ? personal : general.length >= 2 ? general : choose(creators),
    topic: niche ? comp.niche || 'Dans ta niche' : general.length >= 2 ? 'Business' : 'Exemples de reels' }
}
