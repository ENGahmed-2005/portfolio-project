const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict'),crypto=require('crypto'),{execFileSync}=require('child_process');
const root=process.cwd(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-tree-bench-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityStreetTreeGeometry.ts','src/lib/city.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const city=require(path.join(dir,'lib/city.js')),filter=require(path.join(dir,'lib/cityRukzaLibraryData.js')),candidate=require(path.join(dir,'components/cityStreetTreeGeometry.js'));
 const sites=[];function add(x,z){if(!filter.librarySightlineClear(x,z))sites.push([x,z])}
 for(let z=city.bounds.minZ+7;z<city.bounds.maxZ-7;z+=10.4)if(!city.canals.some(c=>Math.abs(c.z-z)<5)){add(6.9,z);add(-6.9,z+2);add(31.6,z+2);add(-32,z+1)}
 for(let x=-19;x<-8;x+=3.2)add(x,47);
 assert.equal(sites.length,151)
 function hash(a){return crypto.createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex')}
 function digest(rows){return rows.map(r=>({scale:r.scale,licensedSlot:r.licensedSlot,cards:r.cards,triangles:r.triangles,canopy:[r.canopy.min.toArray(),r.canopy.max.toArray()],geos:[r.solid,r.leaves,r.trunk].map(g=>({attrs:Object.fromEntries(Object.keys(g.attributes).sort().map(k=>[k,hash(g.attributes[k].array)])),index:g.index?hash(g.index.array):null,box:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()],sphere:[g.boundingSphere.center.toArray(),g.boundingSphere.radius]}))}))}
 // Exact independent V242 factory golden attributes and all bounds.
 const golden={lite:"60ce78a86f3bce7c883c98f790eae7967bbd96834e5dd092fb6af100d24be340",hd:"bc7d25dd294daec3c2f018cfaff69de622a83a9d0e073bd9e9361224731312c7"};
 for(const quality of [false,true]){
  const rows=sites.map(([x,z])=>candidate.buildStreetTreeGeometry(x,z,quality)),data=digest(rows);
  const sha=crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
  assert.equal(sha,golden[quality?"hd":"lite"]);assert.equal(data.reduce((n,r)=>n+r.triangles,0),quality?113854:55266);
  rows.forEach(r=>[r.solid,r.leaves,r.trunk].forEach(g=>g.dispose()));console.log(quality?"HD":"Lite",sha)
 }
 console.log("PASS exact all 151 tree attributes, geometry bounds, canopy and counts vs V242");
}finally{fs.rmSync(dir,{recursive:true,force:true})}
