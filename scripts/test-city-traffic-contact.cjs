const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-traffic-contact-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityGroundContact.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {trafficContactPose:p,cityContactGround:g}=require(path.join(dir,'cityGroundContact.js'));
 for(const kind of ['sedan','taxi','van']){
  const near=p(kind,0,true,false),mid=p(kind,32,true,false),far=p(kind,42,true,false);
  assert(near.width>1.86 && near.depth>(kind==='van'?4.5:3.75));
  assert(near.opacity>mid.opacity && mid.opacity>far.opacity && far.opacity===0);
  assert(p(kind,0,false,false).opacity>0 && p(kind,0,true,true).opacity<near.opacity);
  assert.equal(p(kind,NaN,true,false).opacity,0);
  for(let x=0;x<42;x+=.25)assert(p(kind,x,true,false).opacity>=p(kind,x+.25,true,false).opacity);
 }
 assert(p('van',0,true,false).depth>p('taxi',0,true,false).depth);
 assert.equal(g(2.8,5).y,.169);
 console.log('Bounded vehicle contact fade, dimensions, quality/day/night and authored road height PASS');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
