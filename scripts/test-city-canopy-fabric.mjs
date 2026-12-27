import assert from "node:assert/strict";
import {harbourSails,sailGrid,sailPoint,sailSurface,buildSailRibbons} from "../src/lib/cityCanopyFabric.ts";
let count=0;
for(const s of harbourSails){
 for(let i=0;i<=sailGrid.n;i++)for(let j=0;j<=sailGrid.m;j++)assert.ok(sailSurface(s,i/sailGrid.n,j/sailGrid.m).every((v,k)=>Math.abs(v-sailPoint(s,i/sailGrid.n,j/sailGrid.m)[k])<1e-10));
 const ribbons=buildSailRibbons(s);
 assert.equal(ribbons.length,7);assert.equal(ribbons.filter(r=>r.kind==="hem").length,4);assert.equal(ribbons.filter(r=>r.kind==="seam").length,2);
 for(const r of ribbons){
  assert.equal(r.positions.length,r.triangles*9);assert.equal(r.uv.length,r.triangles*6);
  assert.ok(r.positions.every(Number.isFinite));assert.ok(r.uv.every(Number.isFinite));
  for(let i=0;i<r.positions.length;i+=3){
   const [x,y,z]=r.positions.slice(i,i+3);assert.ok(x>=s.x0-.001&&x<=s.x1+.091&&z>=s.z0-.008&&z<=s.z1+.121&&y>2.8&&y<3.7,[x,y,z]);
  }
  for(let j=0;j<r.positions.length;j+=9){
   const [ax,ay,az,bx,by,bz,cx,cy,cz]=r.positions.slice(j,j+9),u=[bx-ax,by-ay,bz-az],v=[cx-ax,cy-ay,cz-az];
   assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-8);
  }
  count+=r.triangles;
 }
}
assert.ok(count>500&&count<1400,count);
console.log('Original three sail surfaces, four hems, two panel seams and one folded valance per sail:',count,'triangles');
