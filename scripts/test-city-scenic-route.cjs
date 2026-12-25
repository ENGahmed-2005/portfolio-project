const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-scenic-route-'));
(async()=>{try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityRoute.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),r=require(path.join(dir,'cityRoute.js'));
 const start={x:c.spawn.x,z:c.spawn.z};
 for(const s of c.sceneryStops){
  const t=c.cityNavDestination(s.id);assert.equal(t.kind,'scenic');assert.deepEqual([t.x,t.z],[s.x,s.z]);
  const route=await r.planCityRoute({start,target:s.id,mode:'walk',yieldTask:async()=>{}});
  assert.equal(route.status,'ok',JSON.stringify({id:s.id,route}));assert.deepEqual(route.points[0],start);assert.deepEqual(route.goal,{x:s.x,z:s.z});assert.equal(route.destination,s.id);
  for(let i=1;i<route.points.length;i++)assert(r.cityRouteSegmentClear(route.points[i-1],route.points[i],'walk'),s.id);
  assert.equal(r.routeProgress(route,route.goal).fraction,1);console.log('Scenic walk',s.id,Math.round(route.distance),'m');
 }
 const park=require(path.join(dir,"cityServicesWorkshopData.js")).servicesWorkshopParking;
 const driveStart={x:park.x,z:park.z};
 assert(!c.collides(driveStart.x,driveStart.z,1.02));
 const drive=await r.planCityRoute({start:driveStart,target:'commons',mode:'drive',yieldTask:async()=>{}});
 assert.equal(drive.status,'ok',JSON.stringify(drive));assert(drive.parking);assert(drive.destination==='commons');
 const goal=c.cityNavDestination('commons');assert(Math.hypot(drive.goal.x-goal.x,drive.goal.z-goal.z)>2);
 assert(r.cityRouteSegmentClear(drive.goal,goal,'walk'));
 const walk=await r.planCityRoute({start:drive.goal,target:'commons',mode:'walk',yieldTask:async()=>{}});
 assert.equal(walk.status,'ok');assert.deepEqual(walk.goal,{x:goal.x,z:goal.z});
 assert.equal(c.cityNavDestination('invalid'),null);assert.equal((await r.planCityRoute({start,target:'invalid',mode:'walk'})).status,'invalid-goal');
 console.log('Scenic all walk routes, nearby safe parking then pedestrian route, no invalid target accepted.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exit(1)});
