const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-boat-'));
try{execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityBoating.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
const b=require(path.join(dir,'cityBoating.js'));assert(b.boatCanBoard(-132,44,true));assert(!b.boatCanBoard(-132,44,false));assert(!b.boatCanBoard(-120,44,true));let p={...b.boatSpawn};assert(b.boatOnWater(p.x,p.z));assert(b.boatCanDock(p));for(const anchored of require(path.join(dir,"cityHarborBoatsData.js")).harborBoats)assert(!b.boatOnWater(anchored.x,anchored.z));
for(let i=0;i<240&&p.z<73;i++){p=b.boatStep(p,1,0,.1);assert(b.boatOnWater(p.x,p.z));assert(Math.abs(p.speed)<=10.5)}
assert(p.z>71,p);const initial=p.yaw;for(let i=0;i<30&&p.yaw>Math.PI/2;i++){p=b.boatStep(p,1,1,.1);assert(b.boatOnWater(p.x,p.z))}assert(p.yaw!==initial);assert(p.x<-147,p);
for(const dock of b.boatPierObstacles)assert(!b.boatOnWater(dock.x,dock.z));
let barrier={x:-154.4,z:43.4,yaw:Math.PI/2,speed:6};assert(b.boatOnWater(barrier.x,barrier.z));for(let i=0;i<40;i++){barrier=b.boatStep(barrier,1,0,.12);assert(b.boatOnWater(barrier.x,barrier.z));}assert(barrier.x>-155.85,barrier);
let q={x:-170,z:91,yaw:-Math.PI/2,speed:8};for(let i=0;i<80;i++){q=b.boatStep(q,1,0,.15);assert(b.boatOnWater(q.x,q.z))}assert(q.x<require(path.join(dir,"city.js")).coastalShoreX(q.z)-3.8);assert.deepEqual(b.boatBob(0,0,3,true),{y:0,pitch:0,roll:0});assert(Math.abs(b.boatBob(-150,44,3).y)<.13);console.log('boat boarding, bounded acceleration, steering, coastline and reduced-motion waves passed');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
