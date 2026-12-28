const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-cafe-facade-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityCafeFacade.ts','src/components/cityCafeTerrace.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {cafeFacadeGeometry,createCafeFacade}=require(path.join(dir,'components','cityCafeFacade.js'));
 const result=cafeFacadeGeometry();
 assert(result.triangles>200&&result.triangles<700,result.triangles);
 for(const g of [result.trim,result.surface]){
  assert(g.boundingBox);const b=g.boundingBox;assert(b.min.x>11.0&&b.max.x<11.52&&b.min.y>.2&&b.max.y<5.38&&b.min.z>=-5.03&&b.max.z<=5.03,b);
  for(const a of Object.values(g.attributes))assert(Array.from(a.array).every(Number.isFinite));
 }
 assert.equal(result.surface.index.count,18);assert(Array.from(result.surface.attributes.uv.array).every(u=>u>0&&u<1));
 for(let i=0;i<result.surface.attributes.normal.count;i++)assert(result.surface.attributes.normal.getX(i)<-.99);
 result.trim.dispose();result.surface.dispose();
 const fallback=createCafeFacade();assert.equal(fallback.batches,1);assert.equal(fallback.detail,'trim-fallback');fallback.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
 // Fake document for geometry ownership and atlas dimensions only.
 const ctx=new Proxy({}, {get(o,k){return o[k]??(k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{})},set(o,k,v){o[k]=v;return true}});
 global.document={createElement(){return {width:0,height:0,getContext(){return ctx}}}};
 const facade=createCafeFacade();assert.equal(facade.batches,2);assert.equal(facade.detail,'material-detail-v1');assert.equal(facade.textures[0].image.width,1024);assert.equal(facade.textures[0].image.height,256);
 const {addCityCafeTerrace,cafeTerraceObstacles}=require(path.join(dir,'components','cityCafeTerrace.js'));
 const terrace=addCityCafeTerrace(new T.Scene());assert.equal(terrace.stats.triangles,2356+result.triangles);assert.equal(terrace.stats.facadeTriangles,result.triangles);assert.equal(terrace.stats.facadeBatches,2);assert.equal(terrace.obstacles,cafeTerraceObstacles);
 const wind=terrace.updateWind(1,1,true);assert.equal(wind.vertices,936);assert.equal(wind.anchors,0);assert(wind.max>0&&wind.max<.12);
 assert.equal(terrace.updateWind(0,0,false).moved,0);
 console.log('Original bounded café façade',result.triangles,'triangles, two shared materials, true west-facing local atlas; original awning and obstacle footprints retained.');
}finally{delete global.document;fs.rmSync(dir,{recursive:true,force:true})}
