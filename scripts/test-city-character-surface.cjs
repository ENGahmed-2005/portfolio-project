const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-character-surface-'));
try {
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityCharacterSurface.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {makeSkinMicroNormal,tintResidentWardrobe,createCharacterSurface}=require(path.join(dir,'cityCharacterSurface.js'));
 const data=makeSkinMicroNormal(),other=makeSkinMicroNormal();assert.equal(data.length,256*256*4);assert.deepEqual(data,other);
 let variation=0;for(let i=0;i<data.length;i+=4){assert(data[i]>=105&&data[i]<=150&&data[i+1]>=105&&data[i+1]<=150&&data[i+2]>=252&&data[i+3]===255);variation+=Math.abs(data[i]-128)}assert(variation>1000);
 const pixels=new Uint8ClampedArray(64*64*4).fill(116),out=tintResidentWardrobe(pixels,64,64,[70,130,90]);
 let changed=0,unchanged=0;
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
 const i=(y*64+x)*4,u=(x+.5)/64,v=(y+.5)/64,mask=(u<.356&&v>.318)||(u>.713&&v>.196);
 if(mask){assert.deepEqual(Array.from(out.slice(i,i+4)),[70,130,90,116]);changed++}
 else {assert.deepEqual(Array.from(out.slice(i,i+4)),[116,116,116,116]);unchanged++}
 }assert(changed>0&&unchanged>changed);assert(pixels.every(v=>v===116));
 const surface=createCharacterSurface(),root=new T.Group(),locks=new T.MeshStandardMaterial(),skin=new T.MeshStandardMaterial({roughness:.61}),cloth=new T.MeshStandardMaterial({roughness:.82,normalMap:new T.Texture()});locks.name="Original layered dark hair";skin.name="AMK sculpt skin";cloth.name="CC0 navy collared shirt and jeans";
 root.add(new T.Mesh(new T.BoxGeometry(),skin),new T.Mesh(new T.BoxGeometry(),cloth),new T.Mesh(new T.BoxGeometry(),locks));
 surface.apply(root,false);assert.equal(surface.stats().skin,false);assert.deepEqual(locks.color.toArray(),[.031,.021,.015]);
 surface.apply(root,true);assert.equal(surface.stats().skin,true);assert.equal(skin.normalMap.image.width,256);assert.equal(cloth.normalScale.x,.76);
 surface.apply(root,false);assert.equal(skin.normalMap,null);assert.equal(cloth.normalScale.x,.5);
 surface.apply(root,true);assert.equal(skin.normalMap.image.width,256);surface.dispose();
 console.log('PASS deterministic bounded skin normal, exact shirt-only atlas, preserved denim, reversible HD material and no Lite allocation');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
