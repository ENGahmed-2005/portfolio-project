const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-contact-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityGroundContact.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'cityGroundContact.js'));
 for(const [x,z,y] of [[0,89,.169],[-8,-33,.205],[0,18,.238],[-132,44,.239],[-84.23,38.85,.170],[-123,44,.224],[134,155,3.374]])assert(Math.abs(c.cityContactGround(x,z).y-y)<.001,[x,z,c.cityContactGround(x,z).y,y]);
 const slope=c.cityContactGround(138,155);assert(slope.y>2&&Math.abs(slope.slopeX)>.05);
 assert(Number.isFinite(c.cityContactGround(NaN,0).y));
 const ground=c.contactPose('person',0,false,false),jump=c.contactPose('person',1,false,false);
 assert(jump.width>ground.width&&jump.opacity<ground.opacity);
 assert(c.contactPose('person',0,true,false).opacity<ground.opacity);
 assert(c.contactPose('car',0,false,true).opacity<c.contactPose('car',0,false,false).opacity);
 assert(c.contactPose('car',0,false,false).depth>4.25);
 assert(c.contactPose('resident',0,true,false).width>1);
 console.log('Contact shading surface elevations (road, pad, canal bridge, pier, coast, slope), bounded jump/quality/night behavior PASS.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
