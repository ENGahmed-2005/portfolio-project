const ts=require('typescript'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-door-clearance-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityGazaArchitecture.ts','src/lib/cityDoorClearance.ts','src/lib/cityBuildingDoors.ts','src/lib/city.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const city=require(path.join(dir,'lib/city.js')),data=require(path.join(dir,'lib/cityDoorClearance.js')),doors=require(path.join(dir,'lib/cityBuildingDoors.js')),arch=require(path.join(dir,'components/cityGazaArchitecture.js')),store=require(path.join(dir,'lib/cityStorefront.js'));
 const regular=city.secondaryBuildings.filter(p=>!p.showcase&&!(p.x===15&&p.z===67)&&!(p.x===35&&p.z===65));
 const protectedPoints=[city.spawn,...city.fragments,...city.crates,...city.places.map(p=>({x:p.bay[0],z:p.bay[1]})),...city.sceneryStops,{x:98,z:154,radius:16}];
 const descriptions=new Map(regular.map(p=>[p,store.describeStorefront(p,city.bridges,city.crossStreets,protectedPoints)]));
 const storefronts=new Map([...descriptions].filter(([p,v])=>v.upgrade).map(([p,v])=>[p,{face:v.face,width:v.width}]));
 const entranceOpenings=data.doorClearanceMap(regular,doors.buildingDoors);assert.equal(doors.buildingDoors.length,128);assert(entranceOpenings.size>=115);
 const offsets=[...entranceOpenings].map(([p,d])=>[d.id,data.doorFacadeOffset(d,descriptions.get(p),regular.indexOf(p))]).filter(([_,v])=>v>0);assert(offsets.length>0&&offsets.every(([id,v])=>v===.19||v===.12),offsets);
 for(const [p,d] of entranceOpenings){assert(!p.damaged&&!p.showcase);const actual=doors.buildingDoor(d.id);assert(actual.building===p);assert.equal(d.face,Math.round(Math.cos(actual.yaw))===-1?0:Math.round(Math.cos(actual.yaw))===1?1:Math.round(Math.sin(actual.yaw))===-1?2:3);assert(data.doorwayWindowOverlap(d.face,0,d.center,1,d));assert(!data.doorwayWindowOverlap(d.face,1,d.center,1,d));}
 // Verify actual instanced marker body and merged number atlas transforms,
 // including each of the 17 raised shop/grille layers, without browser I/O.
 global.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 const markerSource=fs.readFileSync('src/components/cityBuildingEntranceScene.ts','utf8').replaceAll('@/lib/','../lib/');
 const markerPath=path.join(dir,'components','marker.js');fs.writeFileSync(markerPath,ts.transpileModule(markerSource,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
 const scene=new T.Scene(),offsetMap=new Map(offsets),marker=require(markerPath).addBuildingEntranceMarkers(scene,offsetMap);
 assert.equal(marker.count,128);assert.equal(marker.numberCount,128);assert.equal(marker.offsetCount,offsets.length);
 const body=scene.children[0],numbers=scene.children.find(m=>m.name==='fictional door number atlas');assert(body.isInstancedMesh&&body.count===128&&numbers.geometry.attributes.position.count===128*4);
 const matrix=new T.Matrix4(),center=new T.Vector3(),positions=numbers.geometry.attributes.position;
 doors.buildingDoors.forEach((d,i)=>{
  body.getMatrixAt(i,matrix);center.setFromMatrixPosition(matrix);const dx=Math.sin(d.yaw),dz=Math.cos(d.yaw),shift=offsetMap.get(d.id)||0,out=.045+shift,plate=.154+shift;
  assert(Math.abs(center.x-(d.doorX+dx*out))<.0001&&Math.abs(center.z-(d.doorZ+dz*out))<.0001,d.id);
  let x=0,z=0;for(let j=i*4;j<i*4+4;j++){x+=positions.getX(j)/4;z+=positions.getZ(j)/4}
  assert(Math.abs(x-(d.doorX+dx*plate))<.0001&&Math.abs(z-(d.doorZ+dz*plate))<.0001,d.id);
 });
  const sample=doors.buildingDoor('building-27');assert(sample&&entranceOpenings.get(sample.building));
 console.log('Actual door27',sample,'marker offsets',offsets);
 function upperDigest(result){
  const hash=crypto.createHash('sha256');
  for(const tile of result.tiles)for(const m of tile.children){
   const g=m.geometry;
   if(m.isInstancedMesh){
    for(let i=0;i<m.count;i++){const t=m.instanceMatrix.array.subarray(i*16,i*16+16);if(t[13]<3.3)continue;hash.update(Buffer.from(t.buffer,t.byteOffset,t.byteLength));if(m.instanceColor){const a=m.instanceColor.array.subarray(i*3,i*3+3);hash.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}}
   }else{
    const a=g.attributes.position;
    for(let i=0;i<a.count;i+=3){if(Math.min(a.getY(i),a.getY(i+1),a.getY(i+2))<3.3)continue;for(const key of ['position','normal','uv','color']){const v=g.attributes[key],q=v.array.subarray(i*v.itemSize,(i+3)*v.itemSize);hash.update(Buffer.from(q.buffer,q.byteOffset,q.byteLength));}}
   }
  }return hash.digest('hex');
 }
 const dispose=r=>{const gs=new Set(),ms=new Set();r.group.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());r.textures.forEach(t=>t.dispose())};
 for(const quality of [false,true]){
  const legacy=arch.addGazaArchitecture(new T.Scene(),regular,{quality,storefronts}),repaired=arch.addGazaArchitecture(new T.Scene(),regular,{quality,storefronts,entranceOpenings});
  assert(repaired.stats.entryWindowClears>40&&repaired.stats.entryLegacyClears>70,repaired.stats);
  assert.equal(legacy.stats.windowsCount-repaired.stats.windowsCount,repaired.stats.entryWindowClears);
  assert.equal(legacy.stats.damagedCount,repaired.stats.damagedCount);assert.equal(legacy.stats.retailOpenings,repaired.stats.retailOpenings);
  assert.equal(legacy.stats.balconyPlanters,repaired.stats.balconyPlanters);assert.equal(legacy.stats.balconyFabric,repaired.stats.balconyFabric);
  assert.equal(upperDigest(legacy),upperDigest(repaired),'upper facade and roof geometry changed');
  // Each actual ground-floor glass polygon on a reserved face must be clear
  // of the real door's left/right bounds. Check the actual merged positions.
  let inspected=0;
  for(const tile of repaired.tiles)for(const m of tile.children)if(m.name.endsWith('/ glass')){
   const a=m.geometry.attributes.position;
   for(let i=0;i<a.count;i+=3){
    const ys=[a.getY(i),a.getY(i+1),a.getY(i+2)];if(Math.min(...ys)>2.21||Math.max(...ys)<.1)continue;
    const xs=[a.getX(i),a.getX(i+1),a.getX(i+2)],zs=[a.getZ(i),a.getZ(i+1),a.getZ(i+2)];
    for(const [b,d] of entranceOpenings){
     const alongX=d.face<2,side=d.face%2?1:-1,face=(alongX?b.z:b.x)+side*((alongX?b.d:b.w)/2+.072);
     const perpendicular=alongX?zs:xs;if(!perpendicular.every(v=>Math.abs(v-face)<.002))continue;
     const center=(alongX?b.x:b.z)+d.center,along=alongX?xs:zs;
     if(Math.max(...along)<center-d.halfWidth||Math.min(...along)>center+d.halfWidth)continue;
     assert.fail('glass crosses safe numbered entrance '+d.id);
    }inspected++;
   }
  }
  let checkedFrames=0;const matrix=new T.Matrix4(),center3=new T.Vector3(),scale3=new T.Vector3();
  for(const mesh of repaired.frameMeshes)for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);center3.setFromMatrixPosition(matrix);scale3.setFromMatrixScale(matrix);
   if(center3.y-scale3.y/2>2.21||center3.y+scale3.y/2<.1)continue;
   for(const [b,d] of entranceOpenings){
    const alongX=d.face<2,side=d.face%2?1:-1,face=(alongX?b.z:b.x)+side*((alongX?b.d:b.w)/2+.103),perp=alongX?center3.z:center3.x;
    if(Math.abs(perp-face)>.002)continue;const tangent=alongX?center3.x:center3.z,door= (alongX?b.x:b.z)+d.center;
    assert(Math.abs(tangent-door)>scale3.x/2+d.halfWidth,'window frame crosses safe numbered entrance '+d.id);
   }checkedFrames++;
  }
  assert(inspected>500&&checkedFrames>100);
  console.log(quality?'HD':'Lite','cleared windows',repaired.stats.entryWindowClears,'legacy panels',repaired.stats.entryLegacyClears,'upper geometry identical; inspected',inspected,'actual triangles');dispose(legacy);dispose(repaired);
 }
 console.log('PASS no actual ordinary doorway glass overlap; preserved all upper architecture and safe approaches.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
