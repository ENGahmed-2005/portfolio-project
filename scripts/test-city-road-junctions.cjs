const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-junctions-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityRoadJunctions.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const m=require(path.join(dir,'cityRoadJunctions.js')),g=require(path.join(dir,'cityRoadGrade.js')),city=require(path.join(dir,'city.js'));
 assert(m.cityJunctions.length>30);
 assert(m.cityJunctions.some(j=>j.x===45&&j.z===-79&&j.crossing));
 assert(!m.cityJunctions.some(j=>j.x===0||j.x===-106||j.x>85&&j.z<-116||j.x<-85&&j.z>120));
 assert(m.skipsOldAvenueDash(45,-79));assert(!m.skipsOldAvenueDash(0,-79));assert(!m.skipsOldAvenueDash(-106,-79));
 for(const j of m.cityJunctions){
  assert(!m.avenueEdgeSpans(j.x).some(([a,b])=>j.z>=a&&j.z<=b));
  assert(!city.canals.some(c=>Math.abs(c.z-j.z)<c.width/2+6.7));
 }
 for(const a of m.cityJunctionMarks){
  for(const i of [-1,0,1])for(const j of [-1,0,1]){const x=a.x+i*a.w/2,z=a.z+j*a.d/2;assert(city.heightAt(x,z)<.01&&!g.isGradedRoad(x,z));}
 }
 const marks=m.cityJunctionMarks;
 for(let i=0;i<marks.length;i++)for(let j=i+1;j<marks.length;j++){
  const a=marks[i],b=marks[j];assert(!(Math.abs(a.x-b.x)<(a.w+b.w)/2-.001&&Math.abs(a.z-b.z)<(a.d+b.d)/2-.001),JSON.stringify([a,b]))
 }
 console.log(m.cityJunctions.length,'ordinary flat junctions,',m.cityJunctions.filter(x=>x.crossing).length,'crossing sets,',marks.length,'paint pieces; no overlap or grade/canal/central conflict.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
