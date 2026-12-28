const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),ts=require('typescript'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-market-produce-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityCoastalMarket.ts','src/lib/cityCoastalMarketData.ts','src/lib/cityOliveMarketStock.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 global.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 const stock=require(path.join(dir,'lib/cityOliveMarketStock.js')),data=require(path.join(dir,'lib/cityCoastalMarketData.js')),market=require(path.join(dir,'components/cityCoastalMarket.js'));
 const stall=data.marketStalls.find(s=>s.kind==='produce'),fruit=new T.IcosahedronGeometry(.5,0),positions=fruit.attributes.position;
 const counts=new Set(),all=[];
 for(let i=0;i<4;i++){
  const x=stall.x+.20,z=stall.z-1.18+i*.76,a=stock.oliveCrateStock(x,z,i);assert.equal(a.length,16);assert.deepEqual(a,stock.oliveCrateStock(x,z,i));counts.add(a.map(v=>v.color).sort().join());all.push(...a);
  for(const v of a){
   const matrix=new T.Matrix4().compose(new T.Vector3(v.x,v.y,v.z),new T.Quaternion().setFromEuler(new T.Euler(v.rx,v.ry,v.rz)),new T.Vector3(v.w,v.h,v.d));
   for(let j=0;j<positions.count;j++){
    const p=new T.Vector3().fromBufferAttribute(positions,j).applyMatrix4(matrix);
    assert(Math.abs(p.x-x)<.36&&Math.abs(p.z-z)<.355&&p.y>1.165&&p.y<1.44,[i,p.toArray(),v]);
   }
  }
 }
 assert.equal(counts.size,4);assert.equal(all.length,64);const bottles=stock.oliveOilBottles(stall.x,stall.z);assert.equal(bottles.length,5);
 for(const v of bottles){assert(Math.abs(v.x-stall.x)+v.w*.4<stall.w/2-.04&&Math.abs(v.z-stall.z)+v.w*.4<stall.d/2-.07);assert(v.y>=1.04&&v.y+v.h<1.45);assert(v.x-(stall.x+.20)>.36+v.w*.4);}
 const leaf=stock.oliveLeafMesh();assert.equal(leaf.position.length/9,4);assert.equal(leaf.uv.length/2,leaf.position.length/3);
 for(let i=0;i<leaf.position.length;i+=9){const a=new T.Vector3().fromArray(leaf.position,i),b=new T.Vector3().fromArray(leaf.position,i+3),c=new T.Vector3().fromArray(leaf.position,i+6);assert(b.sub(a).cross(c.sub(a)).y>0);}
 const actual=market.addCityCoastalMarket(new T.Scene());assert.equal(actual.stats.produce,'olive-oil-v1');assert.equal(actual.stats.triangles,7423);assert.equal(actual.stats.batches,5);assert.equal(actual.textures.length,3);
 const hash=(array)=>crypto.createHash('sha256').update(Buffer.from(array.buffer,array.byteOffset,array.byteLength)).digest('hex');
 function digest(result,produceTriangles){
  const rows=[];for(const mesh of result.group.children){const g=mesh.geometry,goods=mesh.material.map===result.textures[2];const attrs={};
   for(const name of ['position','normal','uv','color']){const a=g.attributes[name];assert(a.array.every(Number.isFinite));attrs[name]=hash(goods?a.array.subarray(produceTriangles*3*a.itemSize):a.array)}
   rows.push({goods,attrs})
  }return crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');
 }
 const match=digest(actual,2012);
 if(process.env.CITY_PRODUCE_BASELINE_SOURCE){
  const s=fs.readFileSync(process.env.CITY_PRODUCE_BASELINE_SOURCE,'utf8'),file=path.join(dir,'components','baseline.js');fs.writeFileSync(file,ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
  const baseline=require(file).addCityCoastalMarket(new T.Scene());assert.equal(baseline.stats.triangles,7171);assert.equal(match,digest(baseline,1760));
 }
 // Golden is from exact V271 source, with only the original produce faces omitted.
 assert.equal(match,'6577eeb9ab6d25aa6fe32412d6394b508679b65d78692f7c9d6e4085fd7977fa');
 console.log('PASS bounded original 64 olive shapes, four palettes, five bottles; exact untouched market geometry and colours',match);
}finally{fs.rmSync(dir,{recursive:true,force:true})}
