const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-pocket-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityNeighbourhoodGround.ts','src/lib/cityFacadeLamps.ts','src/lib/cityPocketPlantingData.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),n=require(path.join(dir,'cityNeighbourhoodGround.js')),f=require(path.join(dir,'cityFacadeLamps.js')),m=require(path.join(dir,'cityPocketPlantingData.js'));
 const overlap=(a,b,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
 assert.equal(m.pocketPlantings.length,12);assert.equal(m.pocketPlantingObstacles.length,12);assert.equal(m.pocketPlantingCameraTrees.length,12);
 assert.equal(n.neighbourhoodGround.filter(p=>p.kind==='sidewalk').length,517);assert.equal(n.neighbourhoodGround.filter(p=>p.kind==='court').length,6);assert.equal(f.facadeLamps.length,16);
 for(const [i,p] of m.pocketPlantings.entries()){
  assert(c.ordinaryCollectibleArea(p.x,p.z));assert(c.collides(p.x,p.z,.36)&&c.collides(p.x,p.z,1.02));
  assert(c.obstacles.some(q=>q.x===p.x&&q.z===p.z&&q.w===p.w&&q.d===p.d));
  assert(!c.obstacles.some(q=>!(q.x===p.x&&q.z===p.z&&q.w===p.w&&q.d===p.d)&&overlap(p,q,.25)));
  assert(!c.bridges.some(r=>Math.abs(p.x-r)<p.w/2+(r===0?6:2.75)+.35));
  assert(!c.crossStreets.some(r=>Math.abs(p.z-r)<p.d/2+3.5));
  assert(!c.canals.some(k=>Math.abs(k.z-p.z)<k.width/2+p.d/2+2));
  assert(![...c.places,...c.sceneryStops,...c.fragments,...c.crates].some(q=>Math.hypot(p.x-q.x,p.z-q.z)<2.5));
  assert(!n.neighbourhoodGround.some(q=>overlap(p,q,.2)));assert(!f.facadeLamps.some(q=>overlap(p,{x:q.poolX,z:q.poolZ,w:q.poolW,d:q.poolD},.2)));
  for(const q of m.pocketPlantings.slice(i+1))assert(!overlap(p,q,1));
 }
 console.log('12 physical beds with camera footprints; original 517 sidewalks,6 courts,16 lamps unchanged; static clearance, objective and quiet guards passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
