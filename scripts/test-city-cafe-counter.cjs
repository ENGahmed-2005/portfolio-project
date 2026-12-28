const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-cafe-counter-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityCafeCounter.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {cafeCounterGeometry,CAFE_SCREEN}=require(path.join(dir,'cityCafeCounter.js'));
 const all=cafeCounterGeometry(),count=all.reduce((sum,x)=>sum+x.triangles,0);
 assert.equal(all.length,3); assert(count>1000&&count<8500,count);
 for(const b of all){
  const g=b.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;assert.equal(p.count,n.count);assert.equal(p.count,c.count);assert.equal(p.count%3,0);
  for(let i=0;i<p.count;i++)assert([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),c.getX(i),c.getY(i),c.getZ(i)].every(Number.isFinite));
  // Counter footprint: x±2.3 and z[-6.525,-5.075]; no collision update.
  const v=g.boundingBox;assert(v.min.x>=-2.3&&v.max.x<=2.3&&v.min.z>=-6.525&&v.max.z<=-5.075,JSON.stringify(v));assert(v.min.y>=0&&v.max.y<2.3);
  g.dispose();
 }
 assert(CAFE_SCREEN.x-CAFE_SCREEN.w/2>=-2.3&&CAFE_SCREEN.z<=-5.075&&CAFE_SCREEN.y+CAFE_SCREEN.h/2<2.3);
 console.log('Original café countertop',count,'triangles in 3 material batches, exact finite geometry and footprint bounds.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
