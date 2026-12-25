const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-collectible-route-'));
(async()=>{try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityRoute.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),r=require(path.join(dir,'cityRoute.js'));
 assert(c.cityNavDestination('chip:f13')?.kind==='collectible');assert(c.cityNavDestination('cache:c01')?.kind==='collectible');
 for(const bad of ['chip:fake','cache:c99','cache:c01:extra','story:c01','chip:memory',null])assert.equal(c.cityNavDestination(bad),null);
 assert.equal(c.nearbyCollectible('chip',{x:116,z:-155},[]),null);assert.equal(c.nearbyCollectible('cache',{x:-116,z:155},[]),null);
 const a=c.nearbyCollectible('chip',c.spawn,[]),b=c.nearbyCollectible('cache',c.spawn,[]);
 assert.equal(a.itemId,'f13');assert.equal(b.itemId,'c01');
 assert.notEqual(c.nearbyCollectible('chip',c.spawn,[a.itemId]).itemId,a.itemId);
 assert.equal(c.nearbyCollectible('cache',c.spawn,c.crates.map(p=>p.id)),null);
 const targets=[...c.fragments.map(p=>'chip:'+p.id),...c.crates.map(p=>'cache:'+p.id)].map(id=>c.cityNavDestination(id)).filter(Boolean);
 assert(targets.length>=30);
 for(const d of targets){assert(c.ordinaryCollectibleArea(d.x,d.z));assert(!c.collides(d.x,d.z,.485))}
 for(const d of [a,b,c.cityNavDestination('chip:f20'),c.cityNavDestination('cache:c05')]){
  for(const mode of ['walk','drive']){
   const result=await r.planCityRoute({start:c.spawn,target:d.id,mode,yieldTask:async()=>{}});
   assert.equal(result.status,'ok',JSON.stringify([d.id,mode,result]));
   assert(result.points.every(p=>c.ordinaryCollectibleArea(p.x,p.z)));
   for(let i=1;i<result.points.length;i++)assert(r.cityRouteSegmentClear(result.points[i-1],result.points[i],mode));
   if(mode==='walk')assert.deepEqual(result.goal,{x:d.x,z:d.z});else{assert(result.parking);assert(r.cityRouteSegmentClear(result.goal,d,'walk'))}
  }
 }
 const rejected=await r.planCityRoute({start:{x:116,z:-155},target:a.id,mode:'walk'});
 assert.equal(rejected.status,'invalid-start');
 console.log(targets.length,'eligible existing collectible destinations, malformed/collected/quiet exclusion, 8 actual pure walk/drive routes and parking passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
