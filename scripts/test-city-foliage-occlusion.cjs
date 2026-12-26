const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-foliage-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityFoliageOcclusion.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {foliageBlocksLine:f}=require(path.join(dir,'cityFoliageOcclusion.js')),box={min:{x:2,y:1,z:2},max:{x:5,y:4,z:5}};
 assert(f({x:0,y:2,z:3},{x:7,y:2,z:3},box));
 assert(f({x:3,y:2,z:3},{x:7,y:2,z:3},box));
 assert(!f({x:0,y:0,z:3},{x:7,y:0,z:3},box));
 assert(!f({x:0,y:2,z:0},{x:7,y:2,z:0},box));
 assert(!f({x:0,y:2,z:3},{x:1,y:2,z:3},box));
 assert(!f({x:-20,y:2,z:3},{x:7,y:2,z:3},box));
 assert(!f({x:0,y:2,z:1.76},{x:7,y:2,z:1.76},box,false));
 assert(f({x:0,y:2,z:1.76},{x:7,y:2,z:1.76},box,true));
 assert(!f({x:NaN,y:0,z:0},{x:7,y:2,z:3},box));
 console.log('Foliage line intersection, behind-subject rejection, distance, height and hysteresis passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
