const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-services-workshop-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),d=require(path.join(dir,'cityServicesWorkshopData.js'));
 const p=c.places.find(p=>p.id==='services'),s=d.servicesWorkshopSite,b=d.servicesWorkshopForecourt;
 assert.deepEqual([p.x,p.z,p.w,p.d,p.h],[s.x,s.z,s.w,s.d,s.h]);assert.deepEqual(p.bay,[s.bay.x,s.bay.z]);assert.deepEqual(c.kioskPosition(p),[s.desk.x,s.desk.z]);
 assert(!c.collides(s.bay.x,s.bay.z,.36));assert.equal(c.nearestPlace(s.bay.x,s.bay.z).id,'services');assert(c.collides(s.desk.x,s.desk.z,.36));assert(s.desk.x+.9<s.front);
 assert(d.servicesWorkshopGroundObstacles.every(o=>c.collides(o.x,o.z,.36)));
 for(const x of [49.05,49.35,49.65,50.0])for(let z=b.minZ+.12;z<=b.maxZ-.12;z+=.16)assert(!c.collides(x,z,.36),[x,z]);
 for(let x=48.2;x<=50.0;x+=.1)assert(!c.collides(x,-68,.36),x);
 for(const n of d.servicesWorkshopNiches)assert(n.x-n.w/2>=b.minX&&n.x+n.w/2<=b.maxX&&n.z-n.d/2>=b.minZ&&n.z+n.d/2<=b.maxZ);
 assert(!c.secondaryBuildings.some(p=>p.x+p.w/2>b.minX&&p.x-p.w/2<b.maxX&&p.z+p.d/2>b.minZ&&p.z-p.d/2<b.maxZ));
 console.log('Workshop shell and bay unchanged; desk out of wall; four clear corridors, street approach, matched niche obstacles.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
