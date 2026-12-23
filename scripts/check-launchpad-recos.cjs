// node scripts/check-launchpad-recos.cjs
// Les deux recos ajoutées à l'analyse racontent la même chose que le Launchpad de l'app, et l'analyse envoyée
// au compte garde l'adresse des reels : sans elle, « Copie ce reel » ne peut pas s'ouvrir déjà rempli.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const read = (f) => fs.readFileSync(path.join(__dirname, '../app/maquette-v5', f), 'utf8')
const wow = read('wow.tsx')
const offers = read('offers.ts')
for (const part of ['copy: remake ? { url: remake.reel.url,', 'reel: { url: bridge.reel.url,', 'reel: { url: nicheReel.url,']) assert.ok(wow.includes(part), 'adresse perdue : ' + part)
const card = (key) => { const i = wow.indexOf(`key: '${key}',`); assert.ok(i > 0, 'carte absente : ' + key); return wow.slice(i, wow.indexOf('btn: {', i) + 90) }
assert.match(card('subject'), /40 millions de vidéos virales sur TikTok, Instagram et YouTube/)
assert.doesNotMatch(card('subject'), /14 millions|LinkedIn/, 'les 40 millions ne comptent pas LinkedIn')
assert.match(card('subject'), /action: 'search'/)
assert.match(card('face'), /action: 'face'/)
for (const key of ['subject', 'face']) assert.doesNotMatch(card(key), /gratuit|crédit/i)
assert.match(offers, /search: \{ offer: 'idees', row: 'Ce qui marche dans ta niche' \}/)
assert.match(offers, /face: \{ offer: 'idees', row: 'Clone IA' \}/)
// Son clone, le commentaire vers message privé, et une ligne par fonction restante : mêmes mots que l'app quand son dossier est à côté.
for (const [key, action] of [['clone', 'clone'], ['keyword', 'keyword']]) { assert.ok(card(key).includes(`action: '${action}'`), key); assert.doesNotMatch(card(key), /gratuit|crédit/i) }
for (const key of ['trial', 'sales', 'mail', 'shoot']) assert.match(wow, new RegExp(`more\\('${key}', TAG\\.`), 'reco absente : ' + key)
assert.match(wow, /profile\.net === 'instagram' && \(profile\.followers \|\| 0\) >= 1000\) more\('trial'/, 'les reels d’essai seulement à partir de 1 000 abonnés')
const app = path.join(__dirname, '../../empire-tracking/src/lib/launchpad.mjs')
if (fs.existsSync(app)) {
  const fr = fs.readFileSync(app, 'utf8').split("\n  en: {")[0]
  for (const text of ['Montre tes reels à ceux qui ne te suivent pas', 'Publie un post de vente chaque semaine', 'Fais de ton meilleur post une newsletter', 'Fais des photos de toi sans photographe', 'Il reçoit ton lien en message privé.', 'Le faire avec mon clone', 'L’appli Empire l’envoie à chaque nouvel abonné, depuis ton ordinateur.']) assert.ok(wow.includes(text) && fr.includes(text), 'texte différent de l’app : ' + text)
}
// Fermer la fenêtre 49 € : l'analyse revient ouverte et au même endroit. Une animation en pause est vraiment en pause.
const reveal = read('reveal.tsx')
assert.match(reveal, /memo\?\.open \? 'done' : 'idle'/)
assert.match(read('pricingExamples.module.css'), /data-paused=true\] \* \{ animation-play-state:paused !important \}/)
for (const f of ['wow.tsx', 'cardScenes.tsx']) assert.doesNotMatch(read(f), /ressource gratuite/)
// L'offre des 48 heures : 499 € barré à côté de 49 € sur les deux pages de tarifs, seulement tant qu'elle est ouverte.
for (const f of ['TarifsOffres.tsx', 'ProfileOffer.tsx']) assert.match(fs.readFileSync(path.join(__dirname, '../app/tarifs', f), 'utf8'), /!gone && [\s\S]{0,220}<s className="text-lg text-neutral-500">499&nbsp;€<\/s>/, f)
const quiz = fs.readFileSync(path.join(__dirname, '../components/quiz/QuizResult.tsx'), 'utf8')
assert.equal(quiz.match(/\{!QUIZ_ANALYSE && \(?result\./g).length, 2, 'après le quiz : une seule suite, son analyse')
console.log('✓ recos du Launchpad sur le site')
