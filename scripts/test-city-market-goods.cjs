const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),ts=require('typescript');
const {execFileSync}=require('node:child_process'),T=require('three'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-market-goods-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityCoastalMarket.ts','src/lib/cityMarketGoods.ts','src/lib/cityCoastalMarketData.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 // Canvas text is not under test: supply the API required by the existing
 // local sign and floor textures, and run the real geometry factory.
 global.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 const goods=require(path.join(dir,'lib/cityMarketGoods.js')),data=require(path.join(dir,'lib/cityCoastalMarketData.js')),market=require(path.join(dir,'components/cityCoastalMarket.js'));
 const a=goods.marketGoodsPixels(),b=goods.marketGoodsPixels();assert.deepEqual(a.rgba,b.rgba);assert.equal(a.rgba.length,131072);
 const pix=(x,y)=>Array.from(a.rgba.subarray((y*a.width+x)*4,(y*a.width+x)*4+4));
 const hashes=new Set();for(let tile=0;tile<8;tile++){
  const ox=(tile%4)*64,oy=Math.floor(tile/4)*64,bytes=[];
  const lo=goods.goodsTileUv(tile,0,0),hi=goods.goodsTileUv(tile,1,1);
  assert(lo[0]>ox/a.width&&hi[0]<(ox+64)/a.width&&lo[1]>oy/a.height&&hi[1]<(oy+64)/a.height);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const p=pix(x+ox,y+oy);assert.deepEqual(p,pix(ox+Math.max(8,Math.min(55,x)),oy+Math.max(8,Math.min(55,y))));
   if(tile===0)assert.deepEqual(p,[255,255,255,255]);
   assert.equal(p[3],255);bytes.push(...p);
  }hashes.add(crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex'));
 }assert.equal(hashes.size,8);
 const f=goods.foldedClothMesh();assert.equal(f.position.length/9,44);assert.equal(f.uv.length/2,f.position.length/3);
 for(let i=0;i<f.position.length;i+=9){const a=new T.Vector3().fromArray(f.position,i),b=new T.Vector3().fromArray(f.position,i+3),c=new T.Vector3().fromArray(f.position,i+6),n=b.clone().sub(a).cross(c.clone().sub(a)),centre=a.clone().add(b).add(c).multiplyScalar(1/3);
  assert(n.lengthSq()>.000001);assert(n.dot(centre)>0,[i,n.toArray(),centre.toArray()]);for(const p of [a,b,c])assert(p.toArray().every(v=>Number.isFinite(v)&&Math.abs(v)<=.5001));
 }
 const textile=data.marketStalls.find(s=>s.kind==='textile'),folds=goods.textileFolds(textile.x,textile.z),rolls=goods.textileRolls(textile.x-textile.w/2+.12,textile.z);
 assert.equal(folds.length,21);assert.equal(rolls.length,4);assert.equal(new Set(folds.map(f=>f.tile)).size,6);
 for(const f of folds){const rx=f.w/2+f.d*Math.abs(Math.sin(f.rotation))/2,rz=f.d/2+f.w*Math.abs(Math.sin(f.rotation))/2;
  assert(Math.abs(f.x-textile.x)+rx<textile.w/2-.05);assert(Math.abs(f.z-textile.z)+rz<textile.d/2-.05);assert(f.y-f.h/2>=1.03&&f.y+f.h/2<1.4);
 }
 for(const r of rolls){assert(Math.abs(r.x-textile.x)+r.length/2+.002<textile.w/2);assert(Math.abs(r.z-textile.z)+r.diameter/2<textile.d/2);assert(r.y-r.diameter/2>=1.515&&r.y+r.diameter/2<1.87)}
 const actual=market.addCityCoastalMarket(new T.Scene());assert(actual.stats.triangles>6543&&actual.stats.triangles<7500);assert.equal(actual.stats.batches,5);assert.equal(actual.stats.stalls,3);assert.equal(actual.textures.length,3);
 const gm=actual.group.children.find(m=>m.material.map===actual.textures[2]);assert(gm&&gm.material.map.image.data.length===a.rgba.length);
 const uv=gm.geometry.attributes.uv,tiles=new Set();
 for(let i=0;i<uv.count;i+=3){const t=Math.floor(uv.getX(i)*4)+4*Math.floor(uv.getY(i)*2);tiles.add(t);for(let j=i+1;j<i+3;j++)assert.equal(Math.floor(uv.getX(j)*4)+4*Math.floor(uv.getY(j)*2),t)}
 assert.equal(tiles.size,8);
 if(process.env.CITY_MARKET_BASELINE_SOURCE){
  const s=fs.readFileSync(process.env.CITY_MARKET_BASELINE_SOURCE,'utf8').replaceAll('@/lib/','../lib/'),file=path.join(dir,'components/baseline.js');fs.writeFileSync(file,ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
  const original=require(file).addCityCoastalMarket(new T.Scene());assert.equal(original.stats.triangles,6543);assert.equal(original.stats.batches,5);
  for(let i=0;i<5;i++)if(actual.group.children[i]!==gm){for(const k of ['position','normal','uv','color'])assert.deepEqual(actual.group.children[i].geometry.attributes[k].array,original.group.children[i].geometry.attributes[k].array,[i,k])}
 }
 console.log(actual.stats,'PASS original static stall meshes/colours, single goods atlas; 21 folds 4 rolls, all geometry within existing stall, outward normals, 8 padded tiles');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
