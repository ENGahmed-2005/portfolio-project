const assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-resident-personas-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityResidentPersonas.ts','src/lib/cityPedestrian.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {residentConversation}=require(path.join(dir,'cityResidentPersonas.js')),p=require(path.join(dir,'cityPedestrian.js'));
 const actual=p.pedestrianPaths.map(path=>residentConversation(path.id));
 assert.equal(actual.length,10);assert(actual.every(Boolean));
 const stations={'central-west':'experience','central-east':'experience','market-west':'menupilot','market-east':'menupilot','harbour':'archive','library-west':'rukza','studio-west':'process','academy-east':'skills','archive-east':'archive','workshop-east':'services'};
 for(const a of actual){
  assert.equal(a.id,'resident');assert.equal(a.station,stations[a.residentKey]);assert.equal(residentConversation(a.residentKey),a);
  assert.equal(a.x,0);assert.equal(a.z,0);assert(/^#[0-9a-f]{6}$/.test(a.color));
  assert(['work','recruiter','skills','services','journey','process','menupilot','khotwa','rukza'].includes(a.question.destination));
  for(const lang of ['en','ar'])for(const v of [a.role,a.zone,a.greeting,a.question.label,a.question.answer,a.question.action])assert(v[lang].length>2)
 }
 for(const lang of ['en','ar']){
  assert.equal(new Set(actual.map(a=>a[lang])).size,10);
  assert.equal(new Set(actual.map(a=>a.question.label[lang])).size,10);
  assert.equal(new Set(actual.map(a=>a.greeting[lang])).size,10);
 }
 assert.equal(residentConversation('unknown'),undefined);assert.equal(residentConversation('constructor'),undefined);assert.equal(residentConversation('__proto__'),undefined);assert.equal(residentConversation(null),undefined);
 console.log('PASS ten authored bilingual fictional identities, distinct role questions, verified station mappings, stable record references and unknown-key guard');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
