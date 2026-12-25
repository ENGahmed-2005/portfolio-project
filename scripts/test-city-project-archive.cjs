const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-project-archive-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),d=require(path.join(dir,'cityProjectArchiveData.js'));
 const p=c.places.find(p=>p.id==='archive'),s=d.projectArchiveSite,b=d.projectArchiveForecourt;
 assert.deepEqual([p.x,p.z,p.w,p.d,p.h],[s.x,s.z,s.w,s.d,s.h]);assert.deepEqual(p.bay,[s.bay.x,s.bay.z]);
 assert(!c.collides(s.bay.x,s.bay.z,.36));assert.equal(c.nearestPlace(s.bay.x,s.bay.z).id,'archive');
 assert(c.collides(-53.5,-71,.36));assert(c.collides(s.x,s.z,.36));assert(d.projectArchiveGroundObstacles.every(o=>c.collides(o.x,o.z,.36)));
 for(const x of [-51.7,-51.35,-51.0,-50.65])for(let z=b.minZ+.12;z<=b.maxZ-.12;z+=.16)assert(!c.collides(x,z,.36),[x,z]);
 for(let x=-51;x<=-48;x+=.1)assert(!c.collides(x,-71,.36),x);
 for(const n of d.projectArchiveNiches)assert(n.x-n.w/2>=b.minX&&n.x+n.w/2<=b.maxX&&n.z-n.d/2>=b.minZ&&n.z+n.d/2<=b.maxZ);
 assert(!c.secondaryBuildings.some(p=>p.x+p.w/2>b.minX&&p.x-p.w/2<b.maxX&&p.z+p.d/2>b.minZ&&p.z-p.d/2<b.maxZ));
 console.log('Archive: preserved original shell, bay, desk and approach; four continuous corridors, furniture obstacles and camera-only roof.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
