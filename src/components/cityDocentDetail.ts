import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
/** Original fictional service droid styling. Reuses existing position,
 * conversation and animation; no navigation, network or physical interaction. */
export function buildDocentDetail(color:string,id:string){
 const rows:{geometry:T.BufferGeometry;finish:"shell"|"visor"}[]=[];
 const bins:Record<"shell"|"visor",T.BufferGeometry[]>={shell:[],visor:[]};
 const round=new RoundedBoxGeometry(1,1,1,2,.12),sphere=new T.SphereGeometry(.5,12,8),cyl=new T.CylinderGeometry(.5,.5,1,16);
 const matrix=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 const ivory="#e4ddd0",ink="#253b3d",silver="#8da09a",light="#f4eac2";
 function add(raw:T.BufferGeometry,f:"shell"|"visor",hex:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  const part=raw.index?raw.toNonIndexed():raw.clone();part.deleteAttribute("uv");part.applyMatrix4(matrix.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d)));const N=part.attributes.position.count,c=new Float32Array(N*3);tint.set(hex);for(let i=0;i<N;i++)c.set([tint.r,tint.g,tint.b],i*3);part.setAttribute("color",new T.BufferAttribute(c,3));bins[f].push(part);
 }
 const shell=(hex:string,x:number,y:number,z:number,w:number,h:number,d:number,rz=0)=>add(round,"shell",hex,x,y,z,w,h,d,0,0,rz);
 const visor=(hex:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(round,"visor",hex,x,y,z,w,h,d);
 // Hover base with layered nacelle and a subtle luminous trim band.
 add(cyl,"shell",ink,0,.79,0,.55,.20,.55);add(cyl,"shell",color,0,.84,0,.64,.09,.64);add(cyl,"visor",light,0,.743,0,.47,.027,.47);
 shell(ivory,0,1.13,0,.72,.57,.52);shell(color,0,1.16,.25,.56,.38,.09);
 shell(ink,0,1.16,.312,.36,.14,.04);visor("#9dc8b1",0,1.16,.341,.27,.057,.025);
 // Individual recessed shoulder joints and curved outer covers.
 for(const side of [-1,1]){
  add(sphere,"shell",ink,side*.39,1.28,0,.22,.24,.22);
  shell(color,side*.51,1.20,0,.21,.43,.33,side*.29);
  add(sphere,"shell",ivory,side*.565,1.035,.02,.19,.18,.23);
  shell(silver,side*.57,1.18,.148,.08,.16,.05,side*.25);
 }
 add(cyl,"shell",ink,0,1.43,0,.32,.18,.32);add(cyl,"shell",silver,0,1.49,0,.39,.055,.39);
 // Rounded housing and inset dark, glossy visor with two distinct lenses.
 shell(color,0,1.79,0,1.08,.75,.70);shell(silver,0,1.78,.344,.96,.52,.082);
 visor("#172d33",0,1.78,.390,.88,.454,.068);
 for(const side of [-1,1]){
  visor("#91a69a",side*.22,1.80,.431,.19,.24,.045);
  visor(light,side*.22,1.80,.461,.105,.17,.024);
  visor("#ffffff",side*.245,1.851,.479,.037,.046,.012);
  // Round ear sensor stays inside the old head outline.
  add(cyl,"shell",silver,side*.503,1.78,0,.30,.07,.30,0,0,Math.PI/2);
  add(cyl,"shell",ink,side*.542,1.78,0,.21,.028,.21,0,0,Math.PI/2);
 }
 visor("#7ab3a5",0,1.63,.435,.19,.036,.026);
 // Preserve the individual identities and old icon silhouettes.
 if(id==="wave"||id==="nabta"){
  add(cyl,"shell",ink,0,2.31,0,.064,.30,.064);
  add(sphere,"visor",light,0,2.48,0,.18,.18,.18);
 }else if(id==="midad"){shell(ivory,0,2.19,0,.44,.14,.4);shell(color,0,2.35,0,.28,.21,.27);}
 else if(id==="wasl"){shell(silver,0,2.29,0,.12,.29,.12);shell(color,0,2.45,0,.56,.12,.19);}
 else {for(const side of [-1,1])shell(ivory,side*.48,2.16,0,.15,.38,.25,-side*.42);shell(color,0,2.41,0,.24,.24,.15,Math.PI/4);}
 for(const finish of ["shell","visor"] as const){const items=bins[finish],g=mergeGeometries(items,false);items.forEach(p=>p.dispose());if(!g)throw Error("Docent detail merge");g.computeBoundingBox();g.computeBoundingSphere();rows.push({geometry:g,finish});}
 [round,sphere,cyl].forEach(g=>g.dispose());return rows;
}
