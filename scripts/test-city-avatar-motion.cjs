const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-motion-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityAvatarMotion.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {avatarCadence,airbornePose}=require(path.join(dir,'cityAvatarMotion.js'));
 assert(avatarCadence('Walk',1)<avatarCadence('Walk',3.3));assert(avatarCadence('Run',5)<avatarCadence('Run',6.8));assert.equal(avatarCadence('Idle',99),1);assert.equal(avatarCadence('Jump',3),1);
 assert.deepEqual(airbornePose(0,0),{leg:0,arm:0,knee:0});assert(airbornePose(.5,2).leg>airbornePose(.03,4).leg);assert(airbornePose(.5,2).knee>airbornePose(.5,-2).knee);
 console.log('Actual-speed gait rate and airborne tuck/landing pose passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
