const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-road-grade-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityRoadGrade.ts','src/lib/cityGroundContact.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),g=require(path.join(dir,'cityRoadGrade.js')),contact=require(path.join(dir,'cityGroundContact.js'));
 assert(g.gradedRoadPatches.length>=6);
 const near=(a,b,ep=1e-9)=>Math.abs(a-b)<ep;
 assert(c.heightAt(63,-105)>3.5&&g.isGradedRoad(63,-105));
 assert(near(g.gradedRoadHeight(63,-105)-c.heightAt(63,-105),.150));
 assert(near(contact.cityContactGround(63,-105).y-c.heightAt(63,-105),.172));
 assert(!g.isGradedRoad(67,-100));assert(near(contact.cityContactGround(67,-100).y-c.heightAt(67,-100),.074));
 for(const [i,p] of g.gradedRoadPatches.entries()){
  assert(p.maxX>p.minX&&p.maxZ>p.minZ);
  if(p.axis==='cross'){assert(c.crossRoadSpans.some(r=>r.z===p.center&&p.minX>=r.start&&p.maxX<=r.end));assert(near(p.maxZ-p.minZ,6.3))}
  else{assert(c.bridges.includes(p.center));assert(near(p.maxX-p.minX,p.center===0?12:5.5))}
  for(let j=i+1;j<g.gradedRoadPatches.length;j++){const q=g.gradedRoadPatches[j];assert(!(p.minX<q.maxX&&p.maxX>q.minX&&p.minZ<q.maxZ&&p.maxZ>q.minZ),[p,q])}
 }
 console.log('Terrain grade:',g.gradedRoadPatches.length,'non-overlapping exact-footprint patches; asphalt/paint/contact offsets match heightAt; ungraded hill contact unchanged.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
