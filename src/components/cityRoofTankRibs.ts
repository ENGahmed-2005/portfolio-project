import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
/** Original rib and cap detail around the existing cylindrical domestic
 * rooftop tank. The base remains unchanged; this normalized mesh is shared
 * by every optional HD instance. No network texture or collision. */
export function roofTankRibGeometry(){
 const parts:T.BufferGeometry[]=[];
 for(const y of [-.28,0,.28]){
  const profile=[
   new T.Vector2(.493,y-.037),new T.Vector2(.520,y-.022),
   new T.Vector2(.530,y+.020),new T.Vector2(.493,y+.037),
  ];
  parts.push(new T.LatheGeometry(profile,12));
 }
 parts.push(new T.CylinderGeometry(.053,.053,.13,8).translate(0,.56,0));
 parts.push(new T.BoxGeometry(.19,.032,.06).translate(0,.635,0));
 const g=mergeGeometries(parts,false);parts.forEach(p=>p.dispose());
 if(!g)throw Error("Original tank rib geometry merge failed");g.computeBoundingSphere();g.computeBoundingBox();return g;
}
