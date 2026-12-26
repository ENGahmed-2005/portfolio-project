const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const T=require('three'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-local-avatar-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityLocalAvatar.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {createLocalAvatar,createLocalResident}=require(path.join(dir,'cityLocalAvatar.js'));
 const {root,arms,legs}=createLocalAvatar();assert.equal(arms.length,2);assert.equal(legs.length,2);
 // Anatomical pivots deliberately revised by the earlier portrait/local-rig work.
 // Match the current design contract already verified in test-city-litestyle-avatar.
 assert.deepEqual(arms.map(a=>a.position.toArray()),[[-.36*.78,1.43,0],[.36*.78,1.43,0]]);
 assert.deepEqual(legs.map(a=>a.position.toArray()),[[-.17*.77,.77,0],[.17*.77,.77,0]]);
 const bounds=new T.Box3().setFromObject(root);
 assert(bounds.min.x>=-.49&&bounds.max.x<=.49&&bounds.min.y>=0&&bounds.min.y<=.02&&bounds.max.y<=2.12&&bounds.max.y>=1.75&&bounds.min.z>=-.25&&bounds.max.z<=.27,bounds);
 let triangles=0,meshes=0;root.traverse(o=>{if(o.isMesh){meshes++;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;assert.equal(p.count,n.count);assert.equal(p.count,u.count);assert.equal(p.count%3,0);triangles+=p.count/3;for(let i=0;i<p.count;i++)assert([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)].every(Number.isFinite))}});
 assert(triangles<=14000&&meshes<=35,{triangles,meshes});
 // Existing two-phase swing remains within the same broad walking envelope.
 for(const value of [-.48,0,.48]){arms[0].rotation.x=-value*.75;arms[1].rotation.x=value*.75;legs[0].rotation.x=value;legs[1].rotation.x=-value;const b=new T.Box3().setFromObject(root,true);console.log(value,b.min.toArray(),b.max.toArray());assert(b.min.x>=-.49&&b.max.x<=.49&&b.max.y<=2.12&&b.min.y>=-.10&&b.max.z<=.67&&b.min.z>=-.67,b)}
 const a=createLocalResident(root),b=createLocalResident(root);a.reset();b.reset();
 // The approved generic resident has its own head (no player portrait),
 // while the unchanged body continues to share geometry, not materials.
 for(const resident of [a,b]){assert(!resident.root.getObjectByName('amk-portrait-head'));assert(resident.root.getObjectByName('local-generic-head'))}
 const bodyMeshes=r=>{const all=[];r.traverse(o=>{if(!o.isMesh)return;for(let parent=o;parent&&parent!==r;parent=parent.parent){if(parent.name==='amk-portrait-head'||parent.name==='local-generic-head')return}all.push(o)});return all};
 const originals=bodyMeshes(root),first=bodyMeshes(a.root),second=bodyMeshes(b.root);assert(originals.length>10);
 assert.equal(first.length,originals.length);assert.equal(second.length,originals.length);
 a.tint("#8d8f75");b.tint("#ba8e66");
 for(let i=0;i<originals.length;i++){assert.equal(first[i].geometry,originals[i].geometry);assert.equal(second[i].geometry,originals[i].geometry);assert.notEqual(first[i].material,second[i].material);assert.notEqual(first[i].material,originals[i].material);assert.equal(first[i].castShadow,false)}
 const shirt=first.find(m=>m.material.name==="local-clothing-0");assert.equal(shirt.material.color.getHexString(),"8d8f75");
 a.animate(.4,1.18);assert.notEqual(a.root.getObjectByName("left-leg").rotation.x,0);assert.equal(Math.abs(b.root.getObjectByName("left-leg").rotation.x),0);
 a.animate(0,0);assert.equal(Math.abs(a.root.getObjectByName("left-leg").rotation.x),0);
 console.log("PASS two shared-geometry slots with isolated dyed coats, bounded scale and independent movement");
 console.log({triangles,meshes,min:bounds.min.toArray(),max:bounds.max.toArray()},'PASS actual local mesh bounds, normals, unchanged joints and swing envelope')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
