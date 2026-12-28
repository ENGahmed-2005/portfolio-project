const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-docents-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityHosts.ts','src/components/cityDocentDetail.ts','--rootDir','src','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {hosts}=require(path.join(dir,'lib/cityHosts.js')),detail=require(path.join(dir,'components/cityDocentDetail.js'));
 const ts=require('typescript'),src=fs.readFileSync('src/components/cityHostRobots.ts','utf8').replaceAll('@/lib/','../lib/');
 fs.writeFileSync(path.join(dir,'components/cityHostRobots.js'),ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
 const {addCityHostRobots}=require(path.join(dir,'components/cityHostRobots.js'));
 for(const h of hosts){
  const r=detail.buildDocentDetail(h.color,h.id);assert.equal(r.length,2);let tris=0;
  for(const b of r){const g=b.geometry,p=g.attributes.position;tris+=p.count/3;assert.equal(g.attributes.color.count,p.count);assert(Array.from(p.array).every(Number.isFinite));const box=g.boundingBox;assert(box.min.x>-.8&&box.max.x<.8&&box.min.y>.5&&box.max.y<2.7&&box.min.z>-.6&&box.max.z<.6,box);g.dispose()}
  assert(tris>1000&&tris<14000,{id:h.id,tris});console.log(h.id,tris);
 }
 const scene=new T.Scene(),d=addCityHostRobots(scene),bodies=scene.children.map(r=>r.children.find(c=>c.name==='Floating shell')),fallback=bodies.map(b=>b.children[0]);assert.equal(bodies.length,6);assert(fallback.every(m=>m.isMesh));
 const base=d.triangles;let now=100;
 const run=(x,z,high,reduced=true,frozen=false,top=false)=>d.update(x,z,now+=17,reduced,frozen,top,high);
 const lite=run(hosts[0].x,hosts[0].z,false);assert.equal(lite.detailBuilt,0);assert.equal(lite.detailVisible,0);
 assert.equal(bodies.reduce((n,b)=>n+b.children.length,0),6);
 for(let i=0;i<hosts.length;i++){
  const h=hosts[i],hd=run(h.x,h.z,true);assert(hd.detailVisible>=1&&hd.detailTriangles>1000);
  assert.equal(fallback[i].visible,false);const g=bodies[i].children[1];assert(g&&g.visible&&g.children.length===2);
  const repeat=run(h.x,h.z,true);assert.equal(bodies[i].children[1],g);assert.equal(hd.detailBuilt,repeat.detailBuilt);
  const low=run(h.x,h.z,false);assert.equal(low.detailVisible,0);assert.equal(low.detailTriangles,0);assert(fallback.every(m=>m.visible));assert.equal(g.visible,false);assert.equal(d.triangles,base);
  run(h.x,h.z,true);assert.equal(bodies[i].children[1],g);
 }
 const last=run(hosts[0].x,hosts[0].z,true);assert.equal(last.detailBuilt,6);
 const top=run(hosts[0].x,hosts[0].z,true,true,false,true);assert.equal(top.detailVisible,0);
 const a=run(hosts[0].x,hosts[0].z,true,false,false),b=run(hosts[0].x,hosts[0].z,true,false,true);assert.equal(a.phase,b.phase);
 assert.equal(d.triangles,base);assert.equal(new Set(bodies.flatMap(b=>b.children[1].children.map(m=>m.material))).size,2);
 console.log('PASS 6 original HD shells created only near HD, exact Lite fallback, 2 shared materials, no duplicate build, freeze and top view');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
