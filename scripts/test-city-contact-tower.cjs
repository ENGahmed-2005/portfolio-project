const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-contact-tower-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','src/lib/cityContactTowerData.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),d=require(path.join(dir,'cityContactTowerData.js'));
 const p=c.places.find(p=>p.id==='contact'),s=d.contactTowerSite;
 assert.deepEqual([p.x,p.z,p.w,p.d,p.h],[s.x,s.z,s.w,s.d,s.h]);assert.deepEqual(p.bay,[s.bay.x,s.bay.z]);
 assert(!c.collides(s.bay.x,s.bay.z,.36));assert.equal(c.nearestPlace(s.bay.x,s.bay.z).id,'contact');
 assert(c.collides(s.x,s.z,.36));
 for(let x=7;x<=10.2;x+=.1) assert(!c.collides(x,s.bay.z,.36),x);
 for(const o of d.contactTowerCameraObstacles){assert(o.bottom>=3.45&&o.h>0&&o.w>0&&o.d>0);assert(o.bottom+o.h<=17.1)}
 const u=d.contactTowerUpper;assert(u.x-u.w/2>=s.x-s.w/2&&u.x+u.w/2<=s.x+s.w/2&&u.z-u.d/2>=s.z-s.d/2&&u.z+u.d/2<=s.z+s.d/2);
 assert(d.contactTowerCameraObstacles.some(o=>o.bottom===7&&o.h===8.4))
 console.log('Contact tower: same station, footprint, continuous open approach and camera-only high structure.')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
