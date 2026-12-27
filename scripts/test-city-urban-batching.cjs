const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const T=require('three'),ts=require('typescript'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-urban-batching-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityUrbanDetails.ts','src/components/cityStorefrontAtlas.ts','src/lib/city.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 // Only the actual geometry is tested here. Browser tests exercise the
 // real pixel atlases. Fake canvas drawing does not stand in for visuals.
 const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop(){}});return o[k]??(()=>{})},set(o,k,v){o[k]=v;return true}});
 global.document={createElement(){return {width:0,height:0,getContext(){return ctx}}}};
 const city=require(path.join(dir,'lib/city.js')),candidate=require(path.join(dir,'components/cityUrbanDetails.js'));
 let baseline;
 if(process.env.CITY_URBAN_BASELINE_SOURCE){const source=fs.readFileSync(process.env.CITY_URBAN_BASELINE_SOURCE,'utf8').replaceAll('@/lib/','../lib/');const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file=path.join(dir,'components/baseline-urban.js');fs.writeFileSync(file,code);baseline=require(file)}
 const buildings=city.secondaryBuildings.filter(p=>!p.showcase&&!(p.x===15&&p.z===67)&&!(p.x===35&&p.z===65));
 const protectedPoints=[city.spawn,...city.fragments,...city.crates,...city.places.map(p=>({x:p.bay[0],z:p.bay[1]})),...city.sceneryStops,{x:98,z:154,radius:16}];
 const expected={lite:{hash:"0e0f779888ae47d0046c3646d0bd001e559f7d3776c00edc74436b8535e5d9d1",triangles:38078},hd:{hash:"963692fa66d216451073fa068d36c9f929ea2def73cf69b060f6ba57719ca2fa",triangles:39470}}; // Independently verified exact pre-partition geometry.
 function digest(result){
  const keys=[];for(const mesh of result.group.children){
   assert(mesh.isMesh&&!mesh.geometry.index);const g=mesh.geometry,kind=mesh.userData.urbanKind??mesh.name.split(' / ')[1],attrs=['position','normal','color','uv'].map(k=>g.getAttribute(k));
   for(let v=0;v<attrs[0].count;v+=3){
    const h=crypto.createHash('sha256');for(const a of attrs){const size=a.itemSize*3*a.array.BYTES_PER_ELEMENT;h.update(Buffer.from(a.array.buffer,a.array.byteOffset+v*a.itemSize*a.array.BYTES_PER_ELEMENT,size))}
    keys.push(kind+':'+h.digest('hex'));
   }
  }
  keys.sort();const hash=crypto.createHash('sha256');for(const k of keys)hash.update(k+'\n');return {hash:hash.digest('hex'),triangles:keys.length};
 }
 for(const quality of [false,true]){
  const opts={quality,bounds:city.bounds,bridges:city.bridges,crossStreets:city.crossStreets,canals:city.canals,heightAt:city.heightAt,protectedPoints};
  const result=candidate.addCityUrbanDetails(new T.Scene(),buildings,opts),signature=digest(result);
  assert.equal(result.stats.faces,signature.triangles);assert.equal(result.stats.materialBatches,5);assert(result.stats.drawCalls>5&&result.stats.drawCalls<140);
  assert.equal(result.tiles.reduce((n,t)=>n+t.faces,0),signature.triangles);
  if(baseline){const original=baseline.addCityUrbanDetails(new T.Scene(),buildings,opts);assert.deepEqual(digest(original),signature);for(const k of ['faces','curbs','stores','dishes','grilles','signCount','upgradedStores','displayPanels','shutterPanels','displayKinds'])assert.equal(original.stats[k],result.stats[k])}
  if(expected[quality?'hd':'lite'])assert.deepEqual(signature,expected[quality?'hd':'lite']);
  for(const [x,z] of [[53,-56],[-84.23,38.85],[116,-155]]){
   const visible=result.setVisibility(x,z,quality,false);assert(visible.visibleTriangles>0&&visible.visibleTriangles<signature.triangles*.85,visible);
   assert(visible.visibleBatches>0&&visible.visibleBatches<result.stats.drawCalls);
   assert.equal(visible.visibleTriangles,result.tiles.filter(t=>t.mesh.visible).reduce((n,t)=>n+t.faces,0));
   for(const t of result.tiles){const dx=Math.max(t.bounds.min.x-x,0,x-t.bounds.max.x),dz=Math.max(t.bounds.min.z-z,0,z-t.bounds.max.z);if(Math.hypot(dx,dz)<40)assert(t.mesh.visible)}
  }
  assert.deepEqual(result.setVisibility(53,-56,quality,true),{visibleTriangles:0,visibleBatches:0});
  assert(result.tiles.every(t=>!t.mesh.visible));assert(result.setVisibility(53,-56,quality,false).visibleTriangles>0);
  console.log(quality?'HD':'Lite',signature,'all',result.stats.drawCalls,'visible',result.setVisibility(53,-56,quality,false));
 }
 console.log('PASS exact triangle attributes and shared material partitions, visible near geometry, aerial reduction and restoration');
}finally{delete global.document;fs.rmSync(dir,{recursive:true,force:true})}
