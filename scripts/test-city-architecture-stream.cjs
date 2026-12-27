const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),{execFileSync}=require('child_process');
const root=process.cwd(),T=require(root+'/node_modules/three'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-arch-bench-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityGazaArchitecture.ts','src/lib/city.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const city=require(path.join(dir,'lib/city.js')),store=require(path.join(dir,'lib/cityStorefront.js')),arch=require(path.join(dir,'components/cityGazaArchitecture.js'));
 const buildings=city.secondaryBuildings.filter(p=>!p.showcase&&!(p.x===15&&p.z===67)&&!(p.x===35&&p.z===65));
 const protectedPoints=[city.spawn,...city.fragments,...city.crates,...city.places.map(p=>({x:p.bay[0],z:p.bay[1]})),...city.sceneryStops,{x:98,z:154,radius:16}];
 const storefronts=new Map(buildings.flatMap(p=>{const v=store.describeStorefront(p,city.bridges,city.crossStreets,protectedPoints);return v.upgrade?[[p,{face:v.face,width:v.width}]]:[]}));
 function digest(result){
  const info={stats:result.stats,meshes:[],textures:[]};
  const hash=a=>crypto.createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
  for(const tile of result.tiles)for(const m of tile.children){
    const g=m.geometry,attrs={};for(const k of Object.keys(g.attributes).sort()){const a=g.attributes[k];attrs[k]=hash(a.array)}
    const bb=g.boundingBox;const bs=g.boundingSphere;
    info.meshes.push({tile:tile.name,name:m.name,attrs,index:g.index?hash(g.index.array):null,box:bb?[bb.min.toArray(),bb.max.toArray()]:null,sphere:bs?[bs.center.toArray(),bs.radius]:null,visible:m.visible,cast:m.castShadow,receive:m.receiveShadow,count:m.isInstancedMesh?m.count:null,instanceMatrix:m.isInstancedMesh?hash(m.instanceMatrix.array):null,instanceColor:m.instanceColor?hash(m.instanceColor.array):null})
  }
  for(const t of result.textures)info.textures.push({data:hash(t.image.data),width:t.image.width,height:t.image.height,cs:t.colorSpace});
  return info
 }
 function dispose(result){const gs=new Set(),ms=new Set();result.group.traverse(o=>{if(o.isMesh){gs.add(o.geometry);ms.add(o.material)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());result.textures.forEach(t=>t.dispose())}
 // Golden digests independently captured from exact V241 and compared
 // against the streamed implementation in alternating same-process runs.
 const expected={lite:"250155cad9b23e7f5d15ce135366e8f353a62d5f3f498582b301063d892479f4",hd:"9f50e264c06045e7cc44b6a01ef62be6ae56d2f2bc4d4b3ed64e1d8acb17b713"};
 for(const quality of [false,true]){
  const result=arch.addGazaArchitecture(new T.Scene(),buildings,{quality,storefronts});
  const data=digest(result),hash=crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
  assert.equal(hash,expected[quality?"hd":"lite"]);
  assert.equal(data.stats.buildings,132);assert.equal(data.stats.windowsCount,quality?7406:5118);assert.equal(data.stats.faces,quality?258646:183110);
  dispose(result);console.log(quality?"HD":"Lite",hash);
 }
 console.log("PASS exact architecture attribute/index/instance hashes, bounds, texture bytes and stats vs V241");
}finally{fs.rmSync(dir,{recursive:true,force:true})}
