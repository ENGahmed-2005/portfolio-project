const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-pbr-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityFacadePbr.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {cafeBrickMask,facadePbrPixels,makeFacadePbr,projectStoneUV,setFacadePbr}=require(path.join(dir,'cityFacadePbr.js'));
 for(let row=0;row<5;row++){
  const y=row*51.2,offset=row%2?24:0;
  assert.equal(cafeBrickMask(offset,y+25),0);assert.equal(cafeBrickMask(offset+24,y+25),1);assert.equal(cafeBrickMask(offset+24,y+.7),0);
 }
 const a=facadePbrPixels('cafe'),s=facadePbrPixels('stone');assert.deepEqual([a.w,a.h,s.w,s.h],[512,128,128,128]);
 for(const v of [a,s]){assert.deepEqual(v,facadePbrPixels(v===a?'cafe':'stone'));assert.equal(v.normal.length,v.w*v.h*4);assert.equal(v.roughness.length,v.normal.length);for(let i=0;i<v.normal.length;i+=4){assert.equal(v.normal[i+3],255);assert(v.normal[i+2]>200);const x=(v.normal[i]-127.5)/127.5,y=(v.normal[i+1]-127.5)/127.5,z=(v.normal[i+2]-127.5)/127.5;assert(Math.abs(Math.hypot(x,y,z)-1)<.015)}}
 const avg=(v,x0,x1)=>{let t=0,n=0;for(let y=0;y<v.h;y++)for(let x=x0;x<x1;x++){t+=v.roughness[(y*v.w+x)*4+1]/255;n++}return t/n};
 assert(avg(a,0,384)>.80);assert(avg(a,384,512)<.31);assert(avg(s,0,128)>.86);
 for(let y=0;y<128;y++)for(let x=384;x<512;x++)assert.deepEqual([...a.normal.slice((y*a.w+x)*4,(y*a.w+x)*4+4)],[128,128,255,255]);
 const geo=new T.BoxGeometry(1,2,3),p=geo.attributes.position.array.slice(),n=geo.attributes.normal.array.slice();projectStoneUV(geo);assert.deepEqual(geo.attributes.position.array,p);assert.deepEqual(geo.attributes.normal.array,n);assert(geo.attributes.uv.array.every(Number.isFinite));assert(geo.attributes.uv.array.some(x=>Math.abs(x)>1));
 const maps=makeFacadePbr('cafe'),mat=new T.MeshStandardMaterial({roughness:.63});setFacadePbr(mat,maps,.63,.8);assert.equal(mat.normalMap,maps.normal);assert.equal(mat.roughnessMap,maps.roughness);assert.equal(mat.roughness,1);assert.equal(maps.normal.colorSpace,T.NoColorSpace);assert.equal(maps.normal.flipY,false);setFacadePbr(mat,null,.63,.8);assert.equal(mat.normalMap,null);assert.equal(mat.roughnessMap,null);assert.equal(mat.roughness,.63);setFacadePbr(mat,maps,.63,.8);assert.equal(mat.roughnessMap,maps.roughness);
 geo.dispose();mat.dispose();maps.normal.dispose();maps.roughness.dispose();
 console.log('Original PBR masks, deterministic linear normal/roughness, brick vs windows, stone UV and HD→Lite→HD reuse passed. Four textures total',a.normal.length*2+s.normal.length*2,'bytes');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
