const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-city-storefront-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityStorefront.ts','src/lib/city.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 const {ordinaryStorefront,storeDisplayIndex,storeShutterIndex,storeTileRect,storeTileUv,describeStorefront,storefrontOpeningOverlap}=require(path.join(dir,'cityStorefront.js'));
 const {secondaryBuildings,bridges,crossStreets,sceneryStops,spawn,fragments,crates,places}=require(path.join(dir,'city.js'));
 function old(p,protectedPoints){
  let n=(Math.round(p.x*109)^Math.round(p.z*917)^37)>>>0;
  const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  function d(v,axes){let best=Infinity,target=v;for(const a of axes)if(Math.abs(v-a)<best){best=Math.abs(v-a);target=a;}return {distance:best,side:target<v?-1:1};}
  const xx=d(p.x,bridges),zz=d(p.z,crossStreets),alongX=zz.distance-p.d/2<xx.distance-p.w/2,side=alongX?zz.side:xx.side,span=alongX?p.w:p.d;
  const signKind=Math.floor(random()*6),gap=alongX?zz.distance-p.d/2-3.15:xx.distance-p.w/2-2.75,px=alongX?p.x:p.x+side*(p.w/2+1),pz=alongX?p.z+side*(p.d/2+1):p.z;
  const retail=span>=5&&p.h>=3.8&&gap<6.4&&!protectedPoints.some(q=>Math.abs(px-q.x)<2.4+(q.radius??3)&&Math.abs(pz-q.z)<2.4+(q.radius??3))&&random()<.36;
  const closed=retail&&random()<.27;
  return {retail,closed,signKind,alongX,side,random};
 }
 const protection=[spawn,...fragments,...crates,...places.map(p=>({x:p.bay[0],z:p.bay[1]})),...sceneryStops,{x:98,z:154,radius:16}];
 let stores=0,upgraded=0,open=0,closed=0;const kinds=new Set();
 for(const p of secondaryBuildings.filter(p=>!p.showcase&&!p.damaged&&!(p.x===15&&p.z===67)&&!(p.x===35&&p.z===65))){
  const a=old(p,protection),b=describeStorefront(p,bridges,crossStreets,protection);
  for(const k of ['retail','closed','signKind','alongX','side'])assert.equal(a[k],b[k],[p,k,a,b]);
  assert.equal(a.random(),b.random());assert.equal(a.random(),b.random());
  if(b.retail)stores++;
  if(b.upgrade){upgraded++;assert(p.district!=='memory');assert(ordinaryStorefront(p.x,p.z));assert(b.width<=p[b.alongX?'w':'d']*.65+1e-6);if(b.closed)closed++;else{open++;kinds.add(b.signKind)}
  assert(storefrontOpeningOverlap(b.face,0,0,1,b));assert(!storefrontOpeningOverlap(b.face,1,0,1,b));assert(!storefrontOpeningOverlap((b.face+1)%4,0,0,1,b));assert(!storefrontOpeningOverlap(b.face,0,b.width+2,1,b));}
 }
 assert.deepEqual([stores,upgraded,open,closed,kinds.size],[38,21,16,5,6]);
 assert(!ordinaryStorefront(116,-155));assert(!ordinaryStorefront(-100,160));assert(!ordinaryStorefront(NaN,0));assert(ordinaryStorefront(-116,-22));
 assert.equal(storeDisplayIndex(0,-1),0);assert.equal(storeDisplayIndex(5,1),11);assert.equal(storeShutterIndex(-1),14);
 const seen=new Set();
 for(let i=0;i<15;i++){
  const r=storeTileRect(i);assert.equal(r.size,240);assert(!seen.has(r.x+':'+r.y));seen.add(r.x+':'+r.y);
  const uv00=storeTileUv(i,0,0),uv11=storeTileUv(i,1,1);
  assert(uv00[0]<(uv11[0]));assert(uv00[1]<uv11[1]);assert(uv00[0]>r.x/1024&&uv11[0]<(r.x+256)/1024);
  assert(uv00[1]>1-(r.y+256)/1024&&uv11[1]<1-r.y/1024);
 }
 assert.throws(()=>storeTileRect(15),RangeError);
 console.log({stores,upgraded,open,closed,kinds:[...kinds],atlasTiles:seen.size},'PASS legacy selection and RNG, quiet-area guard, ground-only shell opening, bounded padded atlas UV');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
