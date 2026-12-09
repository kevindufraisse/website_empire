/**
 * Pourquoi un post a marché, et combien de vues on peut attendre en le refaisant.
 * Fonctions pures, sans réseau. Les effets viennent des posts mesurés sur Empire (audit des titres) :
 * un nom propre ≈ 1,9× la médiane du compte, un montant ≈ 2,0×, un chiffre ≈ 1,6×,
 * le moule « Famille : question » ≈ 0,75× (il freine), un mot négatif : aucun effet mesuré.
 * Formats, par rapport à la médiane du compte : reel illustré 3,6×, clone 2,2×, reel filmé 1,6×,
 * classement 1,0×, citation 0,6×, questions 0,55×.
 * Rien n'est inventé : une raison n'apparaît que si elle est lue dans la légende ou dans les vues.
 */

export type FeatureKey = 'name' | 'amount' | 'number' | 'colon' | 'negative'

export type Feature = {
  key: FeatureKey
  /** Le passage lu dans la légende, pour le citer. */
  match: string
  /** L'effet mesuré sur Empire, par rapport à la médiane du compte. 1 = aucun effet. */
  lift: number
}

export const TITLE_EFFECTS: Record<FeatureKey, { label: string; lift: number }> = {
  name: { label: 'Un nom propre', lift: 1.9 },
  amount: { label: 'Un montant', lift: 2.0 },
  number: { label: 'Un chiffre', lift: 1.6 },
  colon: { label: 'Le moule « Famille : question »', lift: 0.75 },
  negative: { label: 'Un mot négatif', lift: 1 },
}

export type FormatKey = 'illustre' | 'clone' | 'filme' | 'classement' | 'citation' | 'questions'

export const FORMAT_LIFTS: Record<FormatKey, { label: string; lift: number }> = {
  illustre: { label: 'Reel illustré', lift: 3.6 },
  clone: { label: 'Clone', lift: 2.2 },
  filme: { label: 'Reel filmé', lift: 1.6 },
  classement: { label: 'Classement', lift: 1.0 },
  citation: { label: 'Citation', lift: 0.6 },
  questions: { label: 'Questions', lift: 0.55 },
}

export const MEASURED = 'd’après les posts mesurés sur Empire'

/* ------------------------------------------------------------------ */
/* Lecture de la légende                                               */
/* ------------------------------------------------------------------ */

/** Mots en majuscule qui ne sont pas des noms : pronoms, articles, réseaux, jours, mois, anglais courant. */
const NOT_NAMES = new Set([
  'je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'les', 'le', 'la', 'un', 'une', 'des', 'du', 'de',
  'et', 'mais', 'ou', 'donc', 'or', 'ni', 'car', 'si', 'quand', 'ce', 'cet', 'cette', 'ces', 'mon', 'ma', 'mes',
  'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'notre', 'votre', 'leur', 'leurs', 'pourquoi', 'comment', 'voici', 'voilà',
  'bonjour', 'salut', 'merci', 'ici', 'tout', 'tous', 'toute', 'toutes', 'aujourd', 'demain', 'hier', 'oui', 'non',
  'instagram', 'linkedin', 'tiktok', 'youtube', 'facebook', 'threads', 'twitter', 'reel', 'reels', 'story', 'stories',
  'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche',
  'janvier', 'février', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'aout', 'septembre', 'octobre', 'novembre', 'décembre', 'decembre',
  'the', 'this', 'that', 'these', 'those', 'you', 'your', 'my', 'we', 'our', 'they', 'his', 'her', 'and', 'but', 'when',
  'what', 'why', 'how', 'here', 'there', 'follow', 'comment', 'like', 'share', 'save', 'link', 'bio', 'dm', 'part',
  'abonne', 'abonnez', 'commente', 'commentez', 'partage', 'partagez', 'enregistre', 'lien',
  'avec', 'pour', 'dans', 'sur', 'sans', 'chez', 'alors', 'puis', 'ensuite', 'enfin', 'bref', 'voila', 'ça', 'ca', 'c', 'j',
])

