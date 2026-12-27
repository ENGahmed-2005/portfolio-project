const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-olive-canopy-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityOliveCanopy.ts','src/lib/cityOliveGardenData.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 const {makeOliveCanopy,oliveLeafColors}=require(path.join(dir,'cityOliveCanopy.js'));
 const {olivePositions}=require(path.join(dir,'cityOliveGardenData.js'));
 let light=0,full=0,twigs=0;
 for(const tree of olivePositions){
  const seed=Math.round(tree.x*193+tree.z*371),lo=makeOliveCanopy(seed,false),hi=makeOliveCanopy(seed,true);
  assert.deepEqual(lo,makeOliveCanopy(seed,false));
  assert.deepEqual(hi,makeOliveCanopy(seed,true));
  assert.equal(hi.limbs.length,5);
  for(let i=0;i<5;i++){
   const a=lo.limbs[i],b=hi.limbs[i];
   assert.deepEqual(a.to,b.to);assert.deepEqual(a.from,b.from);
   assert.equal(b.twigs.length,3);
   for(let j=0;j<3;j++){
    const p=a.twigs[j],q=b.twigs[j];twigs++;
    assert.deepEqual(p.to,q.to);assert.deepEqual(p.from,q.from);
    assert.equal(p.leaves.length,8);assert.equal(q.leaves.length,14);
    assert(p.leaves.every(v=>q.leaves.some(x=>JSON.stringify(v)===JSON.stringify(x))));
    light+=p.leaves.length;full+=q.leaves.length;
    for(const l of q.leaves){
     assert(Number.isFinite(l.azimuth)&&Number.isFinite(l.tilt));
     assert(l.width>=.065&&l.width<=.1&&l.length>=.18&&l.length<=.26);
     assert(l.tone>=0&&l.tone<oliveLeafColors.length);
     // Include folded-leaf radius; preserve the existing vegetation camera envelope.
     assert(Math.hypot(l.center.x,l.center.z)+Math.max(l.width,l.length)/2<1.3);
     assert(l.center.y-l.length/2>1.25&&l.center.y+l.length/2<2.8);
    }
   }
  }
 }
 assert.equal(twigs,135);assert.equal(light,1080);assert.equal(full,1890);
 console.log('Nine deterministic olive trees:',twigs,'terminal twigs;',light,'Lite leaves;',full,'detailed leaves, geometry bounds preserved.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
