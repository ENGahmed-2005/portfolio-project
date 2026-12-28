const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const T=require('three'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-traffic-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityTraffic.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2020','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {createTrafficVisual,trafficBodySections,TRAFFIC_WHEEL_RADIUS,TRAFFIC_WHEEL_Y,TRAFFIC_WHEEL_Z}=require(path.join(dir,'components','cityTrafficVisual.js'));
 const {createCityTraffic}=require(path.join(dir,'components','cityTraffic.js'));
 const {trafficLighting,createTrafficBeamTexture}=require(path.join(dir,'components','cityTrafficLights.js'));
 assert(trafficLighting('night',false,true).front>trafficLighting('morning',false,true).front);
 assert(trafficLighting('night',true,true).rear>trafficLighting('night',false,true).rear);
 assert.equal(trafficLighting('night',true,false).beam,0);assert.equal(trafficLighting('morning',false,true).beam,0);
 const tex=createTrafficBeamTexture(),pixels=tex.image.data;assert.equal(pixels.length,64*128*4);assert(pixels.every(Number.isFinite));
 for(let i=0;i<128;i++){assert.equal(pixels[(i*64)*4+3],0);assert.equal(pixels[(i*64+63)*4+3],0)}
 assert(pixels[(64*64+32)*4+3]>100);tex.dispose();
 const stats={};
 for(const kind of ['sedan','taxi','van']){
  const profile=trafficBodySections(kind);assert(profile.length>=20&&profile.every((r,i)=>Object.values(r).every(Number.isFinite)&&r.inner<.62&&r.lip>r.low&&r.lip<r.high-.12&&(!i||r.z>profile[i-1].z)),profile);
  // Interpolated side openings must clear the entire actual turning tire,
  // not merely look dark around an intersecting solid lower side.
  let minimum=Infinity;
  for(const center of TRAFFIC_WHEEL_Z)for(let j=-34;j<=34;j++){
   const offset=j/100,z=center+offset,k=profile.findIndex(r=>r.z>=z),a=profile[k-1],b=profile[k],t=(z-a.z)/(b.z-a.z),lip=a.lip+(b.lip-a.lip)*t;
   const y=TRAFFIC_WHEEL_Y+Math.sqrt(Math.max(0,TRAFFIC_WHEEL_RADIUS**2-offset**2));minimum=Math.min(minimum,lip-y);
  }
  assert(minimum>.014,{kind,minimum});const {group,wheels}=createTrafficVisual(kind);const bounds=new T.Box3().setFromObject(group);
  let triangles=0,meshes=0;
  group.traverse(o=>{if(o.isMesh){meshes++;const g=o.geometry,p=g.attributes.position;triangles+=(g.index?g.index.count:p.count)/3;for(let i=0;i<p.count;i++)assert([p.getX(i),p.getY(i),p.getZ(i),g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i)].every(Number.isFinite))}});
  assert(bounds.min.x>=-.96&&bounds.max.x<=.96&&bounds.min.z>=-1.81&&bounds.max.z<=1.81&&bounds.min.y>=0&&bounds.max.y<=1.84,bounds);
  assert.equal(wheels.length,4);assert(triangles<2000&&meshes<28,{triangles,meshes});
  stats[kind]={min:bounds.min.toArray(),max:bounds.max.toArray(),triangles,meshes,minimumWheelClearance:minimum};
 }
 const scene=new T.Scene(),traffic=createCityTraffic(scene,()=>{}),initial=traffic.visuals(),taxi=()=>traffic.visuals()[1];
 assert.deepEqual(traffic.loadState(),Object.fromEntries(['sedan','taxi','van'].map(k=>[k,{phase:'idle',attempts:0}])));assert.equal(traffic.allowRecovery(false),false);
 assert.deepEqual(traffic.positions().map(p=>[p.x.toFixed(1),p.z.toFixed(1)]),[['-2.8','61.4'],['2.8','5.0'],['79.5','65.4']]);
 // A pedestrian directly ahead keeps taxi stationary; then clear road permits normal speed.
 for(let i=0;i<120;i++)traffic.step(1/60,{x:2.8,z:8},null,false,false);
 assert.equal(taxi().z,5);assert.equal(taxi().speed,0);assert.equal(taxi().phase,0);assert(traffic.blocked(2.8,5,.36));
 assert(taxi().yielding);assert.equal(taxi().lights.rear,1.55);traffic.setLighting('night');assert.equal(taxi().lights.rear,2.4);assert.equal(taxi().lights.front,2.4);assert.equal(taxi().beamVisible,false);
 for(let i=0;i<120;i++)traffic.step(1/60,{x:8,z:5},null,false,false);
 const drive=taxi();assert(!drive.yielding);assert.equal(drive.lights.rear,.65);assert(drive.z>9&&drive.speed===4.4);assert(Math.abs(drive.phase-((drive.z-5)/.34)%(2*Math.PI))<.006);
 const root=scene.children[1],wheel=root.children[0].children.filter(c=>c.isGroup);
 assert.equal(wheel.length,4);assert(wheel.every(w=>Math.abs(w.rotation.x-drive.phase)<.001));
 const p={x:2.8,z:drive.z+5.75};for(let i=0;i<120;i++)traffic.step(1/60,{x:8,z:drive.z},p,false,false);
 assert.equal(taxi().speed,0);assert(taxi().z< p.z);assert.equal(taxi().local,true);
 assert(taxi().yielding);assert.equal(taxi().lights.rear,2.4);assert(!taxi().beamVisible);
 const stopped=taxi();for(let i=0;i<120;i++)traffic.step(0,{x:8,z:0},null,false,false);assert.equal(taxi().phase,stopped.phase);
 assert(Object.values(traffic.loadState()).every(e=>e.phase==='idle'&&e.attempts===0));
 traffic.close();console.log({stats,initial,drive,stopped},'PASS authored mesh bounds, routes, achieved wheel phase, pedestrian and parked vehicle yield, frozen state');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
