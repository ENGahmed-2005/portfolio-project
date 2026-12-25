const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-hill-landscape-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityHillLandscape.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),l=require(path.join(dir,'cityHillLandscape.js'));
 let trees=0,shrubs=0;
 for(const hill of c.hills){
  const a=l.hillPlants(hill),b=l.hillPlants(hill);assert.deepEqual(a,b);
  for(const t of a.trees){assert(l.hillPlantClear(t.x,t.z,1.6*t.scale));assert.equal(t.y,c.heightAt(t.x,t.z));trees++}
  for(const t of a.shrubs){assert(l.hillPlantClear(t.x,t.z,t.scale+.12));assert.equal(t.y,c.heightAt(t.x,t.z));shrubs++}
  for(let i=0;i<72;i++){const r=l.hillLandscapeEdge(hill,i*Math.PI/36);assert(r>.95&&r<1.05)}
 }
 assert(trees>15&&trees<50);assert(shrubs>70&&shrubs<400);assert(l.hillSurfaceOffset(1)<.04&&l.hillSurfaceOffset(0)>.05);
 assert(!l.hillPlantClear(67,-105));assert(!l.hillPlantClear(82,-106));assert(!l.hillPlantClear(c.coastalAvenueX(156),156));
 console.log('Organic hills:',trees,'trees,',shrubs,'shrubs; deterministic placement, road/water/building/objective clearance; feathered edge below pavement.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
