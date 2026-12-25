const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-city-route-'));
(async()=>{
 try {
  execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityRoute.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
  const {spawn,places,collides}=require(path.join(dir,'city.js'));
  const {planCityRoute,routeProgress,routeGuidancePoint,cityRouteSegmentClear,routeRadius}=require(path.join(dir,'cityRoute.js'));
  const initial={x:spawn.x,z:spawn.z};
  function check(route,start,mode,destination,requireParking=false){
   assert.equal(route.status,'ok',JSON.stringify(route));
   assert.deepEqual(route.points[0],start);
   assert.ok(route.points.length>=1);
   const target=places.find(p=>p.id===destination);
   if(mode==='walk')assert.deepEqual(route.goal,{x:target.bay[0],z:target.bay[1]});
   else assert.ok(Math.hypot(route.goal.x-target.bay[0],route.goal.z-target.bay[1])<6.01);
   if(requireParking)assert(route.parking);
   let length=0;
   for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i],d=Math.hypot(a.x-b.x,a.z-b.z);
    assert(cityRouteSegmentClear(a,b,mode));
    const steps=Math.max(1,Math.ceil(d/.25));
    for(let j=0;j<=steps;j++)assert(!collides(a.x+(b.x-a.x)*j/steps,a.z+(b.z-a.z)*j/steps,routeRadius(mode)),[mode,destination,a,b,j]);
    length+=d;
   }
   assert(Math.abs(route.distance-length)<1e-7);
   const origin=routeProgress(route,start),end=routeProgress(route,route.goal);
   assert(Math.abs(origin.remaining-route.distance)<1e-7);
   assert(end.remaining<1e-6);assert.equal(end.fraction,1);
   assert.equal(end.distanceToRoute,0);assert(end.nextPoint);
  }

  let yields=0;
  for(const p of places){
   const route=await planCityRoute({start:initial,target:p.id,mode:'walk',onYield:()=>yields++});
   check(route,initial,'walk',p.id);
   console.log('Walk',p.id,Math.round(route.distance),'m',route.points.length,'points');
  }
  assert(yields>=places.length);
  console.log('PASS all nine walking stations');
  // Real V16 browser run exposed the reduced-motion stationary sedan at
  // (-2.8,61.4) on the first route. Snapshot-aware planner avoids it.
  const traffic=[{x:-2.8,z:61.4},{x:2.8,z:5},{x:79.5,z:65.4}];
  const avoided=await planCityRoute({start:initial,target:'experience',mode:'walk',avoid:traffic});
  check(avoided,initial,'walk','experience');
  for(let i=1;i<avoided.points.length;i++){
   const a=avoided.points[i-1],b=avoided.points[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.15);
   for(let j=0;j<=steps;j++){const t=j/Math.max(steps,1);assert(traffic.every(v=>Math.hypot(a.x+(b.x-a.x)*t-v.x,a.z+(b.z-a.z)*t-v.z)>1.4+.36-1e-6),'traffic route collision');}
  }
  console.log('PASS previously blocked ambient traffic is avoided in actual route');
  for(const dest of ['experience','khotwa','menupilot','rukza','process','contact','archive','skills','services']){
   const route=await planCityRoute({start:initial,target:dest,mode:'drive',onYield:()=>yields++});
   if(route.status==='ok'){check(route,initial,'drive',dest);console.log('Drive',dest,Math.round(route.distance),'m',route.points.length,'points',route.parking?'parking':'bay')}
   else {assert.equal(route.status,'no-route');console.log('No driving route',dest,route.reason)}
   if(['experience','menupilot','archive'].includes(dest))assert.equal(route.status,'ok');
  }
  // The story is played in sequence from the current station, not just spawn.
  const order=['experience','khotwa','menupilot','rukza','process','contact','archive','skills','services'];
  for(let i=1;i<order.length;i++){
   const from=places.find(p=>p.id===order[i-1]),start={x:from.bay[0],z:from.bay[1]};
   const route=await planCityRoute({start,target:order[i],mode:'walk',onYield:()=>yields++});check(route,start,'walk',order[i]);
  }
  let driveFrom=initial;
  for(const id of order){const route=await planCityRoute({start:driveFrom,target:id,mode:'drive',onYield:()=>yields++});check(route,driveFrom,'drive',id);driveFrom=route.goal}
  console.log('PASS sequential walking from station bays and driving from parking to every story destination');
  // Actual V23 browser trace at the eastern rail: nearest geometric point
  // through the rail is blocked; guide back onto a clear bridge approach.
  const bridgeRoute=await planCityRoute({start:{x:7,z:29},target:'menupilot',mode:'walk'});
  assert.equal(bridgeRoute.status,'ok');
  const off={x:5.88,z:21.4};
  const guide=routeGuidancePoint(bridgeRoute,off);
  assert.notDeepEqual(guide,routeProgress(bridgeRoute,off).nextPoint);
  for(let i=0;i<=30;i++)assert(!collides(off.x+(guide.x-off.x)*i/30,off.z+(guide.z-off.z)*i/30,routeRadius('walk')));
  const south={x:5.2,z:14.72};
  assert.deepEqual(routeGuidancePoint(bridgeRoute,south),routeProgress(bridgeRoute,south).nextPoint);
  console.log('PASS bridge rail rejoin and south-bank continuation at real recorded positions');

  const invalidStart=await planCityRoute({start:{x:places[1].x,z:places[1].z},target:'experience',mode:'walk'});
  assert.equal(invalidStart.status,'invalid-start');
  assert.equal((await planCityRoute({start:initial,target:{x:999,z:0},mode:'walk'})).status,'invalid-goal');
  assert.equal((await planCityRoute({start:initial,target:{x:134.2,z:155.3},mode:'drive'})).status,'invalid-goal');
  const beforeCancel=new AbortController();beforeCancel.abort();
  assert.equal((await planCityRoute({start:initial,target:'services',mode:'walk',signal:beforeCancel.signal})).status,'cancelled');
  const inProgress=new AbortController();let cancelledYields=0;
  const cancelled=await planCityRoute({start:initial,target:'archive',mode:'drive',signal:inProgress.signal,onYield(){if(++cancelledYields===2)inProgress.abort()}});
  assert.equal(cancelled.status,'cancelled');assert.equal(cancelledYields,2);
  console.log('PASS invalid start/goal, abort-before and mid-search, total cooperative yields:',yields);
 } finally {fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
