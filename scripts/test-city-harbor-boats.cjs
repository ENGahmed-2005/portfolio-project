const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-boats-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityHarborBoatsData.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const m=require(path.join(dir,'cityHarborBoatsData.js')),boats=m.harborBoats;
 assert.equal(boats.length,18);assert.deepEqual(boats.filter(p=>p.hd).map(p=>p.id),[1,5,12]);
 assert.equal(new Set(boats.map(p=>p.kind)).size,3);
 const boxes=boats.map(m.harborBoatFootprint);
 const hit=(a,b,gap=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+gap&&Math.abs(a.z-b.z)<(a.d+b.d)/2+gap;
 const piers=[{x:-143,z:34,w:34,d:5.5},{x:-159,z:52,w:4,d:35}];
 for(const [i,a] of boxes.entries()){
  assert(a.x+a.w/2<-145);assert(piers.every(b=>!hit(a,b,.45)),'pier clearance '+i);
  for(let j=i+1;j<boxes.length;j++)assert(!hit(a,boxes[j],.50),'boat clearance '+i+' '+j)
 }
 console.log('18 ordinary boats, 3 shapes, existing HD slots, sea/pier and pairwise clearance passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
