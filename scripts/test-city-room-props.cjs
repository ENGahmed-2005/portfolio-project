const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-room-props-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityRoomProps.ts','--rootDir','src','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {roomPropPlan}=require(path.join(dir,'lib/cityRoomProps.js')), {interiorObstacles}=require(path.join(dir,'lib/cityInterior.js'));
 for(const [layout,theme,items,chairs] of [['library','bookcase',96,0],['school','learning',12,4],['workshop','workbench',8,4],['studio','workbench',8,4]]){
  const p=roomPropPlan(layout);assert.deepEqual(p,roomPropPlan(layout));assert.equal(p.theme,theme);assert.equal(p.items,items);assert.equal(p.chairs,chairs);assert.equal(p.faces.length,items);
  for(const b of p.boxes){const o=interiorObstacles[b.obstacle];assert(b.obstacle>0);assert([b.x,b.y,b.z,b.w,b.h,b.d].every(Number.isFinite));assert(b.w>0&&b.h>0&&b.d>0);assert(b.y-b.h/2>=-1e-5);assert(Math.abs(b.x-o.x)+b.w/2<=o.w/2+1e-5&&Math.abs(b.z-o.z)+b.d/2<=o.d/2+1e-5,b)}
  for(const f of p.faces){const o=interiorObstacles[f.obstacle];assert(f.tile>=0&&f.tile<p.tiles.length);assert(Math.abs(f.x-o.x)<=o.w/2&&Math.abs(f.z-o.z)+f.width/2<=o.d/2+1e-5);assert(f.y-f.height/2>0);assert(f.side===(o.x>0?1:-1))}
  assert(new Set(p.boxes.map(x=>x.color)).size<=12);console.log(layout,p.boxes.length,'boxes,',p.faces.length,'atlas faces, inside original footprint');
 }
 for(const layout of ['home','shop','cafe','gallery','contact'])assert.equal(roomPropPlan(layout),null);
 console.log('PASS all original room prop geometry bounded in unchanged furniture footprints');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