const NAME_RX = /^[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ'’-]{2,}$/
const AMOUNT_RX = /(\d[\d\s .,]*\s?(?:k€|m€|€|\$|euros?|dollars?|balles|k(?![a-z])))|(?:[€$]\s?\d[\d\s .,]*)/i
const NUMBER_RX = /\d+(?:[ .,]\d+)*/
const NEGATIVE_RX = /(?<![\p{L}])(pires?|jamais|erreurs?|arr[eê]te[sz]?|stop|morts?|[ée]checs?|nuls?|perdu[es]?|rat[ée]s?|danger|probl[èe]mes?|faux|mensonges?|arnaques?)(?![\p{L}])/iu

function cleanCaption(c: string): string {
  return c
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/#[\p{L}\p{N}_]+/gu, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim()
}

/** La première ligne lisible : c'est l'accroche qu'on voit avant « plus ». */
function firstLine(c: string): string {
  return (c.split(/\n+/).map((l) => l.trim()).find((l) => l.length > 0) || '').slice(0, 220)
}

function findName(text: string): string | null {
  const mention = text.match(/@[\w.]{2,30}/)
  const lines = text.split(/\n+/)
  for (const line of lines) {
    for (const sentence of line.split(/(?<=[.!?…]["”»')]?)\s+/)) {
      const words = sentence.split(/\s+/).map((w) => w.replace(/^[«"“(]+|[»"”),.;:!?…]+$/g, ''))
      // Le premier mot qui porte une lettre ouvre la phrase (un emoji ou un tiret devant ne compte pas).
      const start = words.findIndex((w) => /\p{L}/u.test(w))
      for (let i = start + 1; start >= 0 && i < words.length; i++) {
        const w = words[i]
        if (!NAME_RX.test(w)) continue
        if (NOT_NAMES.has(w.toLowerCase().replace(/['’].*$/, ''))) continue
        // Deux mots en majuscule qui se suivent : un prénom et un nom, on cite les deux.
        const next = words[i + 1]
        return next && NAME_RX.test(next) && !NOT_NAMES.has(next.toLowerCase()) ? `${w} ${next}` : w
      }
    }
  }
  return mention ? mention[0] : null
}

/** Ce qu'on lit dans une légende : nom, montant ou chiffre, moule à deux-points, mot négatif. */
export function captionFeatures(caption: string | null | undefined): Feature[] {
  if (!caption) return []
  const text = cleanCaption(caption)
  if (!text) return []
  const out: Feature[] = []
  const name = findName(text)
  if (name) out.push({ key: 'name', match: name, lift: TITLE_EFFECTS.name.lift })
  const amount = text.match(AMOUNT_RX)
  if (amount) out.push({ key: 'amount', match: amount[0].trim(), lift: TITLE_EFFECTS.amount.lift })
  else {
    const num = text.match(NUMBER_RX)
    if (num) out.push({ key: 'number', match: num[0].trim(), lift: TITLE_EFFECTS.number.lift })
  }
  const head = firstLine(text)
  if (/^[^:\n?!]{2,45}\s?:\s*\S/.test(head) && !/\d:\d/.test(head)) {
    out.push({ key: 'colon', match: head.split(':')[0].trim(), lift: TITLE_EFFECTS.colon.lift })
  }
  const neg = text.match(NEGATIVE_RX)
  if (neg) out.push({ key: 'negative', match: neg[0], lift: TITLE_EFFECTS.negative.lift })
  return out
}

/* ------------------------------------------------------------------ */
/* Chiffres                                                            */
/* ------------------------------------------------------------------ */

export function median(nums: number[]): number {
  const v = nums.filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b)
  if (!v.length) return 0
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

export const fmtLift = (x: number) => {
  if (x >= 10) return `${Math.round(x)}×`
  const s = x.toFixed(x < 1 ? 2 : 1).replace(/0$/, '').replace(/\.$/, '')
  return `${s.replace('.', ',')}×`
}

/** Arrondi lisible : deux chiffres significatifs. */
export function roundNice(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0
  if (n < 100) return Math.max(10, Math.round(n / 10) * 10)
  const p = 10 ** (Math.floor(Math.log10(n)) - 1)
  return Math.round(n / p) * p
}

export type Reason = { text: string; tone: 'up' | 'down' | 'flat' }

/** Le passage cité, coupé au dernier mot entier avant 28 caractères, avec « … ». */
const quote = (s: string) => {
  if (s.length <= 28) return `« ${s} »`
  const cut = s.slice(0, 27)
  const sp = cut.lastIndexOf(' ')
  return `« ${(sp > 10 ? cut.slice(0, sp) : cut).replace(/[\s,.;:!?–-]+$/, '')}… »`
}

/**
 * Pourquoi ce post a marché. La comparaison à la médiane du compte vient d'abord quand on la connaît,
 * puis ce qu'on lit dans la légende, chaque fois avec l'effet mesuré sur Empire.
 */
export function analyzeCaption(caption: string | null | undefined, views: number, refMedian?: number | null): Reason[] {
  const out: Reason[] = []
  if (refMedian && refMedian > 0 && views > 0) {
    const r = views / refMedian
    if (r >= 1.3) out.push({ text: `${fmtLift(r)} la médiane de ce compte.`, tone: 'up' })
    else if (r < 0.8) out.push({ text: `Sous la médiane de ce compte (${fmtLift(r)}).`, tone: 'down' })
    else out.push({ text: `Dans la moyenne de ce compte (${fmtLift(r)} la médiane).`, tone: 'flat' })
  }
  const feats = captionFeatures(caption).sort((a, b) => b.lift - a.lift)
  for (const f of feats) {
    if (f.key === 'negative') out.push({ text: `${TITLE_EFFECTS.negative.label} (${quote(f.match)}) : aucun effet mesuré sur Empire.`, tone: 'flat' })
    else if (f.key === 'colon') out.push({ text: `${TITLE_EFFECTS.colon.label} (${quote(`${f.match} : …`)}) : ${fmtLift(f.lift)} ${MEASURED}, il freine.`, tone: 'down' })
    else out.push({ text: `${TITLE_EFFECTS[f.key].label} dans l’accroche (${quote(f.match)}) : ${fmtLift(f.lift)} la médiane, ${MEASURED}.`, tone: 'up' })
  }
  if (!feats.length) {
    out.push({
      text: caption && cleanCaption(caption) ? 'Ni nom propre, ni chiffre, ni montant dans l’accroche.' : 'Pas de légende lisible : l’accroche est dans la vidéo.',
      tone: 'flat',
    })
  }
  return out
}

/** L'effet combiné des traits d'une accroche : le plus fort des effets positifs (ils ne s'additionnent pas), freiné par le moule à deux-points. */
export function featureLift(features: Feature[]): number {
  const pos = features.filter((f) => f.lift > 1).reduce((m, f) => Math.max(m, f.lift), 1)
  const neg = features.filter((f) => f.lift < 1).reduce((m, f) => m * f.lift, 1)
  return pos * neg
}

export type Estimate = {
  low: number
  high: number
  /** La médiane des posts du visiteur. */
  median: number
  formatLift: number
  featureLift: number
  /** Les traits qui comptent dans le calcul : le plus fort des positifs, puis ce qui freine. */
  parts: Feature[]
}

/**
 * Combien de vues le visiteur peut attendre s'il poste ce format avec cette accroche : sa médiane × l'effet du format
 * × l'effet de l'accroche, ± 35 %, arrondi. Null s'il a moins de 3 posts avec des vues : on n'estime pas sur rien.
 */
export function estimateViews(visitorPosts: { views: number }[] | null | undefined, formatKey: FormatKey, features: Feature[]): Estimate | null {
  const vs = (visitorPosts || []).map((p) => p.views).filter((v) => v > 0)
  if (vs.length < 3) return null
  const med = median(vs)
  if (!med) return null
  const fl = FORMAT_LIFTS[formatKey].lift
  const tl = featureLift(features)
  const mid = med * fl * tl
  const best = features.filter((f) => f.lift > 1).sort((a, b) => b.lift - a.lift)[0]
  const parts = [...(best ? [best] : []), ...features.filter((f) => f.lift < 1)]
  return { low: roundNice(mid * 0.65), high: roundNice(mid * 1.35), median: med, formatLift: fl, featureLift: tl, parts }
}
