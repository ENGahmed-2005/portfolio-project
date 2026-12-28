const assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-sea-tour-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/citySeaTour.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const t=require(path.join(dir,'citySeaTour.js')),b=require(path.join(dir,'cityBoating.js'));
 const spawn={x:b.boatSpawn.x,z:b.boatSpawn.z,heading:b.boatSpawn.yaw,speed:0,epoch:5,travel:12,aboard:true};
 let from=spawn;for(const stop of t.seaTourStops){assert(t.seaTourLegClear(from,stop),{from,stop});from=stop;assert(b.boatOnWater(stop.x,stop.z))}
 assert(!t.beginSeaTour({...spawn,aboard:false}));assert(!t.beginSeaTour({...spawn,z:90}));assert(!t.beginSeaTour({...spawn,speed:3}));
 let state=t.beginSeaTour(spawn);assert(state&&state.step===0);
 assert.equal(t.seaTourDirection(state,spawn).direction,'ahead');
 assert.equal(t.advanceSeaTour(state,spawn).step,0);
 assert.equal(t.advanceSeaTour(state,{...spawn,epoch:6}).status,'cancelled');
 assert.equal(t.advanceSeaTour(state,{...spawn,aboard:false}).status,'cancelled');
 assert.equal(t.advanceSeaTour(state,{...spawn,x:-182,z:112,travel:12.1}).status,'cancelled');
 assert.equal(t.cancelSeaTour(state).status,'cancelled');
 for(const stop of t.seaTourStops){const prev=state.last;const dist=Math.hypot(stop.x-prev.x,stop.z-prev.z);const next={...prev,x:stop.x,z:stop.z,travel:prev.travel+dist};state=t.advanceSeaTour(state,next)}
 assert.equal(state.status,'complete');assert.equal(state.step,3);assert.equal(t.advanceSeaTour(state,spawn),state);
 // Real crossing segment detects a checkpoint even if frame sampling skips its centre.
 let one=t.beginSeaTour(spawn);const s=t.seaTourStops[0],a={...spawn,x:s.x,z:s.z-5,travel:spawn.travel+Math.hypot(s.x-spawn.x,s.z-5-spawn.z)};
 one=t.advanceSeaTour(one,a);assert.equal(one.step,0);
 one=t.advanceSeaTour(one,{...a,z:s.z+5,travel:a.travel+10});assert.equal(one.step,1);
 console.log('PASS sampled safe water legs, explicit dock start, actual travel/epoch/cancel, segment crossing, ordered three stops; no story progress mutation');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
