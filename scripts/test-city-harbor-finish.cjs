const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),T=require('three'),ts=require('typescript');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-harbor-finish-'));
try{
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 for(const d of ['lib','components'])fs.mkdirSync(path.join(dir,d));
 for(const f of ['lib/cityHarborFinish','components/cityHarborWalk']){
  fs.writeFileSync(path.join(dir,f+'.js'),ts.transpileModule(fs.readFileSync('src/'+f+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
 }
 const {harborFinishSample,makeHarborFinishTile,HARBOR_TILE_SIZE}=require(path.join(dir,'lib/cityHarborFinish.js'));
 for(const k of ['limestone','cedar']){
  const t=makeHarborFinishTile(k);assert.equal(t.length,128*128*4);assert.deepEqual(t,makeHarborFinishTile(k));
  let min=255,max=0,absU=0,absV=0;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4,c=t[i];assert.equal(t[i+1],c);assert.equal(t[i+2],c);assert.equal(t[i+3],255);min=Math.min(min,c);max=Math.max(max,c);absU+=Math.abs(c-t[(y*128+(x+1)%128)*4]);absV+=Math.abs(c-t[(((y+1)%128)*128+x)*4]);}
  assert(max-min>35);if(k==='cedar')assert(absU>absV*1.4,[absU,absV]);
  for(const v of [.03,.2,.81])for(const u of [.05,.41,.93])assert.equal(harborFinishSample(k,u,v),harborFinishSample(k,u+1,v+1));
 }
 // Mock only 2D sign canvas; inspect actual merged geometry and textures.
 global.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 const {addCityHarborWalk}=require(path.join(dir,'components/cityHarborWalk.js'));
 for(const quality of [false,true]){
  const scene=new T.Scene(),h=addCityHarborWalk(scene,{quality});
  assert.equal(h.stats.benchCount,7);assert.equal(h.stats.benchSlats,42);assert.equal(h.stats.drawCalls,6);assert.equal(h.textures.length,3);assert(h.stats.faces<16000,h.stats.faces);
  for(const name of ['stone','bench']){const mesh=h.group.getObjectByName('harbor / '+name);assert(mesh&&mesh.material.map);assert(mesh.material.map.isDataTexture);assert.equal(mesh.material.map.image.width,128);const g=mesh.geometry;for(const key of ['position','normal','uv','color'])assert([...g.attributes[key].array].every(Number.isFinite));g.computeBoundingBox();if(name==='bench'){assert(g.boundingBox.max.x<-125.26);assert(g.boundingBox.min.y>=.714);assert(g.boundingBox.max.y<=1.22)}}
  console.log(quality?'HD':'Lite',h.stats,'local deterministic wood/stone tiles, bench bounds and batches');
  h.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});h.textures.forEach(t=>t.dispose());
 }
}finally{fs.rmSync(dir,{recursive:true,force:true})}
