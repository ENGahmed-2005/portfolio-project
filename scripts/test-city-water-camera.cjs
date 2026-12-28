const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-water-camera-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityWaterCamera.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {waterCameraDistance,waterCameraResponse,waterFrameFits,waterFrameGuard}=require(path.join(dir,'cityWaterCamera.js'));
 assert.equal(waterCameraDistance(10.8,1.6,false),10.8);assert.equal(waterCameraDistance(4.9,1.6,false),4.9);
 assert(waterCameraDistance(4.9,.46,false)>waterCameraDistance(4.9,1.6,false));assert(waterCameraDistance(4.9,.46,false)>waterCameraDistance(4.9,.46,true));
 assert.equal(waterCameraDistance(15,.46,false),15);assert(Number.isFinite(waterCameraDistance(NaN,NaN,false,NaN)));
 assert(waterCameraResponse(150).camera>waterCameraResponse(16).camera);assert(waterCameraResponse(150).look>waterCameraResponse(150).camera);assert(waterCameraResponse(10000).camera<1);assert.equal(waterCameraResponse(0).camera,0);
 const safe={minX:-.7,maxX:.8,minY:-.6,maxY:.6,minZ:.1,maxZ:.8};
 assert(waterFrameFits(safe));assert.equal(waterFrameGuard(safe,.8,.3,8),'smooth');assert.equal(waterFrameGuard(safe,3,.3,8),'snap-lag');assert.equal(waterFrameGuard(safe,.2,1.4,8),'snap-lag');
 for(const v of [{maxX:1.01},{minY:-1.01},{minZ:-1.1},{maxZ:1.1},{maxX:NaN}])assert.equal(waterFrameGuard({...safe,...v},0,0,8),'snap-frame');
 console.log('Aspect-adaptive boat/swim camera distance, actual frame bounds predicate and lag guard passed');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
