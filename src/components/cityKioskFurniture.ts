import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
/** Original shared outdoor project kiosk. Retains the original table volume,
 * exact active screen transform and prop surface. No new collision or media. */
export function kioskFurnitureGeometry(color:string,side:-1|1){
 const rounded=new RoundedBoxGeometry(1,1,1,1,.07),cube=new T.BoxGeometry(1,1,1);
 const parts:T.BufferGeometry[]=[],matrix=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),tint=new T.Color();
 function add(raw:T.BufferGeometry,c:string,x:number,y:number,z:number,w:number,h:number,d:number){
  const g=raw.index?raw.toNonIndexed():raw.clone();g.deleteAttribute("uv");g.applyMatrix4(matrix.compose(p.set(x,y,z),q.identity(),s.set(w,h,d)));const N=g.attributes.position.count,co=new Float32Array(N*3);tint.set(c);for(let i=0;i<N;i++)co.set([tint.r,tint.g,tint.b],i*3);g.setAttribute("color",new T.BufferAttribute(co,3));parts.push(g);
 }
 const r=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(rounded,c,x,y,z,w,h,d);
 const b=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,c,x,y,z,w,h,d);
 // Chamfered warm desktop with inset powder-coated frame, matching old top at 1.01m.
 r("#5e5140",0,.88,0,1.95,.14,3.10);r("#c4a477",0,.98,0,1.96,.06,3.10);
 for(const x of [-.75,.75])for(const z of [-1.25,1.25]){
  r("#405752",x,.445,z,.15,.83,.15);b("#263c38",x,.065,z,.22,.10,.22);
 }
 // Modest horizontal bracing, under the rear edge only. Preserve clear extent.
 b("#394f48",-side*.75,.30,0,.09,.09,2.45);
 b("#66776b",-side*.75,.81,0,.10,.07,2.52);
 // Each kiosk wears its project's own accent band, visible from the approach.
 // Let the thin accent face sit 4mm ahead of the old base, not coplanar.
 b(color,side*.972,.89,0,.014,.09,2.84);
 // The screen plane stays at x=-side*.29. Frame protrudes no farther than
 // its former front face (-side*.305), so the real media remains unobscured.
 r("#283a35",-side*.22,1.04,0,1.00,.074,1.53);
 r("#3d5650",-side*.36,1.66,0,.11,1.28,2.50);
 // Recessed rear inset, lower vent slots and a dark mounting bracket.
 r("#253d39",-side*.425,1.66,0,.028,1.04,2.20);
 for(let i=0;i<11;i++)b("#6c7c71",-side*.443,1.26,-.80+i*.16,.014,.035,.10);
 r("#52655d",-side*.442,1.69,0,.045,.44,.52);
 b(color,-side*.471,1.76,0,.012,.115,.40);
 // Tiny power indicator on the approach rim, outside the media rectangle.
 b("#d5bf7b",-side*.30,1.05,-1.13,.012,.027,.044);
 const geometry=mergeGeometries(parts,false);parts.forEach(p=>p.dispose());[rounded,cube].forEach(g=>g.dispose());if(!geometry)throw Error("Kiosk furniture merge");geometry.computeBoundingBox();geometry.computeBoundingSphere();return geometry;
}
