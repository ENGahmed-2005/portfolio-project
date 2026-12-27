const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const T=require('three'),ts=require('typescript');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-window-atlas-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityGazaArchitecture.ts','src/lib/cityWindowAtlas.ts','src/lib/city.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const atlas=require(path.join(dir,'lib/cityWindowAtlas.js')),city=require(path.join(dir,'lib/city.js')),store=require(path.join(dir,'lib/cityStorefront.js')),arch=require(path.join(dir,'components/cityGazaArchitecture.js'));
 const a=atlas.createWindowAtlasPixels(),b=atlas.createWindowAtlasPixels();assert.equal(a.width,256);assert.equal(a.height,128);assert.equal(a.rgba.length+a.emission.length,262144);
 assert.deepEqual(a.rgba,b.rgba);assert.deepEqual(a.emission,b.emission);assert.deepEqual(a.roughness,b.roughness);assert.equal(a.roughness.length,131072);
 const pixel=(array,x,y)=>Array.from(array.subarray((y*a.width+x)*4,(y*a.width+x)*4+4));
 const variants=new Set(),emissions=new Set();
 for(let tile=0;tile<8;tile++){
  const xx=tile%4*64,yy=Math.floor(tile/4)*64;
  const lo=atlas.windowAtlasUv(tile,0,0),hi=atlas.windowAtlasUv(tile,1,1);
  assert(lo[0]>xx/a.width&&hi[0]<(xx+64)/a.width&&lo[1]>yy/a.height&&hi[1]<(yy+64)/a.height);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   for(const array of [a.rgba,a.emission,a.roughness]){
    const value=pixel(array,xx+x,yy+y);assert.equal(value[3],255);
    assert.deepEqual(value,pixel(array,xx+Math.max(8,Math.min(55,x)),yy+Math.max(8,Math.min(55,y))));
    if(tile===0)assert.deepEqual(value,array===a.roughness?[140,140,140,255]:[255,255,255,255]);
   }
   if(tile!==0)emissions.add(pixel(a.emission,xx+x,yy+y)[0]);
  }
  variants.add(crypto.createHash('sha256').update(Buffer.from(a.rgba.filter((_,i)=>Math.floor(i/4)%256>=xx&&Math.floor(i/4)%256<xx+64&&Math.floor(i/4/256)>=yy&&Math.floor(i/4/256)<yy+64))).digest('hex'));
 }
 assert.equal(variants.size,8);assert(emissions.size>10);
 const sample=(tile,u,v)=>pixel(a.roughness,tile%4*64+8+Math.round(u*47),Math.floor(tile/4)*64+8+Math.round(v*47))[1];
 assert(sample(1,.2,.5)<90);assert(sample(2,.2,.5)>170);assert(sample(2,.8,.5)<100);assert(sample(0,.3,.7)===140);

 const buildings=city.secondaryBuildings.filter(p=>!p.showcase&&!(p.x===15&&p.z===67)&&!(p.x===35&&p.z===65));
 const protectedPoints=[city.spawn,...city.fragments,...city.crates,...city.places.map(p=>({x:p.bay[0],z:p.bay[1]})),...city.sceneryStops,{x:98,z:154,radius:16}];
 const storefronts=new Map(buildings.flatMap(p=>{const v=store.describeStorefront(p,city.bridges,city.crossStreets,protectedPoints);return v.upgrade?[[p,{face:v.face,width:v.width}]]:[]}));
 const oldSource=process.env.CITY_WINDOW_BASELINE_SOURCE;
 let old;
 if(oldSource){const s=fs.readFileSync(oldSource,'utf8').replaceAll('@/lib/','../lib/');const js=ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const file=path.join(dir,'components/baseline.js');fs.writeFileSync(file,js);old=require(file)}
 function geometryDigest(result){const h=crypto.createHash('sha256');let glassFaces=0;
  for(const tile of result.tiles)for(const m of tile.children){if(m.name.endsWith('/ window-frame')||m.name.endsWith('/ roof-tank-rib'))continue;const g=m.geometry;
   h.update(tile.name+'/'+m.name);
   for(const attr of ['position','normal',...(m.name.endsWith('/ glass')?[]:['color','uv'])]){const v=g.attributes[attr].array;h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength))}
   if(m.name.endsWith('/ glass')){glassFaces+=g.attributes.position.count/3}
  }return {hash:h.digest('hex'),glassFaces};
 }
 for(const quality of [false,true]){
  const result=arch.addGazaArchitecture(new T.Scene(),buildings,{quality,storefronts});
  const digest=geometryDigest(result),counts=result.stats.windowStyleCounts;
  assert.equal(counts.reduce((x,y)=>x+y,0),result.stats.windowsCount);assert.equal(digest.glassFaces,result.stats.windowsCount*2);assert(counts.every(n=>n>0));
  assert(result.windowMaterial.map&&result.windowMaterial.emissiveMap&&result.textures.length===5);
  assert.equal(result.stats.frameCount,result.stats.windowsCount-counts[0]);assert.equal(result.stats.frameTriangles,result.stats.frameCount*16);
  assert(result.stats.frameBatches<=result.tiles.length&&result.stats.frameBatches>0);
  assert.equal(result.frameMeshes.reduce((n,m)=>n+m.count,0),result.stats.frameCount);
  assert(result.frameMeshes.every(m=>m.isInstancedMesh&&m.geometry.attributes.position.count===48&&m.visible===quality));
  assert(result.frameMeshes.every(m=>[...m.instanceMatrix.array].every(Number.isFinite)));
  assert(result.frameMeshes.every(m=>m.geometry===result.frameMeshes[0].geometry));
  assert(result.stats.tankCount>0&&result.stats.tankDetailBatches===result.tankMeshes.length&&result.tankMeshes.length<=result.tiles.length);assert.equal(result.tankMeshes.reduce((n,m)=>n+m.count,0),result.stats.tankCount);
  assert(result.tankMeshes.every(m=>m.isInstancedMesh&&m.geometry===result.tankMeshes[0].geometry&&m.visible===quality&&[...m.instanceMatrix.array].every(Number.isFinite)));
  assert.equal(result.stats.tankDetailTriangles,result.stats.tankCount*result.tankMeshes[0].geometry.index.count/3);
  result.setWindowDetail(true);assert(result.frameMeshes.every(m=>m.visible));assert(result.tankMeshes.every(m=>m.visible));assert.equal(result.windowMaterial.roughnessMap.colorSpace,T.NoColorSpace);assert.equal(result.windowMaterial.roughness,1);
  result.setWindowDetail(false);assert(result.frameMeshes.every(m=>!m.visible));assert(result.tankMeshes.every(m=>!m.visible));assert.equal(result.windowMaterial.roughnessMap,null);assert.equal(result.windowMaterial.roughness,.55);
  result.setWindowDetail(quality);

  // All actual glass polygons use one packed tile, no cross-tile corners.
  const actual=new Array(8).fill(0);
  for(const tile of result.tiles)for(const m of tile.children)if(m.name.endsWith('/ glass')){
   const uv=m.geometry.attributes.uv;
   for(let i=0;i<uv.count;i+=6){const idx=Math.floor(uv.getX(i)*4)+Math.floor(uv.getY(i)*2)*4;actual[idx]++;
    for(let j=i;j<i+6;j++)assert.equal(Math.floor(uv.getX(j)*4)+Math.floor(uv.getY(j)*2)*4,idx)
   }
  }
  assert.deepEqual(actual,counts);
  for(const p of buildings.filter(p=>p.damaged||p.district==='memory'||Math.hypot(p.x-116,p.z+155)<48))for(let f=0;f<4;f++)for(let j=0;j<5;j++)for(let l=0;l<7;l++)assert.equal(atlas.windowStyle(p,f,j,l),0);
  if(old){const original=old.addGazaArchitecture(new T.Scene(),buildings,{quality,storefronts});assert.deepEqual(digest,geometryDigest(original));for(const key of ['buildings','damagedCount','windowsCount','retailOpenings','faces','batches'])assert.equal(result.stats[key],original.stats[key]);}
  console.log(quality?'HD':'Lite',result.stats,digest,'PASS geometry and unchanged non-glass hash '+(old?'vs original':''));
 }
 console.log('PASS deterministic 8 padded atlas tiles, white protected tile, distinct colour and emission, true geometry UV and counts.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
