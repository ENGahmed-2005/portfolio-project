const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-wall-service-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityWallServiceScene.ts','src/lib/cityWallServiceData.ts','src/lib/city.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const city=require(path.join(dir,'lib/city.js')),data=require(path.join(dir,'lib/cityWallServiceData.js')),visual=require(path.join(dir,'components/cityWallServiceScene.js'));
 const regular=city.secondaryBuildings.filter(p=>!p.showcase&&!(p.x===15&&p.z===67)&&!(p.x===35&&p.z===65));
 const units=data.planWallServiceUnits(regular,city.bridges,city.crossStreets);assert.equal(units.length,32);assert(units.some(p=>p.building.x===59&&p.building.z===-92));assert.deepEqual(units,data.planWallServiceUnits(regular,city.bridges,city.crossStreets));
 const byCell=new Map();for(const p of units){
  assert(!p.building.damaged&&!p.building.showcase&&p.building.district!=='memory');
  const b=p.building,levels=Math.max(1,Math.round(b.h/2.65)),floor=b.h/levels,span=p.face<2?b.w:b.d;
  const balcony=levels>=2&&span>=6&&(p.face===1||p.face===3&&p.index%3===0)?(levels>2?1+p.index%(levels-1):1):-1;
  assert(p.level>=1&&p.level<levels&&p.level!==balcony);
  assert(p.y-.34>=2.2&&p.y+p.unitHeight/2+.02<.115+floor*(p.level+.58)-Math.min(1.38,floor*.51)/2);
  const offset=(p.face%2?1:-1)*(p.face<2?b.d:b.w)/2;const lateral=p.face<2?p.x-b.x:p.z-b.z;
  // Even a legacy shallow AC housing on this face cannot overlap our unit.
  if(span>5&&Math.abs(p.y-2.83)<.52)assert(Math.abs(lateral+span*.18)>=.80,[p,lateral]);
  if(p.face<2){assert.equal(p.z,b.z+offset);assert(Math.abs(p.x-b.x)+.62<b.w/2)}else{assert.equal(p.x,b.x+offset);assert(Math.abs(p.z-b.z)+.62<b.d/2)}
  byCell.set(p.cell,(byCell.get(p.cell)||0)+1);
 }
 assert([...byCell.values()].every(v=>v<=4));
 const pixels=data.wallServiceFacePixels(),pixels2=data.wallServiceFacePixels();assert.deepEqual(pixels.data,pixels2.data);assert.equal(pixels.data.length,128*64*4);
 const sample=(x,y)=>pixels.data[(y*128+x)*4];assert(sample(33,32)<sample(65,32));assert(sample(80,28)<sample(80,30));assert(pixels.data.every((v,i)=>i%4!==3||v===255));
 const tiles=[...byCell].map(([key])=>{const g=new T.Group();g.name='architecture tile / '+key;return g});const result=visual.addWallServiceDetails(tiles,regular,city.bridges,city.crossStreets);
 assert.equal(result.count,units.length);assert.equal(result.batches,tiles.length*2);assert.equal(result.triangles,units.length*122);assert.equal(result.visibleCount(),units.length);tiles[0].visible=false;assert.equal(result.visibleCount(),units.length-byCell.get(tiles[0].name.split(' / ')[1]));
 for(const tile of tiles)for(const m of tile.children){const g=m.geometry;g.computeBoundingBox();assert(g.boundingBox.min.y>=2.2&&g.boundingBox.max.y<20);for(const key of ['position','normal','uv'])assert(g.attributes[key].array.every(Number.isFinite));assert(!m.castShadow&&m.receiveShadow);}
 console.log('PASS original bounded',result.count,'condenser details',result.triangles,'triangles',result.batches,'cell batches; no below-head props; atlas',crypto.createHash('sha256').update(pixels.data).digest('hex'));
}finally{fs.rmSync(dir,{recursive:true,force:true})}
