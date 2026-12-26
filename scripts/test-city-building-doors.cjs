const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-doors-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityBuildingDoors.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const m=require(path.join(dir,'cityBuildingDoors.js')),world=require(path.join(dir,'city.js'));
 assert(m.buildingDoors.length>0);assert.equal(new Set(m.buildingDoors.map(d=>d.id)).size,m.buildingDoors.length);
 for(const d of m.buildingDoors){assert(!d.building.damaged);assert(!world.collides(d.x,d.z,.42));assert.equal(m.buildingDoor(d.id),d);assert.equal(m.nearestBuildingDoor(d.x,d.z)?.id,d.id);assert(Math.hypot(d.x-d.doorX,d.z-d.doorZ)>1.4)}
 console.log(m.buildingDoors.length,'safe entrances out of',world.secondaryBuildings.length,'secondary buildings,',world.secondaryBuildings.filter(b=>!b.damaged).length,'intact');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
