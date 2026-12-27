import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
export type TrafficKind="sedan"|"van"|"taxi";
type Section={z:number;w:number;low:number;high:number};
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
/** Original low-poly profiles, no downloaded mesh. Forward is local +Z. */
export function createTrafficVisual(kind:TrafficKind){
 const group=new T.Group(),van=kind==="van",taxi=kind==="taxi";
 const palette=[taxi?"#d9b842":van?"#d1d6d0":"#587b90","#29373d","#171e22","#181c1d","#cfdae0","#f5e8c9","#a8342e","#495259","#b4b8b4"];
 const mats=palette.map((color,i)=>new T.MeshStandardMaterial({color,roughness:i===0?.48:i===1?.27:i===3?.95:i===4?.35:.58,metalness:i===0?.16:i===4?.35:0,emissive:i===5?"#ffe8b6":i===6?"#d33f35":"#000000",emissiveIntensity:i===5?.18:i===6?.12:0}));
 const batches=new Map<number,T.BufferGeometry[]>();
 const add=(m:number,g:T.BufferGeometry)=>{const a=batches.get(m)??[];a.push(g);batches.set(m,a)};
 const box=(m:number,x:number,y:number,z:number,w:number,h:number,d:number)=>add(m,new T.BoxGeometry(w,h,d).toNonIndexed().translate(x,y,z));
 // Rounded-shoulder cross sections along the length: front bumper, hood, cabin sill, trunk.
 const rings:Section[]=van?[
  {z:-1.72,w:.73,low:.45,high:.96},{z:-1.57,w:.82,low:.41,high:1.08},{z:-.9,w:.84,low:.48,high:1.07},{z:.9,w:.84,low:.48,high:1.07},{z:1.48,w:.80,low:.45,high:.89},{z:1.73,w:.70,low:.44,high:.73}
 ]:[
  {z:-1.72,w:.70,low:.45,high:.76},{z:-1.53,w:.82,low:.42,high:.91},{z:-.72,w:.83,low:.47,high:.97},{z:.68,w:.83,low:.47,high:.98},{z:1.35,w:.80,low:.43,high:.84},{z:1.73,w:.69,low:.43,high:.68}
 ];
 const ring=(s:Section)=>[v(-s.w*.82,s.low,s.z),v(s.w*.82,s.low,s.z),v(s.w,s.low+.11,s.z),v(s.w,s.high-.12,s.z),v(s.w*.84,s.high,s.z),v(-s.w*.84,s.high,s.z),v(-s.w,s.high-.12,s.z),v(-s.w,s.low+.11,s.z)];
 function quad(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3){
  const g=new T.BufferGeometry(),verts=[a,b,c,a,c,d];g.setAttribute("position",new T.Float32BufferAttribute(verts.flatMap(p=>p.toArray()),3));g.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));g.computeVertexNormals();return g;
 }
 function loft(sections:Section[]){
  const rs=sections.map(ring);
  for(let i=0;i<rs.length-1;i++)for(let j=0;j<8;j++)add(0,quad(rs[i][j],rs[i][(j+1)%8],rs[i+1][(j+1)%8],rs[i+1][j]));
  for(const [end,reversed] of [[rs[0],true],[rs[rs.length-1],false]] as const){
   const center=end.reduce((p,n)=>p.add(n),v(0,0,0)).multiplyScalar(1/end.length);
   for(let j=0;j<8;j++){const a=end[j],b=end[(j+1)%8];const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute([...(reversed?b:a).toArray(),...(reversed?a:b).toArray(),...center.toArray()],3));g.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,.5,.5],2));g.computeVertexNormals();add(0,g)}
  }
 }
 loft(rings);
 // Glazing is slightly inset in a painted frame. Four separate side windows,
 // raked windshield and rear glass; a delivery van keeps solid cargo panels.
 const bottomBack=van?-1.51:-.99,bottomFront=van?1.20:.92,topBack=van?-1.42:-.61,topFront=van?.81:.39;
 const by=van?1.03:.94,ty=van?1.78:1.52,bw=van?.765:.735,tw=van?.68:.60;
 const bl=v(-bw,by,bottomBack),br=v(bw,by,bottomBack),fl=v(-bw,by,bottomFront),fr=v(bw,by,bottomFront);
 const tl=v(-tw,ty,topBack),tr=v(tw,ty,topBack),ul=v(-tw,ty,topFront),ur=v(tw,ty,topFront);
 const face=(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,glass:boolean,parts:number[][])=>{
  add(0,quad(a,b,c,d));
  if(!glass)return;
  const normal=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).normalize();
  const at=(u:number,h:number)=>a.clone().lerp(b,u).lerp(d.clone().lerp(c,u),h).addScaledVector(normal,.008);
  for(const [u0,u1,h0,h1] of parts)add(1,quad(at(u0,h0),at(u1,h0),at(u1,h1),at(u0,h1)));
 };
 face(fl,fr,ur,ul,true,[[.055,.945,.105,.90]]);
 face(br,bl,tl,tr,true,van?[[.13,.87,.23,.80]]:[[.065,.935,.12,.89]]);
 face(fr,br,tr,ur,true,van?[[.06,.36,.12,.88]]:[[.055,.48,.12,.885],[.53,.945,.12,.885]]);
 face(bl,fl,ul,tl,true,van?[[.64,.94,.12,.88]]:[[.055,.46,.12,.885],[.51,.945,.12,.885]]);
 add(0,quad(tl,ul,ur,tr));
 // Low-profile bumpers, grille, lights and plate; door handles on both sides.
 box(2,0,.51,-1.68,1.25,.13,.13);box(2,0,.51,1.68,1.25,.13,.13);
 box(7,0,.64,1.732,.66,.13,.025);box(8,0,.55,-1.75,.34,.10,.025);
 for(const side of [-1,1]){
  box(5,side*.51,.65,1.715,.32,.115,.045);
  box(6,side*.54,.72,-1.70,.26,.13,.06);
  box(7,side*.80,by-.10,van?.60:.12,.038,.044,.18);
  box(0,side*.79,by+.11,van?.90:.72,.16,.105,.15);
 }
 if(taxi){box(2,0,1.535,-.075,.48,.06,.31);box(5,0,1.61,-.075,.42,.11,.26)}
 // Static parts are batched by shared palette, while the four wheel pivots spin.
 for(const [m,geos] of batches){const g=mergeGeometries(geos,false);geos.forEach(x=>x.dispose());if(!g)throw Error("Traffic visual geometry merge failed");const mesh=new T.Mesh(g,mats[m]);mesh.receiveShadow=true;group.add(mesh)}
 const wheels:T.Group[]=[];
 const tire=new T.CylinderGeometry(.34,.34,.23,16).rotateZ(Math.PI/2);
 const rim=new T.CylinderGeometry(.235,.235,.245,12).rotateZ(Math.PI/2);
 const hub=new T.CylinderGeometry(.07,.07,.255,10).rotateZ(Math.PI/2);
 for(const side of [-1,1])for(const z of [-1.12,1.12]){
  const wheel=new T.Group();wheel.position.set(side*.81,.36,z);
  wheel.add(new T.Mesh(tire,mats[3]),new T.Mesh(rim,mats[7]),new T.Mesh(hub,mats[4]));
  // Three spokes visibly rotate with the actual wheel, rather than a texture carousel.
  const spokes:T.BufferGeometry[]=[];
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const geo=new T.BoxGeometry(.26,.043,.28).toNonIndexed().scale(1,1,.60).translate(0,0,.115).rotateX(a);spokes.push(geo)}
  const sg=mergeGeometries(spokes);spokes.forEach(g=>g.dispose());if(sg)wheel.add(new T.Mesh(sg,mats[4]));
  group.add(wheel);wheels.push(wheel)
 }
 return {group,wheels,lamps:{front:mats[5],rear:mats[6]}};
}
