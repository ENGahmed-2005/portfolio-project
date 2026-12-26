const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-city-hosts-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','src/lib/cityHosts.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),h=require(path.join(dir,'cityHosts.js'));
 assert.equal(h.hosts.length,6);assert.equal(new Set(h.hosts.map(x=>x.id)).size,6);
 for(const p of h.hosts){
  assert(!c.collides(p.x,p.z,1),p);assert(![...c.fragments,...c.crates].some(i=>Math.hypot(i.x-p.x,i.z-p.z)<1.4),p);
  assert(!c.crossStreets.some(z=>Math.abs(p.z-z)<4),p);assert(!h.nearbyHost(p.x,p.z,false));assert.equal(h.nearbyHost(p.x,p.z,true),p);
 }
 for(const [id,station] of [['spark','menupilot'],['nabta','khotwa'],['midad','rukza'],['vector','skills'],['wasl','contact']]){
  const p=c.places.find(p=>p.id===station);assert.equal(h.nearbyHost(p.bay[0],p.bay[1],true)?.id,id);
 }
 assert.equal(c.places.length,9);assert(!h.nearbyHost(0,89,true));console.log('Six safe non-solid docents, five station bays within talk range, no obstacle or collectible conflict.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
