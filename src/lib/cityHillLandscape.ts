import {bounds,hills,bridges,canals,coastalAvenueX,crossRoadSpans,fragments,crates,places,secondaryBuildings,heightAt} from "./city";
import {isGradedRoad} from "./cityRoadGrade";
export type Hill=typeof hills[number];
export type HillPlant={x:number;z:number;y:number;scale:number;turn:number};
export function hillLandscapeEdge(hill:Hill,angle:number){
 return 1+.025*Math.sin(angle*5+hill.x*.11)+.018*Math.cos(angle*9+hill.z*.13);
}
export const hillSurfaceOffset=(r:number)=>.055-.021*Math.max(0,Math.min(1,(r-.85)/.15));
export function hillPlantClear(x:number,z:number,r=.8){
 if(x-r<bounds.minX||x+r>bounds.maxX||z-r<bounds.minZ||z+r>bounds.maxZ)return false;
 if(canals.some(c=>Math.abs(z-c.z)<c.width/2+r+.4))return false;
 if(bridges.some(b=>Math.abs(x-(b===-106?coastalAvenueX(z):b))<(b===0?6:2.85)+r))return false;
 if(crossRoadSpans.some(s=>x>s.start-r&&x<s.end+r&&Math.abs(z-s.z)<3.15+r))return false;
 if([[0,0],[r,0],[-r,0],[0,r],[0,-r]].some(([dx,dz])=>isGradedRoad(x+dx,z+dz)))return false;
 if([...places,...secondaryBuildings].some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r))return false;
 if([...fragments,...crates].some(p=>Math.hypot(x-p.x,z-p.z)<r+1.5))return false;
 return true;
}
/** Only small decorative flora, on existing heights. No new physics obstacle. */
export function hillPlants(hill:Hill){
 const trees:HillPlant[]=[],shrubs:HillPlant[]=[];
 // The special authored olive garden supplies its own vegetation.
 if(hill.x===134&&hill.z===155)return {trees,shrubs};
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,x=hill.x+Math.cos(a)*hill.rx*.65,z=hill.z+Math.sin(a)*hill.rz*.65;
  const scale=.76+.18*(1+Math.sin(i*2.6+hill.x*.34));
  if(hillPlantClear(x,z,1.6*scale))trees.push({x,z,y:heightAt(x,z),scale,turn:a});
 }
 for(let i=0;i<68;i++){
  const a=i*2.39996323+hill.x*.13,r=.25+.64*Math.sqrt((i+.8)/68),x=hill.x+Math.cos(a)*hill.rx*r,z=hill.z+Math.sin(a)*hill.rz*r;
  const scale=.25+.37*(.5+.5*Math.sin(i*1.91+hill.z*.71));
  if(hillPlantClear(x,z,scale+.12)&&!trees.some(t=>Math.hypot(t.x-x,t.z-z)<1.05*t.scale)&&!shrubs.some(s=>Math.hypot(s.x-x,s.z-z)<.66))
   shrubs.push({x,z,y:heightAt(x,z),scale,turn:a});
 }
 return {trees,shrubs};
}
