const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-stone-subdivision-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/citySubdividedStone.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {stoneControlCage,catmullClark,subdividedStoneGeometry}=require(path.join(dir,'citySubdividedStone.js'));
 for(const [w,h,d,bevel] of [[4.3,.46,1.2,.095],[4.3,.105,1.2,.025],[.7,.7,.7,.1]]){
  const orig=stoneControlCage(w,h,d,bevel);assert.equal(orig.faces.length,54);assert.equal(orig.vertices.length,56);const sub=catmullClark(orig);assert.equal(sub.faces.length,216);assert.equal(sub.vertices.length,218);const edges=new Map();for(const f of sub.faces)for(let i=0;i<4;i++){const a=f[i],b=f[(i+1)%4],k=[Math.min(a,b),Math.max(a,b)].join(':');edges.set(k,(edges.get(k)||0)+1)}assert([...edges.values()].every(n=>n===2));const g=subdividedStoneGeometry(w,h,d,bevel);assert.equal(g.attributes.position.count/3,432);const dims=g.boundingBox.getSize(new T.Vector3());for(let i=0;i<3;i++)assert(Math.abs(dims.toArray()[i]-[w,h,d][i])<1e-6);const pos=g.attributes.position,n=g.attributes.normal;let rounded=0;for(let i=0;i<pos.count;i++){const v=new T.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i)),normal=new T.Vector3(n.getX(i),n.getY(i),n.getZ(i));assert(Number.isFinite(normal.length())&&Math.abs(normal.length()-1)<1e-5);assert(v.dot(normal)>0);if(Math.abs(normal.x)>.1&&Math.abs(normal.y)>.1)rounded++;}assert(rounded>0);g.dispose();
 }
 console.log('True Catmull–Clark: 56 shared control vertices / 54 quads → 218 vertices / 216 quads. Manifold, exact bounds, smooth outward normals, 432 triangles per authored stone block.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
