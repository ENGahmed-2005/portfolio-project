const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-skills-academy-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),d=require(path.join(dir,'citySkillsAcademyData.js'));
 const p=c.places.find(p=>p.id==='skills'),s=d.academySite,b=d.academyForecourt;
 assert.deepEqual([p.x,p.z,p.w,p.d,p.h],[s.x,s.z,s.w,s.d,s.h]);assert.deepEqual(p.bay,[s.bay.x,s.bay.z]);assert.deepEqual(c.kioskPosition(p),[s.desk.x,s.desk.z]);
 assert.equal(d.academyFollowFov(6.86,1),74);assert.equal(d.academyFollowFov(6.86,0),54);assert.equal(d.academyFollowFov(14,1),54);assert.equal(d.academyFollowFov(NaN,1),54);
 assert(!c.collides(s.bay.x,s.bay.z,.36));assert.equal(c.nearestPlace(s.bay.x,s.bay.z).id,'skills');
 assert(c.collides(s.desk.x,s.desk.z,.36));assert(c.collides(s.x,s.z,.36));
 assert(d.academyCameraObstacles.some(o=>o.x<51&&o.bottom>=3));
 assert(d.academyGroundObstacles.every(o=>c.collides(o.x,o.z,.36)));
 for(const x of [48.2,48.45,48.72])for(let z=b.minZ+.1;z<=b.maxZ-.1;z+=.15)assert(!c.collides(x,z,.36),[x,z]);
 for(let x=46.5;x<=49.0;x+=.1)assert(!c.collides(x,67,.36),x);
 for(const n of d.academyNiches)assert(n.x-n.w/2>=b.minX&&n.x+n.w/2<=b.maxX&&n.z-n.d/2>=b.minZ&&n.z+n.d/2<=b.maxZ);
 assert(!c.secondaryBuildings.some(p=>p.x+p.w/2>b.minX&&p.x-p.w/2<b.maxX&&p.z+p.d/2>b.minZ&&p.z-p.d/2<b.maxZ));
 console.log('Academy: preserved shell and bay, visible desk collision, protected niches, three 12.7m walk corridors and no new secondary-building intersection.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
