'use strict'

// Rejoue l’analyse avec le vrai classement de la vitrine, sans compte ni appel réseau.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const ts = require('typescript')
const vm = require('node:vm')

function load(name) {
  const file = path.join(__dirname, '../app/maquette-v5', name+'.ts')
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: {module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022},
  }).outputText
  const exports = {}
  vm.runInNewContext(js, {exports,require:load}, {filename:file})
  return exports
}
const {profilePlan,cadence} = load('profilePlan')
const day = 86400000
const fetchedAt = Date.UTC(2026, 11, 19)
const sample = (ages, total=ages.length) => ({times:ages.map(n=>fetchedAt-day*n),sample:total,networks:['youtube']})
const posts = [400,260,520,510,190].map((views,i)=>({id:String(i),views,viewsEstimated:false}))
const p = {net:'instagram',handle:'example',fetchedAt,followers:230,posts,activity:sample([1,4,8,17,26,38])}
const key = (profile,answers)=>profilePlan(profile,answers).primary?.key

assert.equal(key(p),'formats')
assert.equal(profilePlan(p).metrics.median,400)
assert.equal(key({...p,posts:posts.map(v=>({...v,viewsEstimated:true}))}),'welcome')
assert.equal(key({...p,net:'linkedin',followers:22000}),'welcome')
assert.equal(key({...p,net:'linkedin',followers:22000},{greeting:'yes'}),'publish')
assert.equal(key({...p,net:'linkedin',followers:2000,posts:posts.map((v,i)=>({...v,likes:i,comments:1}))}),'publish')
assert.equal(key({...p,posts:[],activity:undefined,followers:null}),undefined)
const sparse = {...p,activity:sample([1,2,23,35])}
assert.equal(key(sparse),'interview')
assert.equal(key(sparse,{help:'ideas'}),'ideas')
assert.equal(key(sparse,{help:'time'}),'interview')
assert.equal(key(sparse,{help:'routine'}),'routine')
assert.equal(key(sparse,{rhythm:'weekly'}),'formats')
assert.equal(cadence(sparse).active,2)
assert.equal(cadence(sparse).count,3)
for(const activity of [sample([1,2,3]),sample([1,3,33],6),sample([1,-3,32]),sample([300]),undefined]){
  assert.equal(cadence({...p,activity}).irregular,false)
}
const other = {...p,followers:2000,posts:posts.map(v=>({...v,views:3200}))}
assert.equal(key({...other,posts:other.posts.map(v=>({...v,caption:'Commente GUIDE'}))}),'keyword')
assert.equal(key({...other,posts:other.posts.map(v=>({...v,caption:'La photo du jour'}))}),'offer')
assert.equal(key({...other,posts:[{views:25000,viewsEstimated:false},...other.posts]}),'repeat')
assert.equal(profilePlan({...other,net:'youtube'}).next.join(), 'instagram,linkedin')
assert.equal(profilePlan({...other,net:'tiktok'}).next.join(), 'instagram,youtube,linkedin')
assert.equal(profilePlan(other).next.join(),'linkedin,threads,twitter')
assert.equal(profilePlan(other,{active:['linkedin','threads']}).next.includes('linkedin'),false)
const dormant={net:'youtube',covered:true,count:0,handle:'example'}
assert.equal(profilePlan(other,{checked:[dormant]}).next[0],'youtube')
assert.match(profilePlan(other,{checked:[dormant]}).primary.why,/aucune publication repérée/)
assert.doesNotMatch(profilePlan(other,{checked:[{...dormant,covered:false}]}).primary.why,/aucune publication/)
console.log('Analyse du profil, historique incomplet, priorités et passage entre réseaux validés.')

const {ownPosts} = load('ownPosts')
assert.equal(ownPosts(null).length,0)
assert.equal(ownPosts({...p,example:true}).length,0)
const measured = posts.map(v=>({...v,caption:'Commente GUIDE '+v.id}))
const breakout = {...p,posts:[...measured,measured[1]],observations:[100,100,100,120,520].map(views=>({views}))}
assert.equal(ownPosts(breakout).map(x=>x.views).join(), '520,510,400')
assert.equal(profilePlan(breakout).metrics.median,100)
assert.equal(key(breakout),'repeat')
assert.equal(key({...breakout,activity:sparse.activity}),'interview')
const text = {caption:'Sans image',textOnly:true,thumb:'avatar',likes:51,comments:4,views:5600}
const linkedin = ownPosts({...p,net:'linkedin',posts:[{...text,likes:72,comments:null,caption:'Incomplet'},text]})
assert.equal(linkedin[0].caption,'Sans image')
assert.equal(linkedin[0].views,null)
assert.equal(linkedin[0].thumb,'')
assert.equal(ownPosts({...p,posts:[text]})[0].views,null)
assert.equal(ownPosts({...p,posts:[{...text,viewsEstimated:true}]})[0].views,null)
assert.equal(ownPosts({...p,posts:[measured[0],measured[0]]}).length,1)
assert.equal(ownPosts({...p,net:'youtube',posts:[text]})[0].views,5600)
console.log('Publications personnelles, compteurs, ordre des priorités et médiane du relevé validés.')

assert.equal(linkedin.length,2)
assert.equal(profilePlan({...p,net:'linkedin',observations:posts.map(()=>({likes:0,comments:0}))}).metrics.median,null)
