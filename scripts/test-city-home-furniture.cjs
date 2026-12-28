const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-home-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityInterior.ts','src/lib/cityRoomSurface.ts','src/lib/cityRoomProps.ts','src/lib/cityRoomContact.ts','src/lib/cityRoomLighting.ts','src/components/cityCafeCounter.ts','src/components/cityKhotwaDesk.ts','src/components/cityRukzaDesk.ts','src/components/cityContactDesk.ts','--rootDir','src','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 fs.mkdirSync(path.join(dir,'components'),{recursive:true});const ts=require('typescript'),source=fs.readFileSync('src/components/cityInteriorScene.ts','utf8').replaceAll('@/lib/','../lib/');
 fs.writeFileSync(path.join(dir,'components/cityInteriorScene.js'),ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
 // No renderer here: mock canvas drawing only; inspect the actual Three
 // geometry/material objects. Separate Chromium tests prove real pixels.
 const noop=()=>{},ctx=new Proxy({}, {get:(o,k)=>k==='createLinearGradient'?()=>({addColorStop:noop}):o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
 global.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 const {createInteriorScene}=require(path.join(dir,'components/cityInteriorScene.js'));
 const {interiorObstacles,INTERIOR_ORIGIN}=require(path.join(dir,'lib/cityInterior.js'));
 for(const id of ['building-89','building-90','building-91','building-92']){
  const scene=new T.Scene(),room=createInteriorScene(scene,id,'home'),meshes=[];
  room.root.updateMatrixWorld(true);room.root.traverse(o=>{if(o.isMesh)meshes.push(o)});
  const floor=meshes.find(o=>o.name==="Original world-scaled wood floor");
  assert(floor&&floor.material.map&&floor.material.map.image.width===128&&floor.material.map.repeat.x===8&&floor.material.map.repeat.y===10);
  assert.equal(room.root.userData.roomSurface,"wood");
  assert.equal(floor.position.y,.005);assert(floor.receiveShadow);
  const contact=meshes.filter(m=>m.name.startsWith("AMK room furniture contact /"));
  assert.equal(contact.length,2);assert.equal(contact.reduce((a,m)=>a+m.count,0),21);
  assert(contact.every(m=>m.material.transparent&&!m.material.depthWrite&&!m.castShadow&&m.material.map.image.width===64));
  assert.equal(new Set(contact.map(m=>m.material.map)).size,1);
  const oldContact=contact.map(m=>m.material.opacity);
  const rounded=meshes.filter(o=>o.geometry.type==='RoundedBoxGeometry');
  assert(rounded.length<=4&&rounded.length>=3);assert.equal(rounded.reduce((sum,m)=>sum+m.count,0),44);assert.equal(new Set(rounded.map(m=>m.geometry)).size,1);
  for(const m of rounded){
   assert(m.isInstancedMesh);
   m.geometry.computeBoundingBox();const matrix=new T.Matrix4();
   for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,matrix);const box=m.geometry.boundingBox.clone().applyMatrix4(matrix);
    assert(interiorObstacles.slice(1).some(o=>box.min.x>=o.x-o.w/2-.002&&box.max.x<=o.x+o.w/2+.002&&box.min.z>=o.z-o.d/2-.002&&box.max.z<=o.z+o.d/2+.002),box);
   }
   assert(m.material.map&&m.material.roughness===.98);
   const pos=m.geometry.attributes.position;assert(Array.from(pos.array).every(Number.isFinite));
  }
  const triangles=rounded.reduce((sum,m)=>sum+m.count*m.geometry.attributes.position.count/3,0);assert(triangles<=5000,triangles);
  const lamps=meshes.filter(o=>o.geometry.type==='CylinderGeometry'&&o.position.x===1.92);
  assert.equal(lamps.length,3);const shade=lamps.find(m=>m.material.emissiveIntensity===.75);assert(shade&&shade.geometry.parameters.openEnded);
  const lights=room.root.children.filter(o=>o.isPointLight);assert.equal(lights.length,3);assert.deepEqual(lights.map(l=>l.position.z),[5,0,-5]);assert.deepEqual(lights.map(l=>l.intensity),[18,24,18]);assert(lights.every(l=>!l.castShadow&&l.distance===16));assert.equal(room.root.userData.roomFixturePower,60);
  assert(!room.toggleLight());assert.deepEqual(lights.map(l=>l.intensity),[1.25,2.5,1.25]);assert.equal(room.root.userData.roomFixturePower,5);assert.equal(shade.material.emissiveIntensity,0);assert(contact.every((m,i)=>m.material.opacity<oldContact[i]));assert.equal(room.root.userData.roomContactLight,"false");
  assert(room.toggleLight());assert.deepEqual(lights.map(l=>l.intensity),[18,24,18]);assert.equal(room.root.userData.roomFixturePower,60);assert.equal(shade.material.emissiveIntensity,.75);assert.deepEqual(contact.map(m=>m.material.opacity),oldContact);assert.equal(room.root.userData.roomContactLight,"true");
  let disposed=0;const g=rounded[0].geometry;g.addEventListener('dispose',()=>disposed++);const cloth=rounded[0].material.map;cloth.addEventListener('dispose',()=>disposed++);rounded[0].addEventListener('dispose',()=>disposed++);floor.material.map.addEventListener('dispose',()=>disposed++);contact[0].material.map.addEventListener('dispose',()=>disposed++);
  room.dispose();assert.equal(disposed,5);assert.equal(scene.children.length,0);
  console.log(id,rounded.length,triangles,'shared bounded upholstery, lamp, disposal');
 }
 for(const [id,kind] of [['building-88','shop'],['skills',undefined],['menupilot',undefined]]){
  const scene=new T.Scene(),room=createInteriorScene(scene,id,kind);let rounded=0;room.root.traverse(o=>{if(o.isMesh&&o.geometry.type==='RoundedBoxGeometry')rounded++});
  assert.equal(rounded,0);assert(!room.root.userData.homeFurnishing);
  const expected=id==="skills"?"concrete":"ceramic";assert.equal(room.root.userData.roomSurface,expected);assert.equal(room.root.userData.roomContactCount,id==="skills"?37:5);
  const floor=room.root.children.find(o=>o.name==="Original world-scaled "+expected+" floor");
  const runner=room.root.children.find(o=>o.name==="Original woven room runner");
  assert(floor&&runner&&floor.material.map.image.width===128&&runner.material.map.image.width===128);
  if(id==='menupilot'){
   const counter=room.root.getObjectByName('AMK original MenuPilot café counter');
   assert(counter&&counter.children.length===4&&room.root.userData.roomCafe==='counter-v1'&&room.root.userData.roomCafeScreen==='ready');
   const screen=counter.getObjectByName('Fictional MenuPilot status display');assert(screen?.material.map);
   let frees=0;for(const mesh of counter.children){mesh.geometry.addEventListener('dispose',()=>frees++);mesh.material.addEventListener('dispose',()=>frees++)}screen.material.map.addEventListener('dispose',()=>frees++);
   room.dispose();assert.equal(frees,9);assert.equal(scene.children.length,0);
  }else{assert(!room.root.userData.roomCafe);room.dispose()}
 }
 for(const [id,theme,items,chairs] of [['rukza','bookcase',96,0],['khotwa','learning',12,4],['skills','workbench',8,4],['process','workbench',8,4]]){
  const scene=new T.Scene(),room=createInteriorScene(scene,id);
  const meshes=room.root.children.filter(o=>o.isInstancedMesh&&o.name.startsWith('AMK original room props /'));
  const label=room.root.children.find(o=>o.name==='AMK original '+theme+' printed faces');
  assert(meshes.length>0&&meshes.length<=12);assert(label&&label.geometry.index.count===items*6&&label.material.map);
  assert.equal(room.root.userData.roomProps,theme);assert.equal(room.root.userData.roomPropItems,items);assert.equal(room.root.userData.roomPropChairs,chairs);
  assert.equal(room.root.userData.roomPropAtlas,'ready');
  let disposed=0;label.geometry.addEventListener('dispose',()=>disposed++);label.material.map.addEventListener('dispose',()=>disposed++);meshes[0].addEventListener('dispose',()=>disposed++);
  if(id==='khotwa'){
   const desk=room.root.getObjectByName('AMK original Khotwa learning desk');assert(desk&&desk.children.length===4);
   assert.equal(room.root.userData.roomKhotwa,'learning-desk-v1');assert.equal(room.root.userData.roomKhotwaLogo,'text');
   let frees=0;for(const mesh of desk.children){mesh.geometry.addEventListener('dispose',()=>frees++);mesh.material.addEventListener('dispose',()=>frees++)}
   desk.getObjectByName('Khotwa practice labels / fictional only').material.map.addEventListener('dispose',()=>frees++);
   room.dispose();assert.equal(frees,9);
  }else if(id==='rukza'){
   const desk=room.root.getObjectByName('AMK original Rukza study desk');assert(desk&&desk.children.length===4);
   assert.equal(room.root.userData.roomRukza,'study-desk-v1');assert.equal(room.root.userData.roomRukzaScreen,'ready');
   const lamp=room.root.children.find(o=>o.isMesh&&o.geometry.type==='CylinderGeometry'&&o.material.emissiveIntensity===.75);assert(lamp);assert.equal(room.toggleLight(),false);assert.equal(lamp.material.emissiveIntensity,0);assert.equal(room.toggleLight(),true);assert.equal(lamp.material.emissiveIntensity,.75);
   let frees=0;for(const mesh of desk.children){mesh.geometry.addEventListener('dispose',()=>frees++);mesh.material.addEventListener('dispose',()=>frees++)}
   desk.getObjectByName('Rukza illustrative focus labels').material.map.addEventListener('dispose',()=>frees++);
   room.dispose();assert.equal(frees,9);
  }else{assert(!room.root.userData.roomKhotwa&&!room.root.userData.roomRukza);room.dispose()}
  assert.equal(disposed,3);assert.equal(scene.children.length,0);
 }
 // The new reception is attached only to the contact room. Verify resource
 // disposal via actual Three objects, like the other project desks.
 {
  const scene=new T.Scene(),room=createInteriorScene(scene,'contact');
  const desk=room.root.getObjectByName('AMK original contact reception');
  assert(desk&&desk.children.length===5&&room.root.userData.roomContactDesk==='reception-v1'&&room.root.userData.roomContactDeskScreen==='ready');
  assert.equal(room.root.userData.roomContactDeskTriangles,2988);assert.equal(room.root.userData.roomContactDeskBatches,5);
  let freed=0;for(const mesh of desk.children){mesh.geometry.addEventListener('dispose',()=>freed++);mesh.material.addEventListener('dispose',()=>freed++)}
  desk.getObjectByName('Contact reception labels').material.map.addEventListener('dispose',()=>freed++);
  room.dispose();assert.equal(freed,11);assert.equal(scene.children.length,0);
 }
 console.log('PASS all four original home palettes, bounded furniture and existing non-home rooms');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
