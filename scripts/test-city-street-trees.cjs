const assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{execFileSync}=require("node:child_process");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"amk-street-trees-"));
try{
 execFileSync(process.execPath,["node_modules/typescript/bin/tsc","src/components/cityStreetTreeGeometry.ts","src/lib/city.ts","--module","nodenext","--moduleResolution","nodenext","--target","es2020","--outDir",dir,"--skipLibCheck"],{stdio:"inherit"});
 // The geometry test executes the actual Three BufferGeometry factory.
 fs.symlinkSync(path.resolve("node_modules"),path.join(dir,"node_modules"),"dir");
 const {streetTreeSpec,streetTreeScale,streetTreeLicensedSlot}=require(path.join(dir,"lib/cityStreetTree.js"));
 const {buildStreetTreeGeometry}=require(path.join(dir,"components/cityStreetTreeGeometry.js"));
 const {bounds,canals}=require(path.join(dir,"lib/city.js"));
 const {librarySightlineClear}=require(path.join(dir,"lib/cityRukzaLibraryData.js"));
 const sites=[];
 function add(x,z){if(!librarySightlineClear(x,z))sites.push([x,z])}
 for(let z=bounds.minZ+7;z<bounds.maxZ-7;z+=10.4)if(!canals.some(c=>Math.abs(c.z-z)<5)){add(6.9,z);add(-6.9,z+2);add(31.6,z+2);add(-32,z+1)}
 for(let x=-19;x<-8;x+=3.2)add(x,47);
 let count=0,licensed=0;const totals={lite:0,hd:0},cardTotals={lite:0,hd:0};let maxRadius=0,maxHeight=0;
 for(const [x,z] of sites){
  const oldScale=.8+Math.abs(Math.sin(x*.7+z*.29))*.5;assert.equal(streetTreeScale(x,z),oldScale);assert.equal(streetTreeLicensedSlot(x,z),Math.abs(x)<10&&z>56&&z<104);count++;if(streetTreeLicensedSlot(x,z))licensed++;
  for(const q of [false,true]){
   const s=streetTreeSpec(x,z,q);assert.deepEqual(s,streetTreeSpec(x,z,q));assert.equal(s.scale,oldScale);
   const g=buildStreetTreeGeometry(x,z,q);const key=q?"hd":"lite",oldTriangles=192+9*(q?80:20);assert(g.triangles<=oldTriangles,[x,z,q,g.triangles,oldTriangles]);assert.equal(g.cards,q?56:42);totals[key]+=g.triangles;cardTotals[key]+=g.cards;
   assert(g.trunk.getAttribute("position").count<g.solid.getAttribute("position").count);assert(!g.canopy.isEmpty());
   for(const geom of [g.solid,g.leaves,g.trunk]){
    assert(!geom.index);const p=geom.getAttribute("position"),uv=geom.getAttribute("uv"),colors=geom.getAttribute("color");
    assert.equal(p.count,uv.count);assert.equal(p.count,colors.count);assert.equal(p.count%3,0);
    for(let i=0;i<p.count;i++){
     const r=Math.hypot(p.getX(i),p.getZ(i))/g.scale,y=p.getY(i)/g.scale;
     assert(Number.isFinite(r)&&Number.isFinite(y));assert(r<=1.15+1e-6&&y<=2.9+1e-6&&y>=-.015,[x,z,q,r,y]);
     maxRadius=Math.max(maxRadius,r);maxHeight=Math.max(maxHeight,y);
     assert(Number.isFinite(uv.getX(i))&&Number.isFinite(uv.getY(i)));if(geom===g.leaves)assert(uv.getX(i)>0&&uv.getX(i)<1&&uv.getY(i)>0&&uv.getY(i)<1);
    }
    geom.dispose();
   }
  }
 }
 console.log({count,licensed,totals,cardTotals,maxRadius,maxHeight},"PASS actual geometry, deterministic existing positions/envelope and licensed slots, triangle budget no increase");
 assert(count>100&&licensed>0);
 assert.notDeepEqual(streetTreeSpec(6.9,4,false),streetTreeSpec(6.9,14.4,false));
}finally{fs.rmSync(dir,{recursive:true,force:true})}
