const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-rukza-library-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),d=require(path.join(dir,'cityRukzaLibraryData.js'));
 const p=c.places.find(p=>p.id==='rukza'),s=d.librarySite,b=d.libraryForecourt;
 assert.equal(p.x,s.x);assert.equal(p.z,s.z);assert.equal(p.w,s.w);assert.equal(p.d,s.d);assert.deepEqual(p.bay,[s.bay.x,s.bay.z]);
 assert(d.librarySightlineClear(-6.9,-4.4));assert(!d.librarySightlineClear(-6.9,6));assert(!c.collides(-6.9,-4.4,.36));
 assert(!c.collides(s.bay.x,s.bay.z,.36));assert.equal(c.nearestPlace(s.bay.x,s.bay.z).id,'rukza');
 assert(d.libraryGroundObstacles.every(o=>c.collides(o.x,o.z,.36)));
 assert(d.libraryCameraObstacles.some(o=>o.bottom>3&&o.x>-11.5));
 for(const x of [-8.75,-8.45,-8.15,-7.85])for(let z=b.minZ+.1;z<=b.maxZ-.1;z+=.15)assert(!c.collides(x,z,.36),[x,z]);
 for(let x=-8.0;x<=-6.1;x+=.1)assert(!c.collides(x,-5,.36));
 assert(c.collides(-10.5,-5,.36));assert(c.collides(-17,-5,.36));
 for(const o of d.libraryNiches)assert(o.x-o.w/2>=b.minX&&o.x+o.w/2<=b.maxX&&o.z-o.d/2>=b.minZ&&o.z+o.d/2<=b.maxZ);
 assert(!c.secondaryBuildings.some(p=>p.x+p.w/2>b.minX&&p.x-p.w/2<b.maxX&&p.z+p.d/2>b.minZ&&p.z-p.d/2<b.maxZ));
 console.log('Rukza station: exact original shell, bay, desk, four clear 9.8m passages, niche obstacles, road and overhead-only roof.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
