const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-station-markers-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityStationMarkers.ts','src/lib/city.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 const {stationMarkers,stationMarkerFaces,stationMarkerTile,STATION_MARKER:m,STATION_MARKER_ATLAS:a}=require(path.join(dir,'cityStationMarkers.js')),c=require(path.join(dir,'city.js'));
 assert.equal(stationMarkers.length,9);assert.equal(a.width*a.height*4,1179648);assert.equal(m.postRadius,.08);assert.equal(m.postHeight,1.25);assert.equal(m.boxWidth,.65);assert.equal(m.boxDepth,.65);assert.equal(m.boxHeight,.34);assert.equal(m.boxY,1.4);
 for(const [i,p] of c.places.entries()){
  const s=stationMarkers[i],side=p.x<0?1:-1;assert.deepEqual([s.id,s.district,s.en,s.ar,s.color,s.x,s.z,s.side],[p.id,p.district,p.en,p.ar,p.color,p.bay[0]-side*.6,p.bay[1]+(p.id==='khotwa'?-1.35:1.35),side]);
  assert.equal(stationMarkerFaces(s).length,3);for(const f of stationMarkerFaces(s)){
   assert(Math.abs(f.x-s.x)<=.329&&Math.abs(f.z-s.z)<=.329);
   const outwardX=Math.sin(f.yaw),outwardZ=Math.cos(f.yaw),dx=f.x-s.x,dz=f.z-s.z;
   assert(Math.abs(dx*outwardX+dz*outwardZ-m.faceOffset)<1e-8);
  }
  const t=stationMarkerTile(i);assert(t.u0>0&&t.u1<1&&t.v0>0&&t.v1<1);
  for(let j=0;j<i;j++){const q=stationMarkerTile(j);assert(t.u1<=q.u0||t.u0>=q.u1||t.v1<=q.v0||t.v0>=q.v1)}
  assert(!c.collides(p.bay[0],p.bay[1],.36),'unchanged bay');
 }
 assert(m.faceWidth<m.boxWidth&&m.faceHeight<m.boxHeight&&m.faceOffset>m.boxWidth/2&&m.faceOffset<m.boxWidth/2+.005);
 console.log('PASS all nine original positions/footprints, Arabic/English station labels, 27 correctly outward faces and unique inset atlas tiles');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
