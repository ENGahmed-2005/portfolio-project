const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-outer-ground-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityOuterGround.ts','src/lib/cityNeighbourhoodGround.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {outerGround,isOuterGroundEligible}=require(path.join(dir,'cityOuterGround.js'));
 const {neighbourhoodGround}=require(path.join(dir,'cityNeighbourhoodGround.js'));
 const city=require(path.join(dir,'city.js'));
 const overlap=(a,b,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
 const counts=Object.fromEntries(['walk','court','dry'].map(k=>[k,outerGround.filter(p=>p.kind===k).length]));
 assert(outerGround.length>150&&outerGround.length<1500);assert(counts.court>15&&counts.dry>8);
 assert(outerGround.some(p=>p.x>118&&p.x<149&&p.z>108&&p.z<139&&p.kind!=='walk'),'visible forecourt north of olive garden');
 for(const [i,p] of outerGround.entries()){
  assert(isOuterGroundEligible(p),JSON.stringify(p));
  assert(!city.obstacles.some(q=>overlap(p,q,.64)));
  assert(!neighbourhoodGround.some(q=>overlap(p,q,.01)));
  for(let j=i+1;j<outerGround.length;j++)assert(!overlap(p,outerGround[j],.001));
 }
 for(const p of [{x:134.2,z:155.3,w:1,d:1},{x:98,z:154,w:1,d:1},{x:116,z:-155,w:1,d:1},{x:116,z:108,w:1,d:1},{x:133,z:96,w:1,d:1},{x:65,z:70,w:1,d:1},{x:-120,z:166,w:1,d:1},{x:169,z:130,w:1,d:1},{x:NaN,z:130,w:1,d:1}])assert(!isOuterGroundEligible(p),JSON.stringify(p));
 const area=outerGround.reduce((n,p)=>n+p.w*p.d,0);
 console.log('Outer ground',counts,'area',Math.round(area),'m²; existing central islands and all protected footprints untouched.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
