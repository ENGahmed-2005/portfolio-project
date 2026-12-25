import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(e.code==="ERR_MODULE_NOT_FOUND"&&s.startsWith("."))return n(s+".ts",c);throw e}}});
const {collides,heightAt,sceneryStops,places,fragments,crates,secondaryBuildings}=await import("../src/lib/city.ts");
const {coastalOverlookBounds:b,coastalOverlookShadeView:s,coastalOverlookView:o}=await import("../src/lib/cityCoastalOverlookData.ts");
assert(sceneryStops.some(p=>p.id==="overlook"&&p.x===s.x&&p.z===s.z));
for(const p of [s,o]){
 assert(!collides(p.x,p.z,.36),"view walkable");
 assert(collides(p.x,p.z,1.02),"apron pedestrian only");
 assert.equal(heightAt(p.x,p.z),0);
}
function walk(a,b){const steps=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.1);for(let i=0;i<=steps;i++){const t=i/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;assert(!collides(x,z,.36),`path obstruction at ${x},${z}`)}}
walk(s,{x:-121.6,z:s.z}); // direct through open shade and toward coast
walk({x:-123.2,z:80},{x:-123.2,z:91.6});
walk({x:-109.4,z:88.4},{x:-114.6,z:88.4});
walk({x:-114.6,z:88.4},s);
for(const p of [...places,...fragments,...crates,...secondaryBuildings])assert(!(p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ),"overlook must not overwrite existing target");
assert(!collides(-109.5,88.6,1.02),"parking near road is clear");
console.log("PASS coast overlook two walkable endpoints, 4 sampled routes, pedestrian restriction, safe parking, no occupied target");
