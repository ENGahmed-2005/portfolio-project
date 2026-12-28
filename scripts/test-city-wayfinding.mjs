import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {cityWayfindingPanels,wayfindingCameraObstacles,wayfindingPanelCenter,wayfindingTile,WAYFINDING_PANEL as g,WAYFINDING_ATLAS as atlas} from "../src/lib/cityWayfinding.ts";
import {createCityCameraQuery} from "../src/lib/cityCameraQuery.ts";
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(e.code==="ERR_MODULE_NOT_FOUND"&&s.startsWith("."))return n(s+".ts",c);throw e}}});
const {places,bounds,spawn,canals,collides}=await import("../src/lib/city.ts");
assert.equal(cityWayfindingPanels.length,10);
const lamps=new Set();for(let z=bounds.minZ+7;z<bounds.maxZ-7;z+=14)for(const x of [-6,6])lamps.add(x+","+z);
const q=createCityCameraQuery({buildings:wayfindingCameraObstacles,buildingPadding:0,buildingRoofPadding:0});
const seen=new Set();
for(const [i,p] of cityWayfindingPanels.entries()){
 assert(lamps.has(p.x+","+p.z),"actual pole anchor");assert(!seen.has(p.x+","+p.z));seen.add(p.x+","+p.z);
 assert(!canals.some(c=>Math.abs(c.z-p.z)<c.width/2+1));
 assert(p.target.z<p.z&&p.z<=spawn.z);
 const dest=p.station?places.find(s=>s.id===p.station):null;
 if(dest)assert.deepEqual([p.target.x,p.target.z],dest.bay);
 // The labels indicate the visitor's side of the avenue, not the small
 // displacement from the sign's own pole.
 assert.equal(p.arrow,p.target.x<0?"ahead-left":p.target.x>0?"ahead-right":"ahead");
 assert(!collides(0,p.z,.36)&&!collides(0,p.z,1.02),"central road unchanged");
 const c=wayfindingPanelCenter(p);
 assert(g.y-g.height/2>3.4);assert(g.depth/2+.002>.14/2,"front label must be in front of the lamp extension");assert(g.extensionBottom<3.2&&g.extensionTop>=g.y);
 assert(q.blocked(c.x,c.y,c.z));assert(!q.blocked(c.x,2.5,c.z));assert(!q.blocked(0,c.y,c.z));
 assert(!q.clearLine({x:c.x,y:c.y,z:p.z-1},{x:c.x,y:c.y,z:p.z+1},{startFraction:0}));
 assert(q.clearLine({x:0,y:1.6,z:p.z-1},{x:0,y:1.6,z:p.z+1},{startFraction:0}));
 const t=wayfindingTile(i);assert(t.u0>=0&&t.u1<=1&&t.v0>=0&&t.v1<=1);assert(t.u1>t.u0&&t.v1>t.v0);
 for(let j=0;j<i;j++){const b=wayfindingTile(j);assert(t.u1<=b.u0||t.u0>=b.u1||t.v1<=b.v0||t.v0>=b.v1);}
}
assert(atlas.width*atlas.height*4<2e6);
assert.deepEqual(new Set(cityWayfindingPanels.filter(p=>p.station).map(p=>p.station)),new Set(places.map(p=>p.id)));
console.log("PASS ten original bilingual signs covering every station on actual lamps, correct destination approach, padded unique tiles, camera-only bounds and central road clearance");
