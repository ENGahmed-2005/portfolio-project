const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-harbor-motion-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityHarborMotion.ts','src/lib/cityHarborBoatsData.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {harborBoats}=require(path.join(dir,'cityHarborBoatsData.js')),m=require(path.join(dir,'cityHarborMotion.js'));
 assert(m.harborMotionNear(harborBoats,-122,42));assert(!m.harborMotionNear(harborBoats,0,89));
 assert.equal(m.harborMotionPhase(4,40,true),4.28);assert.equal(m.harborMotionPhase(4,40,false),4);assert.equal(m.harborMotionPhase(4,-2,true),4);
 for(const b of harborBoats)for(let p=0;p<30;p+=.1){const v=m.harborPose(b,p);assert(Math.abs(v.height)<=.103&&Math.abs(v.pitch)<=.024&&Math.abs(v.roll)<=.048);}
 assert.notDeepEqual(m.harborPose(harborBoats[0],0),m.harborPose(harborBoats[1],0));assert.notDeepEqual(m.harborPose(harborBoats[0],1),m.harborPose(harborBoats[0],0));
 console.log('18 independent bounded heave/pitch/roll poses, range gating, resumed elapsed clamp and disabled clock passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
