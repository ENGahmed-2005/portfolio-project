const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-ground-'));
try {
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityNeighbourhoodGround.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const m=require(path.join(dir,'cityNeighbourhoodGround.js')),city=require(path.join(dir,'city.js'));
 const patches=m.neighbourhoodGround;
 assert(patches.length>120);assert(patches.some(p=>p.kind==='court'));assert(patches.some(p=>Math.abs(p.x-45)<6&&Math.abs(p.z+79)<10));
 for(const [i,p] of patches.entries()){
  assert(m.isNeighbourhoodGroundEligible(p));
  assert(!city.collides(p.x,p.z,.30));
  for(let j=i+1;j<patches.length;j++){
   const q=patches[j];assert(!(Math.abs(p.x-q.x)<(p.w+q.w)/2-.001&&Math.abs(p.z-q.z)<(p.d+q.d)/2-.001));
  }
 }
 for(const p of [{x:45,z:-79,w:1,d:1},{x:59,z:-68,w:1,d:1},{x:67,z:-106,w:1,d:1},{x:116,z:-155,w:1,d:1},{x:45,z:18,w:1,d:1}])assert(!m.isNeighbourhoodGroundEligible(p));
 console.log('Ground patches',patches.filter(p=>p.kind==='sidewalk').length,'sidewalk segments,',patches.filter(p=>p.kind==='court').length,'courts; no footprint overlap or grade/road/quiet conflict');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
