const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const T=require('three'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-local-avatar-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityLocalAvatar.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {createLocalAvatar}=require(path.join(dir,'cityLocalAvatar.js'));
 const {root,arms,legs}=createLocalAvatar();assert.equal(arms.length,2);assert.equal(legs.length,2);
 assert.deepEqual(arms.map(a=>a.position.toArray()),[[-.39,1.43,0],[.39,1.43,0]]);
 assert.deepEqual(legs.map(a=>a.position.toArray()),[[-.18,.77,0],[.18,.77,0]]);
 const bounds=new T.Box3().setFromObject(root);
 assert(bounds.min.x>=-.49&&bounds.max.x<=.49&&bounds.min.y>=0&&bounds.min.y<=.02&&bounds.max.y<=2.1&&bounds.max.y>=2&&bounds.min.z>=-.25&&bounds.max.z<=.27,bounds);
 let triangles=0,meshes=0;root.traverse(o=>{if(o.isMesh){meshes++;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;assert.equal(p.count,n.count);assert.equal(p.count,u.count);assert.equal(p.count%3,0);triangles+=p.count/3;for(let i=0;i<p.count;i++)assert([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)].every(Number.isFinite))}});
 assert(triangles<5500&&meshes<30,{triangles,meshes});
 // Existing two-phase swing remains within the same broad walking envelope.
 for(const value of [-.48,0,.48]){arms[0].rotation.x=-value*.75;arms[1].rotation.x=value*.75;legs[0].rotation.x=value;legs[1].rotation.x=-value;const b=new T.Box3().setFromObject(root,true);console.log(value,b.min.toArray(),b.max.toArray());assert(b.min.x>=-.49&&b.max.x<=.49&&b.max.y<=2.1&&b.min.y>=-.08&&b.max.z<=.57&&b.min.z>=-.57,b)}
 console.log({triangles,meshes,min:bounds.min.toArray(),max:bounds.max.toArray()},'PASS actual local mesh bounds, normals, unchanged joints and swing envelope')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
