import assert from "node:assert/strict";
import {hillSoilHeight,createHillSoilPixels,hillOliveSprays,HILL_LEAF_CARDS_PER_TREE} from "../src/lib/cityHillDetail.ts";
for(let i=0;i<100;i++){
 const u=i*.037,v=i*.099-2,h=hillSoilHeight(u,v);
 assert(Math.abs(h-hillSoilHeight(u+1,v-1))<1e-12);
 assert(h>=0&&h<=1);
}
const p=createHillSoilPixels(),q=createHillSoilPixels();
assert.equal(p.albedo.length,128*128*4);assert.equal(p.normal.length,p.albedo.length);assert.deepEqual(p.albedo,q.albedo);assert.deepEqual(p.normal,q.normal);
const vals=new Set();
for(let i=0;i<p.normal.length;i+=4){
 const n=[0,1,2].map(j=>p.normal[i+j]/255*2-1);
 assert(Math.abs(Math.hypot(...n)-1)<.012);
 assert(n[2]>.7&&p.normal[i+3]===255&&p.albedo[i+3]===255);vals.add(p.albedo[i]);
}
assert(vals.size>30);assert.throws(()=>createHillSoilPixels(1000));
for(const s of [.6,1,1.5]){
 const cards=hillOliveSprays(s,.67);assert.equal(cards.length,HILL_LEAF_CARDS_PER_TREE);assert.deepEqual(cards,hillOliveSprays(s,.67));
 for(const c of cards){assert(Object.values(c).filter(x=>typeof x==="number").every(Number.isFinite));assert(Math.hypot(c.x,c.z)<.7*s);assert(c.y>1.8*s&&c.y<2.5*s);assert(c.width<1.3*s&&c.height<1.2*s)}
}
assert.deepEqual(hillOliveSprays(0,0),[]);console.log('PASS original periodic terrain normals, deterministic color variation, bounded leaf card layout');
