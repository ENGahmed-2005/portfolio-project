const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-traffic-audio-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/citySpatialAudio.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {cityTrafficAudioField:f,neutralTrafficAudio:n}=require(path.join(dir,'citySpatialAudio.js'));
 const car={x:6,z:0,speed:4.4,visible:true};
 const right=f(0,0,0,[car],true),left=f(0,0,Math.PI,[car],true);
 assert(right.level>.9 && right.pan>.8 && left.pan<-.8 && right.pace===1 && right.level===left.level);
 assert.deepEqual(f(0,0,0,[car,{...car,x:-6}],true),{level:right.level,pan:0,pace:1});
 assert(f(0,0,0,[{...car,x:18}],true).level<right.level);
 assert(f(0,0,0,[{...car,speed:1}],true).level<right.level);
 for(const v of [{...car,x:26},{...car,speed:0},{...car,visible:false},{...car,speed:NaN}])assert.deepEqual(f(0,0,0,[v],true),n);
 assert.deepEqual(f(NaN,0,0,[car],true),n);assert.deepEqual(f(0,0,0,[car],false),n);
 assert(f(0,0,0,[car,car,car],true).level<=1);
 console.log('Actual-speed bounded traffic falloff, stereo orientation, overlap, off/idle/far suppression PASS');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
