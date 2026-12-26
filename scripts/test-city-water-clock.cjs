const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-water-clock-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityWaterClock.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {initialWaterClock,advanceWaterClock}=require(path.join(dir,'cityWaterClock.js'));let c=advanceWaterClock(initialWaterClock,1000,true);assert.equal(c.seconds,0);
 c=advanceWaterClock(c,1200,true);assert.equal(c.seconds,.2);c=advanceWaterClock(c,5600,false);assert.equal(c.seconds,.2);
 c=advanceWaterClock(c,5800,true);assert.equal(c.seconds,.4);c=advanceWaterClock(c,90000,true);assert.equal(c.seconds,.7);
 assert.equal(advanceWaterClock(c,1,true).seconds,.7);assert.equal(advanceWaterClock(c,NaN,true),c);console.log('Water clock freezes, resumes without catch-up and clamps elapsed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
