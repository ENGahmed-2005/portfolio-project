const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-local-clothes-'));
try {
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityLocalAvatar.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {createLocalAvatar,createLocalResident}=require(path.join(dir,'cityLocalAvatar.js'));
 const {root,arms,legs,elbows,knees}=createLocalAvatar();const near=(a,b)=>assert(Math.abs(a-b)<1e-9);
 for(let i=0;i<2;i++){
  near(arms[i].position.x,(i?1:-1)*.36*.78);near(arms[i].position.y,1.43);near(legs[i].position.x,(i?1:-1)*.17*.77);near(legs[i].position.y,.77);near(elbows[i].position.y,-.22);near(knees[i].position.y,-.34);
 }
 let triangles=0,meshes=0;
 root.traverse(o=>{if(o.isMesh){meshes++;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;assert.equal(p.count,n.count);assert.equal(p.count,u.count);assert.equal(p.count%3,0);triangles+=p.count/3;for(let i=0;i<p.count;i++)assert([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)].every(Number.isFinite))}});
 const neutral=new T.Box3().setFromObject(root,true);assert(neutral.min.y>=0&&neutral.min.y<.02&&neutral.max.y<=2.12);assert(neutral.min.x>=-.49&&neutral.max.x<=.49);
 for(const swing of [-.52,0,.52]){
  for(let i=0;i<2;i++){const p=i?swing:-swing;arms[i].rotation.x=-p*.75;legs[i].rotation.x=p;elbows[i].rotation.x=.15+Math.max(0,-p)*.55;knees[i].rotation.x=-Math.max(0,-p)*.92}
  const b=new T.Box3().setFromObject(root,true);assert(b.min.x>=-.49&&b.max.x<=.49&&b.min.y>=-.1&&b.max.y<=2.12&&b.min.z>=-.67&&b.max.z<=.67,JSON.stringify(b));
 }
 const resident=createLocalResident(root);assert(!resident.root.getObjectByName('amk-portrait-head')&&resident.root.getObjectByName('local-generic-head'));resident.tint('#8d8f75');resident.reset();resident.animate(.4,1.18);assert.notEqual(resident.root.getObjectByName('left-leg').rotation.x,0);
 console.log({triangles,meshes,min:neutral.min.toArray(),max:neutral.max.toArray()},'finite mesh, unchanged joints, gait envelope, separate generic resident passed')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
