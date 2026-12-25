const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-commons-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),d=require(path.join(dir,'cityCommonsData.js')),b=d.commonsBounds;
 const overlap=p=>p.x+p.w/2>b.minX&&p.x-p.w/2<b.maxX&&p.z+p.d/2>b.minZ&&p.z-p.d/2<b.maxZ;
 assert(![...c.places,...c.secondaryBuildings].some(overlap),'no existing building overlap');
 for(const x of c.bridges)assert(x+(x===0?6:2.75)<b.minX||x-(x===0?6:2.75)>b.maxX);
 for(const z of c.crossStreets)assert(z+3.15<b.minZ||z-3.15>b.maxZ);
 for(const p of [...c.fragments,...c.crates])assert(p.x<b.minX-1||p.x>b.maxX+1||p.z<b.minZ-1||p.z>b.maxZ+1);
 for(const p of d.commonsGroundObstacles){assert(c.collides(p.x,p.z,.36));assert(p.x-p.w/2>=b.minX&&p.x+p.w/2<=b.maxX&&p.z-p.d/2>=b.minZ&&p.z+p.d/2<=b.maxZ)}
 for(const z of [-57.0,-56.5,-56,-55.5,-55])for(let x=49.2;x<=57.7;x+=.1){assert(!c.collides(x,z,.36),[x,z]);assert(c.heightAt(x,z)<.05)}
 for(let z=-60.3;z<=-51.7;z+=.1)assert(!c.collides(52,z,.36),[52,z]);
 assert(!c.collides(d.commonsView.x,d.commonsView.z,.36));assert(!c.collides(d.commonsParking.x,d.commonsParking.z,1.02));
 assert(c.sceneryStops.some(stop=>stop.id==='commons'&&stop.x===d.commonsView.x&&stop.z===d.commonsView.z));
 console.log('Commons: no building/roads/objective overlap, planter and basin collision, 8.5m central lanes and 8.6m west approach, scenic view and parking clear.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
