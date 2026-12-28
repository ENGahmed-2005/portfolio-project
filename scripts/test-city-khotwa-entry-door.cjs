const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-khotwa-entry-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityKhotwaEntryDoor.ts','src/lib/city.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 const {khotwaEntryDoorParts}=require(path.join(dir,'cityKhotwaEntryDoor.js')),city=require(path.join(dir,'city.js')),parts=khotwaEntryDoorParts(),station=city.places.find(p=>p.id==='khotwa');
 assert(parts.length>25&&parts.length<45);
 assert.equal(parts.filter(p=>p.kind==='pull').length,2);
 for(const p of parts){
  assert(Object.values(p).filter(v=>typeof v==='number').every(Number.isFinite));
  assert(p.w>0&&p.h>0&&p.d>0);
  assert(p.x+p.w/2<=8.7751&&p.x-p.w/2>=8.55);
  assert(p.y-p.h/2>=.215&&p.y+p.h/2<=2.1651);
  assert(p.z-p.d/2>=28.325-1e-8&&p.z+p.d/2<=29.675+1e-8);
  assert(parts.some(q=>q.kind===p.kind&&q.color===p.color&&q.x===p.x&&q.y===p.y&&Math.abs(q.z-(58-p.z))<1e-8&&q.w===p.w&&q.h===p.h&&q.d===p.d),'symmetric leaf '+JSON.stringify(p));
 }
 assert.deepEqual(station.bay,[7,29]);assert(!city.collides(7,29,.485));assert(!city.collides(7,29,1.05));
 const source=fs.readFileSync('src/components/citySchoolCourtyard.ts','utf8');
 assert(source.includes('add(v.kind==="pull"?cyl:cube,"metal"')); // existing single batch
 console.log('PASS original mirrored entry leaves, vision panels, trim and pulls within original aperture; prior walking/car approach unchanged',parts.length);
}finally{fs.rmSync(dir,{recursive:true,force:true})}
