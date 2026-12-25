const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-lamps-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityFacadeLamps.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const m=require(path.join(dir,'cityFacadeLamps.js'));const c=require(path.join(dir,'city.js'));
 assert(m.facadeLamps.length>=12);assert(m.facadeLamps.some(p=>p.building.x===35&&p.building.z===-94));assert(m.facadeLamps.some(p=>p.building.x===59&&p.building.z===-92));
 for(const [i,p] of m.facadeLamps.entries()){
  const b=p.building;assert(m.ordinaryLampBuilding(b)&&!b.damaged&&!b.showcase);assert.equal(p.z,b.z+b.d/2);assert(p.x>b.x-b.w/2+.5&&p.x<b.x+b.w/2-.5);
  assert(m.lampPoolClear({x:p.poolX,z:p.poolZ,w:p.poolW,d:p.poolD}));
  assert(!c.collides(p.poolX,p.poolZ,.3));
  for(let j=i+1;j<m.facadeLamps.length;j++){const q=m.facadeLamps[j];assert(!(Math.abs(p.poolX-q.poolX)<(p.poolW+q.poolW)/2-.001&&Math.abs(p.poolZ-q.poolZ)<(p.poolD+q.poolD)/2-.001));}
 }
 assert.equal(m.facadeLampLevel('morning'),0);assert(m.facadeLampLevel('sunset')>0&&m.facadeLampLevel('night')>m.facadeLampLevel('sunset'));
 assert(!m.ordinaryLampBuilding({x:116,z:-155,w:10,d:10,h:10,color:'#fff',damaged:true}));
 console.log(m.facadeLamps.length,'ordinary wall fixtures and disjoint ground pools; protected, road, canal, quiet and flat-ground guards.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
