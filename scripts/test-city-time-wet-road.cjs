const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-time-wet-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityTimeCycle.ts','src/lib/cityWetRoadData.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const t=require(path.join(dir,'cityTimeCycle.js')),w=require(path.join(dir,'cityWetRoadData.js')),c=require(path.join(dir,'city.js'));
 assert.equal(t.CITY_TIME_PHASE_MS,75000);
 let state={mode:'morning',elapsed:0};for(let i=0;i<74;i++)state=t.advanceCityTime(state.mode,state.elapsed,1000);
 assert.equal(state.mode,'morning');state=t.advanceCityTime(state.mode,state.elapsed,1000);assert.deepEqual(state,{mode:'sunset',elapsed:0});
 assert.deepEqual(t.advanceCityTime('night',74000,9999999),{mode:'morning',elapsed:500});assert.equal(t.advanceCityTime('morning',0,-500).elapsed,0);
 const patches=w.wetRoadPatches;assert(patches.length>=20&&patches.length<200);
 for(const p of patches){assert(Object.values(p).every(Number.isFinite));assert(p.w>0&&p.d>0);assert(!c.canals.some(v=>Math.abs(p.z-v.z)<v.width/2+4));assert(!c.crossStreets.some(v=>Math.abs(p.z-v)<4));assert(p.y>=.12&&p.y<1);}
 console.log('Clock advancement/paused delta bounds, '+patches.length+' deterministic visual wet patches outside canal/intersection buffers.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
