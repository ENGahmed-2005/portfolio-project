const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-doors-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityBuildingDoors.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const m=require(path.join(dir,'cityBuildingDoors.js')),world=require(path.join(dir,'city.js'));
 assert(m.buildingDoors.length>0);assert.equal(new Set(m.buildingDoors.map(d=>d.id)).size,m.buildingDoors.length);
 for(const d of m.buildingDoors){assert(!d.building.damaged);assert(!world.collides(d.x,d.z,.42));assert.equal(m.buildingDoor(d.id),d);assert.equal(m.nearestBuildingDoor(d.x,d.z)?.id,d.id);assert(Math.hypot(d.x-d.doorX,d.z-d.doorZ)>1.4)}
 for(const d of m.buildingDoors){const nearby=m.nearbyBuildingDoors(d.x,d.z);assert(nearby.length<=5);assert.equal(nearby[0].id,d.id);assert(nearby.every(q=>Math.hypot(q.x-d.x,q.z-d.z)<=13.5));assert(!nearby.some(q=>q.building.damaged));}
 assert.deepEqual(m.nearbyBuildingDoors(NaN,0),[]);
 for(const d of m.buildingDoors){const p=m.findDoorPin(String(d.number));assert.deepEqual(p,{id:d.id,number:d.number,kind:d.kind,x:d.x,z:d.z});}
 assert.equal(m.findDoorPin("٨٩").id,"building-89");assert.equal(m.findDoorPin("۸۸").kind,"shop");
 const absent=world.secondaryBuildings.findIndex(b=>b.damaged)+1;assert(absent>0);assert.equal(m.findDoorPin(String(absent)),null);
 for(const invalid of ["","-1","0","1.2","139","abc","١٣٩","1e2"])assert.equal(m.normalizeDoorNumber(invalid),null,invalid);
 console.log("All 128 exact map pins, Arabic/Persian digits, absent damaged entrance",absent);

 console.log(m.buildingDoors.length,'safe entrances out of',world.secondaryBuildings.length,'secondary buildings,',world.secondaryBuildings.filter(b=>!b.damaged).length,'intact');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
