const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-surface-'));
try {
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/citySurfaceGrain.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {surfaceSample,makeSurfaceTile,SURFACE_SIZE}=require(path.join(dir,'citySurfaceGrain.js'));
 for(const kind of ['asphalt','sand']){
  const tile=makeSurfaceTile(kind),another=makeSurfaceTile(kind);
  assert.equal(tile.length,SURFACE_SIZE*SURFACE_SIZE*4);assert.deepEqual(tile,another);
  let min=255,max=0,sum=0,seam=0,adj=0,n=0;
  for(let y=0;y<SURFACE_SIZE;y++)for(let x=0;x<SURFACE_SIZE;x++){
   const u=(x+.5)/SURFACE_SIZE,v=(y+.5)/SURFACE_SIZE,p=surfaceSample(kind,u,v);
   assert.deepEqual(p,surfaceSample(kind,u+1,v));assert.deepEqual(p,surfaceSample(kind,u,v-1));
   const i=(y*SURFACE_SIZE+x)*4;assert.equal(tile[i+3],255);
   if(kind==='sand')assert.equal(p[0],p[2]);
   min=Math.min(min,p[1]);max=Math.max(max,p[1]);sum+=p[1];n++;
   const delta=Math.abs(p[1]-tile[(y*SURFACE_SIZE+(x+1)%SURFACE_SIZE)*4+1]);
   if(x===SURFACE_SIZE-1)seam+=delta;else if(x===SURFACE_SIZE/2)adj+=delta;
  }
  assert(max-min>35);assert(min>= (kind==='sand'?155:43));assert(max<= (kind==='sand'?255:130));
  assert(Math.abs(seam-adj)/SURFACE_SIZE<8,'unexpected seam');
  const mean=sum/n;assert(kind==='sand'?mean>205&&mean<235:mean>75&&mean<90);
  console.log(kind,{bytes:tile.length,min,max,mean:mean.toFixed(2),seam:(seam/SURFACE_SIZE).toFixed(2),interior:(adj/SURFACE_SIZE).toFixed(2)});
 }
}finally{fs.rmSync(dir,{recursive:true,force:true})}
