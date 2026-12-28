const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),T=require('three'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-coping-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','src/lib/cityCanalCoping.ts','src/components/cityCanalCopingScene.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const city=require(path.join(dir,'lib/city.js')),d=require(path.join(dir,'lib/cityCanalCoping.js')),scene=new T.Scene(),result=require(path.join(dir,'components/cityCanalCopingScene.js')).addCityCanalCoping(scene,city.canals,city.bounds,city.bridges,city.coastalAvenueX);
 assert.equal(result.batches,3);assert.equal(result.segments,66);assert.equal(result.triangles,792);assert.equal(result.textures.length,1);
 const pixels=d.canalCopingPixels();assert.deepEqual(pixels,d.canalCopingPixels());
 assert.equal(pixels.length,256*64*4);assert(pixels[(10*256+50)*4]<pixels[(48*256+50)*4]-20);
 for(let i=0;i<city.canals.length;i++){
  const ch=city.canals[i],g=scene.children[i].geometry,a=g.attributes.position,valid=[];
  assert.equal(g.index.count,22*36);assert.equal(a.count,22*24);assert.equal(scene.children[i].material,scene.children[0].material);
  for(const e of [-1,1]){
   const seg=d.canalCopingSegments(ch,city.bounds,city.bridges,city.coastalAvenueX,e);
   assert.equal(seg.length,11);assert.equal(seg[0].x0,city.bounds.minX);assert.equal(seg.at(-1).x1,city.bounds.maxX);
   seg.forEach((s,j)=>{if(j>0)assert(s.x0>seg[j-1].x1);assert(s.x1>s.x0);valid.push({...s,z:ch.z+e*ch.width/2})});
  }
  // Check the actual rendered box mesh including its indices: each
  // stone section stays clear of every deck, not just its center point.
  for(let j=0;j<g.index.count;j+=3){
   const ids=[0,1,2].map(k=>g.index.getX(j+k)),xs=ids.map(k=>a.getX(k)),zs=ids.map(k=>a.getZ(k));
   const min=Math.min(...xs),max=Math.max(...xs),lo=Math.min(...zs),hi=Math.max(...zs);
   assert(valid.some(s=>min>=s.x0-.0001&&max<=s.x1+.0001&&lo>=s.z-.1151&&hi<=s.z+.1151));
   for(const x of city.bridges){const half=x===0?6:2.75;assert(max<=x-half||min>=x+half, {ch,x,min,max});}
   assert(ids.every(k=>a.getY(k)>=.11999&&a.getY(k)<=.24001));
  }
 }
 // Continuous curved road edge in generic case, bounded and merged overlaps.
 assert.deepEqual(d.canalCopingSegments({z:0,width:4},{minX:-5,maxX:8},[0,2],()=>0,1),[{x0:6.23,x1:8}]);
 console.log('PASS 66 segments, 60 physical bridge edge gaps, 792 actual triangles, 3 mesh batches, local deterministic texture; original volume bounds retained');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
