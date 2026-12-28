const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-pedestrian-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityPedestrian.ts','src/lib/cityResidentPersonas.ts','src/lib/cityFloatingLabels.ts','src/lib/city.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),p=require(path.join(dir,'cityPedestrian.js')),l=require(path.join(dir,'cityFloatingLabels.js'));
 for(const route of p.pedestrianPaths)for(let z=route.minZ;z<=route.maxZ;z+=.15)assert(!c.collides(route.x,z,.42),[route.id,z]);
 const hosts=require(path.join(dir,'cityHosts.js')),personas=require(path.join(dir,'cityResidentPersonas.js'));assert.equal(p.pedestrianPaths.length,10);for(const route of p.pedestrianPaths)assert(personas.residentConversation(route.id),route.id);assert.equal(personas.residentConversation('workshop-east').station,'services');assert.equal(personas.residentConversation('academy-east').station,'skills');assert.equal(personas.residentConversation('archive-east').station,'archive');assert.equal(personas.residentConversation('library-west').station,'rukza');assert.equal(personas.residentConversation('studio-west').station,'process');assert.equal(personas.residentConversation('unknown'),undefined);
 for(const [x,z,id] of [[49,67,'academy-east'],[50,-68,'workshop-east'],[-51,-71,'archive-east'],[-8,-5,'library-west'],[-8,-33,'studio-west']])assert(p.selectPedestrianPaths({x,z},true).some(v=>v.id===id),id);
 const at={x:-84.23,z:38.85};
 assert.deepEqual(p.selectPedestrianPaths(at,true).map(x=>x.id),['market-west','market-east']);
 assert.equal(p.selectPedestrianPaths(at,false).length,0);
 assert.equal(p.selectPedestrianPaths({x:NaN,z:0},true).length,0);
 assert.equal(p.selectPedestrianPaths(at,true,99,1000).length,2);
 assert.deepEqual(p.selectPedestrianPaths({x:-122,z:44},true).map(x=>x.id),['harbour']);
 const m=p.pedestrianPaths.find(x=>x.id==='market-west');let st=p.startPedestrian(m);
 for(let i=0;i<500;i++)st=p.stepPedestrian(m,st,.016,at);
 assert(st.yielding&&st.speed===0&&st.z<38.1);
 const stopped=st.z;
 for(let i=0;i<60;i++)st=p.stepPedestrian(m,st,.016,{x:-85.15,z:38.85});
 assert(st.speed>.3&&Math.abs(st.z-stopped)>.3&&!st.yielding);
 assert.deepEqual(p.stepPedestrian(m,st,.016,at,undefined,true),st);
 // Long run bounces at the safe route ends; no position can leave the path.
 for(let i=0;i<3000;i++){st=p.stepPedestrian(m,st,.05,{x:100,z:0});assert(st.z>=m.minZ&&st.z<=m.maxZ)}
 const before=st;assert.deepEqual(p.stepPedestrian(m,st,NaN,at),before);
 // Revisited Rukza: the original car bay is now occupied by the current
 // resident position; the opposite legal bay must remain an option.
 const resident={x:-8.9,z:-.36},oldBay={x:-8,z:-.2,yaw:0},alternate={x:-8,z:-9.8,yaw:0};
 assert.equal(p.residentParkingGap(oldBay,resident),0);assert(!p.parkingClearOfResidents(oldBay,[resident]));assert(p.parkingClearOfResidents(alternate,[resident]));
 const docent=hosts.hosts.find(h=>h.id==='midad'),roadBay={x:-4.2,z:-5,yaw:0};
 assert(p.residentParkingGap(alternate,docent)<.90);assert(p.parkingClearOfResidents(roadBay,[resident])&&p.residentParkingGap(roadBay,docent)>=.90);
 for(let dx=-1.10;dx<=1.1001;dx+=.22)for(let dz=-2.25;dz<=2.2501;dz+=.225)assert(!c.collides(roadBay.x+dx,roadBay.z+dz,.08));
 assert(!p.parkingClearOfResidents({x:NaN,z:0},[resident]));
 // A parked perpendicular roadster projects its length across the lane.
 // The NPC must stop *before* the real transverse car edge, not walk into it.
 const lane={id:'transverse',x:1.8,minZ:-8,maxZ:8,startZ:5,direction:-1,shirt:'#aaa'};
 const car={x:0,z:0,yaw:Math.PI/2},zone=p.parkedLaneInterval(lane,car);
 assert(Math.abs(zone[0]+1.52)<1e-6&&Math.abs(zone[1]-1.52)<1e-6);
 let walker=p.startPedestrian(lane);
 for(let i=0;i<300;i++){walker=p.stepPedestrian(lane,walker,.05,{x:100,z:0},car);assert(p.residentParkingGap(car,{x:lane.x,z:walker.z})>=.42-.00001)}
 assert(walker.yielding&&walker.speed===0&&walker.z>zone[1]&&walker.z<zone[1]+.60,walker);
 const held=walker.z;for(let i=0;i<50;i++)walker=p.stepPedestrian(lane,walker,.05,{x:100,z:0});
 assert(walker.z<held-.5&&!walker.yielding&&walker.speed>.3);

 const facing={...p.startPedestrian(m),direction:1};const side={x:m.x+1,z:facing.z};assert.equal(p.pedestrianFacingYaw(m,facing,side,true),-Math.PI/2);assert.equal(p.pedestrianFacingYaw(m,facing,side,false),Math.PI);assert.equal(p.pedestrianFacingYaw(m,facing,{x:m.x+10,z:facing.z},true),Math.PI);assert.equal(p.pedestrianFacingYaw(m,facing,{x:NaN,z:0},true),Math.PI);assert.equal(facing.z,m.startZ);
 const cam={x:4.18,z:92.9},player={x:4.18,z:83.74},cache={x:3.8,z:87};
 assert.equal(l.cityFloatingLabel(cam,player,cache,2.5,.7),'subject-occluded');
 assert.equal(l.cityFloatingLabel({x:0,z:98.2},{x:0,z:89},cache,2.5,.7),'show');
 assert.equal(l.cityFloatingLabel(cam,player,{x:9,z:87},2.5,.7),'show');
 assert.equal(l.cityFloatingLabel(cam,player,{x:4.2,z:91.5},2.5,.7),'camera-near');
 assert.equal(l.cityFloatingLabel(cam,player,cache,2.5,.7,true),'show');
 assert.equal(l.cityFloatingLabel(cam,player,cache,2.5,.7,true,true),'photo');
 assert.equal(l.cityFloatingLabel(cam,player,{x:NaN,z:0},2.5,.7),'camera-near');
 console.log('Ten collision-sampled pedestrian routes, max two local identities, yield/resume, bounded bounce, reduced motion and label occlusion cases pass.');
} finally{fs.rmSync(dir,{recursive:true,force:true})}
