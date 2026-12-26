const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-interior-'));
try{execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityInterior.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const m=require(path.join(dir,'cityInterior.js'));assert.equal(Object.keys(m.interiorProfiles).length,9);
 const entry=m.interiorPoint(m.INTERIOR_ENTRY),exit=m.interiorPoint(m.INTERIOR_EXIT),desk=m.interiorPoint(m.INTERIOR_EXHIBIT);
 assert(!m.interiorCollision(entry.x,entry.z,.36));assert(!m.interiorCollision(desk.x,desk.z,.36));assert.equal(m.interiorNear(exit.x,exit.z),'exit');assert.equal(m.interiorNear(desk.x,desk.z),'exhibit');
 assert(m.interiorCollision(900,894.2,.36));assert(m.interiorCollision(908,900,.36));assert(!m.interiorCoords(0,89));assert(m.interiorCoords(900,900));
 assert(m.interiorCameraPoint(950,20,950).y===3.95);console.log('Nine interior profiles, open aisle, entry/exit and collision bounds passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
