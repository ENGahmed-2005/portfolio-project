import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {createCityCameraQuery} from "../src/lib/cityCameraQuery.ts";
import {chooseCityCameraFraming,guardCameraBlend} from "../src/lib/cityCameraFraming.ts";
import {entryCameraObstacles,garageScenicYaw,plazaEntryCameraObstacles,garageEntryCameraObstacles} from "../src/lib/cityEntryCameraData.ts";
registerHooks({resolve(s,c,n){try{return n(s,c)}catch(e){if(e.code==="ERR_MODULE_NOT_FOUND"&&s.startsWith("."))return n(s+".ts",c);throw e}}});
const {places,secondaryBuildings,heightAt,bounds,canals,collides}=await import("../src/lib/city.ts");
const {garageForecourtView:view,garageForecourtObstacles}=await import("../src/lib/cityGarageForecourtData.ts");

// Exact rendered arch pieces: the road opening stays clear and its overhead
// beam/side posts are treated as camera obstructions.
const exact=createCityCameraQuery({buildings:entryCameraObstacles,buildingRoofPadding:0,buildingPadding:0});
assert.equal(exact.blocked(0,1.5,83),false);
assert.equal(exact.blocked(4.1,1.5,83),true);
assert.equal(exact.blocked(0,3.9,83),true);
assert.equal(exact.blocked(0,4.2,83),false);
assert.equal(exact.clearLine({x:0,y:1.5,z:81},{x:0,y:1.5,z:85},{startFraction:0}),true);
assert.equal(exact.clearLine({x:3.5,y:3.9,z:81},{x:3.5,y:3.9,z:85},{startFraction:0}),false);

// Reproduce the street tree/lamp camera solids directly from cityWorld
// around the garage so we test the same prop envelopes, not a guessed tree.
const trees=[];
for(let z=bounds.minZ+7;z<bounds.maxZ-7;z+=10.4)if(!canals.some(c=>Math.abs(c.z-z)<5)){
 for(const [x,dz] of [[6.9,0],[-6.9,2],[31.6,2],[-32,1]]){
  const zz=z+dz,scale=.8+Math.abs(Math.sin(x*.7+zz*.29))*.5;
  trees.push({x,z:zz,radius:1.15*scale,height:2.9*scale,bottom:0});
  if(Math.abs(x)<10&&zz>56&&zz<104)trees.push({x,z:zz,radius:2.7*.74*scale,height:4.7*.74*scale});
 }
}
for(let z=bounds.minZ+7;z<bounds.maxZ-7;z+=14)for(const x of [-6,6])trees.push({x,z,radius:.32,height:3.4,bottom:0});
const buildings=[...[...places.filter(p=>p.id!=="experience"),...secondaryBuildings].map(b=>({...b,bottom:.115})),
 ...garageForecourtObstacles.map((b,i)=>({...b,h:i===0?4.31:i<3?3.3:1,bottom:.115}))];
const y=heightAt(view.x,view.z),opts={parked:{...view.parking,bottom:heightAt(view.parking.x,view.parking.z)+.14}};
const from={x:view.x,y:y+1.65,z:view.z},torso={x:view.x,y:y+.82,z:view.z};
function choose(query,yaw){
 return chooseCityCameraFraming({x:view.x,y,z:view.z,view:yaw,distance:9.2,height:3.9,walking:true,
 clear:(cx,cy,cz,wide)=>query.clearLine(from,{x:cx,y:cy,z:cz},opts)&&(!wide||query.clearLine(torso,{x:cx,y:cy,z:cz},opts))});
}
const old=createCityCameraQuery({buildings,trees,terrain:heightAt});
const before=choose(old,-Math.PI/2);
assert(before.confirmed&&before.wide);
assert(exact.blocked(before.x,before.y,before.z),"reproduce the old camera placed inside rendered arch beam");
const updated=createCityCameraQuery({buildings:[...buildings,...entryCameraObstacles,...garageEntryCameraObstacles,...plazaEntryCameraObstacles],trees,terrain:heightAt});
const after=choose(updated,garageScenicYaw);
assert(after.confirmed&&after.wide);
assert.equal(after.kind,"nominal");
assert.equal(after.arm,9.2);
assert.equal(after.checks,1);
assert(!exact.blocked(after.x,after.y,after.z));
assert(after.z>90,"camera should approach from the unobstructed opposite side");
assert(!collides(view.x,view.z,.36));assert(!collides(view.parking.x,view.parking.z,1.02));
console.log("PASS actual garage camera: old pose in beam",before,"new full-arm clear pose",after);
const plazaQ=createCityCameraQuery({buildings:plazaEntryCameraObstacles,buildingRoofPadding:0,buildingPadding:0});
assert(plazaQ.blocked(-96.35,1.5,56.65));assert(!plazaQ.blocked(-98.15,1.3,56.65));
assert(plazaQ.blocked(-94.22,3.75,56.26));
console.log("PASS camera-only tall props, open arch passages remain clear");

// A camera goal under the beam can be safe, while its interpolated render
// point physically intersects the overhead sign. Preserve the goal only
// after exact line validation (no ground obstacle added).
const player={x:0,y:1.65,z:80},goal={x:0,y:2.6,z:89.2},inBeam={x:0,y:3.9,z:83.1};
const clear=p=>exact.clearLine(player,p,{startFraction:0});
assert(clear(goal));assert(!clear(inBeam));assert.deepEqual(guardCameraBlend(inBeam,goal,3.5,0,clear),{kind:"snap-obstacle",safe:true});
assert.deepEqual(guardCameraBlend({x:0,y:2.6,z:90},goal,3.5,0,clear),{kind:"smooth",safe:true});
assert.deepEqual(guardCameraBlend({x:0,y:2.6,z:95},goal,3.5,0,clear),{kind:"snap-lag",safe:true});
assert.deepEqual(guardCameraBlend(inBeam,inBeam,3.5,0,clear),{kind:"unresolved",safe:false});
console.log("Actual entry geometry blend obstruction and bounded lag guard passed");
