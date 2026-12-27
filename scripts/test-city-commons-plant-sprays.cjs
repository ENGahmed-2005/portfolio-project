const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-commons-plant-sprays-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityCommonsPlantSprays.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {commonsPlantSprays}=require(path.join(dir,'cityCommonsPlantSprays.js')),{commonsPlanters,commonsCameraObstacles}=require(path.join(dir,'cityCommonsData.js'));
 const cards=commonsPlantSprays();assert.deepEqual(cards,commonsPlantSprays());assert(cards.length===400);
 for(const c of cards){
  const r=commonsPlanters[c.bed],edge=Math.hypot(c.w,c.h)/2,cam=commonsCameraObstacles[c.bed];
  assert(Object.values(c).every(Number.isFinite));assert(c.tile===0||c.tile===1);
  assert(Math.abs(c.x-r.x)+edge<=r.w/2&&Math.abs(c.z-r.z)+edge<=r.d/2&&c.y+edge<=cam.bottom+cam.h);
  assert(c.y-edge>.70&&c.tint>=.89&&c.tint<1.05);
 }
 for(let bed=0;bed<2;bed++)for(let plant=0;plant<4;plant++)assert(cards.filter(c=>c.bed===bed&&c.plant===plant).length>=47);
 console.log('PASS',cards.length,'original foliage cards stay inside original planter/camera envelopes');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
