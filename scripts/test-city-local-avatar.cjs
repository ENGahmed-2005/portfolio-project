const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const T=require('three'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-local-avatar-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityLocalAvatar.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {createLocalAvatar,createLocalResident}=require(path.join(dir,'cityLocalAvatar.js'));
 const {root,arms,legs}=createLocalAvatar();assert.equal(arms.length,2);assert.equal(legs.length,2);
 assert.deepEqual(arms.map(a=>a.position.toArray()),[[-.39,1.43,0],[.39,1.43,0]]);
 assert.deepEqual(legs.map(a=>a.position.toArray()),[[-.18,.77,0],[.18,.77,0]]);
 const bounds=new T.Box3().setFromObject(root);
 assert(bounds.min.x>=-.49&&bounds.max.x<=.49&&bounds.min.y>=0&&bounds.min.y<=.02&&bounds.max.y<=2.1&&bounds.max.y>=2&&bounds.min.z>=-.25&&bounds.max.z<=.27,bounds);
 let triangles=0,meshes=0;root.traverse(o=>{if(o.isMesh){meshes++;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;assert.equal(p.count,n.count);assert.equal(p.count,u.count);assert.equal(p.count%3,0);triangles+=p.count/3;for(let i=0;i<p.count;i++)assert([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)].every(Number.isFinite))}});
 assert(triangles<5500&&meshes<30,{triangles,meshes});
 // Existing two-phase swing remains within the same broad walking envelope.
 for(const value of [-.48,0,.48]){arms[0].rotation.x=-value*.75;arms[1].rotation.x=value*.75;legs[0].rotation.x=value;legs[1].rotation.x=-value;const b=new T.Box3().setFromObject(root,true);console.log(value,b.min.toArray(),b.max.toArray());assert(b.min.x>=-.49&&b.max.x<=.49&&b.max.y<=2.1&&b.min.y>=-.08&&b.max.z<=.57&&b.min.z>=-.57,b)}
 const a=createLocalResident(root),b=createLocalResident(root);a.reset();b.reset();
 const meshesOf=r=>{const all=[];r.traverse(o=>{if(o.isMesh)all.push(o)});return all};
 const originals=meshesOf(root),first=meshesOf(a.root),second=meshesOf(b.root);
 assert.equal(first.length,meshes);assert.equal(second.length,meshes);
 a.tint("#8d8f75");b.tint("#ba8e66");
 for(let i=0;i<meshes;i++){assert.equal(first[i].geometry,originals[i].geometry);assert.equal(second[i].geometry,originals[i].geometry);assert.notEqual(first[i].material,second[i].material);assert.notEqual(first[i].material,originals[i].material);assert.equal(first[i].castShadow,false)}
 const shirt=first.find(m=>m.material.name==="local-clothing-0");assert.equal(shirt.material.color.getHexString(),"8d8f75");
 a.animate(.4,1.18);assert.notEqual(a.root.getObjectByName("left-leg").rotation.x,0);assert.equal(Math.abs(b.root.getObjectByName("left-leg").rotation.x),0);
 a.animate(0,0);assert.equal(Math.abs(a.root.getObjectByName("left-leg").rotation.x),0);
 console.log("PASS two shared-geometry slots with isolated dyed coats, bounded scale and independent movement");
 console.log({triangles,meshes,min:bounds.min.toArray(),max:bounds.max.toArray()},'PASS actual local mesh bounds, normals, unchanged joints and swing envelope')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
