const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-market-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),m=require(path.join(dir,'cityCoastalMarketData.js')),e=require(path.join(dir,'cityEntryCameraData.js'));
 const {marketBounds:b,marketStalls,marketGroundObstacles,marketCameraObstacles,marketView,marketPassage}=m;
 assert(c.sceneryStops.some(p=>p.id==='market'&&p.x===marketView.x&&p.z===marketView.z));
 assert(!c.collides(marketView.x,marketView.z,.36));assert(c.collides(marketView.x,marketView.z,1.02));
 assert(!c.collides(marketView.parking.x,marketView.parking.z,1.02));
 for(const p of marketStalls){
  assert(p.x-p.w/2>=b.minX&&p.x+p.w/2<=b.maxX&&p.z-p.d/2>=b.minZ&&p.z+p.d/2<=b.maxZ);
  assert(c.collides(p.x,p.z,.36));
 }
 assert(marketCameraObstacles.filter(o=>o.bottom>2.29).length===4);
 // Clear path on the market itself, through the awning shadow, and out both ends.
 for(const x of [-85.2,-84.8,-84.23,-83.8,-83.3])for(let z=22.6;z<=39.55;z+=.15)assert(!c.collides(x,z,.36),[x,z]);
 assert(marketPassage.every(p=>!c.collides(p.x,p.z,.36)));
 // Southern return connects to the original harbour walk; no wall across the street.
 for(let z=39.5;z<=44;z+=.15)assert(!c.collides(-84.23,z,.36));
 for(let x=-94;x<=-84.23;x+=.15)assert(!c.collides(x,44,.36));
 // Whole parcel remains outside the main x=-79 vehicle road.
 for(const x of [-79.8,-79,-78.2])for(let z=22;z<=46;z+=.25)assert(!c.collides(x,z,1.02));
 const overlaps=(a,p)=>a.minX<p.x+p.w/2&&a.maxX>p.x-p.w/2&&a.minZ<p.z+p.d/2&&a.maxZ>p.z-p.d/2;
 assert(!c.secondaryBuildings.some(p=>overlaps(b,p)),'market is outside the building volume');
 assert(marketGroundObstacles.length===3);
 // Both columns block the real character, not the open portal underneath.
 assert(e.entryGroundObstacles.length===2);
 for(const p of e.entryGroundObstacles){
  assert(c.collides(p.x,p.z,.36));assert(c.collides(p.x,p.z,1.02));
  assert(c.collides(p.x,83.65,.36));assert(!c.collides(p.x,84.05,.36));
 }
 for(const x of [-2.6,0,2.6])for(let z=81.8;z<=84.2;z+=.10)assert(!c.collides(x,z,1.02),[x,z]);
 console.log('Market: three actual stall footprints, five sampled 17m clear pedestrian lanes, two entrances, harbour return, parking and vehicle avenue clear; entry columns block, centre portal clear.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
