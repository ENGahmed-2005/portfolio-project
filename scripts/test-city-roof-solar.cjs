const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-roof-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityRoofSolar.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const m=require(path.join(dir,'cityRoofSolar.js'));
 assert(m.roofSolar.length>10);assert(m.roofSolar.some(p=>p.building.x===35&&p.building.z===-94));assert(m.roofSolar.some(p=>p.building.x===59&&p.building.z===-92));
 for(const p of m.roofSolar){const b=p.building;assert(m.roofSolarCandidate(b));assert(m.roofSolarClear(b,p));assert(p.panelCount===2||p.panelCount===3);assert(p.y>b.h+.18&&p.y+p.d*Math.sin(p.tilt)/2<b.h+1.0);}
 assert(!m.roofSolarCandidate({x:116,z:-155,w:11,d:12,h:8,color:"#fff",damaged:true}));
 assert(!m.roofSolarCandidate({x:35,z:65,w:9,d:9,h:9,color:"#fff"}));
 const n=m.roofSolar.reduce((a,p)=>a+p.panelCount,0);console.log(m.roofSolar.length,'roof arrays;',n,'panels; no parapet, stair room, tank or dish footprint intersection. Triangles',(n+m.roofSolar.length*4)*12+n*2);
}finally{fs.rmSync(dir,{recursive:true,force:true})}
