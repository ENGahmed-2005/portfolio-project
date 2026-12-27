const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-room-contact-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityRoomContact.ts','--rootDir','src','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {roomContactPlan,roomContactPixels,roomContactOpacity}=require(path.join(dir,'lib/cityRoomContact.js'));
 for(const [layout,count] of [['home',21],['library',5],['school',37],['studio',37],['workshop',37],['shop',5],['contact',5],['gallery',5],['cafe',5]]){
  const p=roomContactPlan(layout);assert.deepEqual(p,roomContactPlan(layout));assert.equal(p.length,count);
  for(const d of p){assert(Math.abs(d.x)+d.width/2<7.85);assert(Math.abs(d.z)+d.depth/2<9.85);assert(d.width>0&&d.depth>0);assert(roomContactOpacity(d.kind,true)>roomContactOpacity(d.kind,false))}
 }
 const a=roomContactPixels(),b=roomContactPixels();assert.deepEqual(a,b);assert.equal(a.length,64*64*4);
 for(let x=0;x<64;x++){assert.equal(a[x*4+3],0);assert.equal(a[((63*64+x)*4)+3],0);assert.equal(a[x*64*4+3],0);assert.equal(a[(x*64+63)*4+3],0)}
 assert(a[(32*64+32)*4+3]>=220);assert(a[(32*64+8)*4+3]<a[(32*64+24)*4+3]);
 assert.throws(()=>roomContactPixels(1024));console.log('PASS bounded original contact shading, smooth alpha, light states and unchanged floor footprint');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
