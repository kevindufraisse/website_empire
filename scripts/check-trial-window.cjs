'use strict'

// Les 48 heures de « tout Empire pendant 7 jours » côté site : l'horloge de l'email, puis les textes. Sans réseau.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const ts = require('typescript')
const vm = require('node:vm')

const dir = path.join(__dirname, '../app')
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8')
const H = 3_600_000
let checks = 0
const ok = (v, m) => { assert.ok(v, m); checks++ }

/** offers.ts rejoué avec un faux navigateur et une fausse heure. */
function browser(stored = {}, broken = false) {
  const store = new Map(Object.entries(stored))
  const clock = { now: Date.UTC(2026, 11, 20) }
  const localStorage = {
    getItem: (k) => { if (broken) throw new Error('refusé'); return store.has(k) ? store.get(k) : null },
    setItem: (k, v) => { if (broken) throw new Error('refusé'); store.set(k, String(v)) },
  }
  class FakeDate extends Date { static now() { return clock.now } }
  const js = ts.transpileModule(read('maquette-v5/offers.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  vm.runInNewContext(js, { exports, localStorage, Date: FakeDate, require: () => ({}) })
  return { o: exports, clock }
}
const A = ['a', 'example.test'].join('@')
const B = ['b', 'example.test'].join('@')

{ // Sans email, l'offre reste ouverte.
  const { o } = browser()
  ok(o.trialState() === 'ouverte', 'visiteur sans email')
}
{ // L'heure de création du compte ne bouge plus, même après un autre email.
  const { o, clock } = browser()
  o.saveEmail(A); o.markAccountCreated(A)
  ok(o.trialState() === 'ouverte', 'juste après')
  clock.now += 47 * H + 59 * 60_000
  ok(o.trialState() === 'ouverte', 'avant 48 heures')
  o.saveEmail(A); o.markAccountOlder(A)
  ok(o.trialState() === 'ouverte', 'ressaisi, le compte créé ici garde sa date')
  clock.now += 60_000
  ok(o.trialState() === 'finie', '48 heures pile, comme le serveur')
  o.saveEmail(B)
  ok(o.trialState() === 'ouverte', 'un autre email a ses propres 48 heures')
  o.saveEmail(A); o.markAccountCreated(A); o.markAccountOlder(A)
  ok(o.trialState() === 'finie', 'le premier email ne repart pas à zéro')
}
{ // Email gardé avant ce changement : on ne sait pas depuis quand, on ne promet pas.
  const { o } = browser({ empire_v5_email: A })
  ok(o.trialState() === 'inconnue', 'ancien email sans date')
  o.saveEmail(A)
  ok(o.trialState() === 'inconnue', 'ressaisi, il ne regagne pas 48 heures')
  o.markAccountCreated(A)
  ok(o.trialState() === 'ouverte', 'son compte vient vraiment de naître : ses 48 heures commencent')
}
{ // Compte déjà existant au moment de la première saisie ici.
  const { o } = browser()
  o.saveEmail(A); o.markAccountOlder(A)
  ok(o.trialState() === 'inconnue', 'compte plus ancien que la saisie')
}
{ // Premier essai en panne, puis le serveur répond que le compte existe déjà.
  const { o, clock } = browser()
  o.saveEmail(A)
  clock.now += 60_000
  o.saveEmail(A); o.markAccountOlder(A)
  ok(o.trialState() === 'inconnue', 'panne, puis compte existant')
}
{ // La création n'a jamais été confirmée : après 48 heures, ni promesse ni fausse fin.
  const { o, clock } = browser()
  o.saveEmail(A)
  ok(o.trialState() === 'ouverte', 'panne : comme un visiteur sans email')
  clock.now += 49 * H
  ok(o.trialState() === 'inconnue', 'panne, 49 heures après')
  // Le compte naît enfin : ses 48 heures partent de sa création, comme sur le serveur.
  o.saveEmail(A); o.markAccountCreated(A)
  ok(o.trialState() === 'ouverte', 'création réussie plus tard')
}
{ // L'analyse range chaque réponse du serveur au bon endroit.
  const reveal = read('maquette-v5/reveal.tsx')
  ok(/if \(j\.url\) \{ markAccountCreated\(/.test(reveal), 'compte créé : date confirmée')
  ok(/if \(j\.exists\) markAccountOlder\(/.test(reveal), 'compte existant : à chaque essai')
}
ok(browser({ empire_v5_email: A, empire_v5_email_at: '{cassé' }).o.trialState() === 'inconnue', 'dates illisibles')
ok(browser({}, true).o.trialState() === 'ouverte', 'stockage refusé : comme un visiteur sans email')

// La même durée que l'app, quand son dépôt est à côté.
const app = process.argv[2] || path.join(__dirname, '../../empire-tracking')
const appFile = path.join(app, 'src/lib/trialOffer.ts')
if (fs.existsSync(appFile)) {
  const hours = Number(/OFFER_HOURS = (\d+)/.exec(fs.readFileSync(appFile, 'utf8'))?.[1])
  ok(browser().o.OFFER_HOURS === hours, 'même durée que l’app')
}

// Chaque endroit qui promet les 7 jours lit l'état de l'offre.
for (const f of ['maquette-v5/gates.tsx', 'maquette-v5/firstProject.tsx', 'tarifs/TarifsOffres.tsx', 'tarifs/ProfileOffer.tsx']) {
  ok(/\bconst trial = useTrialState\(\)/.test(read(f)), `${f} lit les 48 heures`)
}
// L'ancienne grille, gardée mais plus affichée : ses chiffres restent vrais.
const gates = read('maquette-v5/gates.tsx')
ok(gates.includes('3 500 crédits par mois') && !gates.includes('2 200 crédits'), 'crédits de Vues en abonnés')
ok(!/[Ss]atisfait ou remboursé|1-1 offert|-50 % les 2 premiers mois<|Offert pour/.test(gates + read('maquette-v5/V5Client.tsx') + read('maquette-v5/offers.ts')), 'mots et réductions retirés')

console.log(`${checks} contrôles verts.`)
