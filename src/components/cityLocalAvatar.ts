import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
type Ring={y:number;rx:number;rz:number;z?:number};
type Part={group:T.Group;geometries:Map<number,T.BufferGeometry[]>};
const palette=["#245357","#37696a","#173b40","#273a3c","#35484a","#20282a","#77807a","#bf8d65","#a87551","#272d2a","#352d2a","#dfc58e"];
/** Original fictional, low-data pedestrian. No imported model or real-person likeness.
 * Keep historical shoulder/hip pivots and neutral height so movement remains unchanged. */
export function createLocalAvatar(){
 const root=new T.Group();root.name="amk-local-avatar";
 const mats=palette.map((color,i)=>{const material=new T.MeshStandardMaterial({color,roughness:i===6?.87:.83,metalness:0});material.name="local-clothing-"+i;return material});
 const part=(name:string,x=0,y=0,z=0):Part=>{const group=new T.Group();group.name=name;group.position.set(x,y,z);root.add(group);return {group,geometries:new Map()}};
 const body=part("clothes-and-face");
 function add(p:Part,m:number,g:T.BufferGeometry){
  const a=p.geometries.get(m)??[];if(g.index){const copy=g.toNonIndexed();g.dispose();g=copy}a.push(g);p.geometries.set(m,a)
 }
 function oval(p:Part,m:number,x:number,y:number,z:number,rx:number,ry:number,rz:number,segments=12,rings=7,tilt=0){
  const g=new T.SphereGeometry(1,segments,rings).scale(rx,ry,rz).rotateX(tilt).translate(x,y,z);add(p,m,g)
 }
 // Smoothly shaded low-detail rings, with deliberate tapered garment silhouettes.
 function loft(p:Part,m:number,sections:Ring[],x=0,sides=12){
  const verts:number[]=[],uv:number[]=[],indices:number[]=[];
  for(const r of sections)for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2;verts.push(x+Math.cos(a)*r.rx,r.y,(r.z??0)+Math.sin(a)*r.rz);uv.push(i/sides,(r.y-sections[0].y)/Math.max(.001,sections.at(-1)!.y-sections[0].y))}
  for(let j=0;j<sections.length-1;j++)for(let i=0;i<sides;i++){const a=j*sides+i,b=j*sides+(i+1)%sides,c=a+sides,d=b+sides;indices.push(a,c,b,b,c,d)}
  const cap=(r:Ring,top:boolean)=>{const offset=verts.length/3;verts.push(x,r.y,r.z??0);uv.push(.5,.5);const start=top?(sections.length-1)*sides:0;for(let i=0;i<sides;i++){const a=start+i,b=start+(i+1)%sides;if(top)indices.push(offset,b,a);else indices.push(offset,a,b)}};
  cap(sections[0],false);cap(sections.at(-1)!,true);
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();add(p,m,g)
 }
 // Hip and waist join under the hem; broad shoulders slope into a fitted collar.
 loft(body,3,[{y:.69,rx:.265,rz:.135},{y:.78,rx:.285,rz:.155},{y:.88,rx:.265,rz:.145}]);
 loft(body,0,[{y:.83,rx:.265,rz:.164},{y:.91,rx:.282,rz:.177},{y:1.06,rx:.264,rz:.178},{y:1.25,rx:.288,rz:.193},{y:1.41,rx:.326,rz:.183},{y:1.50,rx:.255,rz:.142},{y:1.53,rx:.143,rz:.116}]);
 loft(body,2,[{y:.825,rx:.26,rz:.16},{y:.852,rx:.275,rz:.178},{y:.90,rx:.278,rz:.179}]);
 // Hoodie collar and fabric hood, not a floating rectangle; local -Z is forward.
 oval(body,1,0,1.49,.132,.193,.139,.115,12,8,-.22);
 oval(body,2,0,1.51,.173,.144,.090,.088,12,6,-.22);
 loft(body,7,[{y:1.49,rx:.088,rz:.081},{y:1.63,rx:.099,rz:.087}]);
 // Face, hair cap, ears and subtle facial features (not a portrait of Ahmed).
 oval(body,7,0,1.795,-.008,.170,.236,.160,16,10);
 const hair=new T.SphereGeometry(1,16,8,0,Math.PI*2,0,1.42).scale(.177,.198,.168).translate(0,1.875,.007);add(body,9,hair);
 oval(body,9,0,1.875,.074,.164,.151,.109,12,7);
 oval(body,9,-.052,1.932,-.102,.104,.064,.085,12,6,-.14);
 oval(body,9,.063,1.947,-.075,.087,.049,.075,10,5,-.16);
 for(const side of [-1,1]){
  oval(body,8,side*.165,1.779,0,.033,.066,.043,8,5);
  oval(body,10,side*.067,1.841,-.147,.029,.010,.012,8,5);
  oval(body,6,side*.061,1.818,-.156,.024,.014,.012,8,4);
  oval(body,9,side*.061,1.818,-.165,.010,.012,.008,8,4);
 }
 oval(body,7,0,1.775,-.157,.029,.048,.024,10,6,-.20);
 oval(body,8,0,1.713,-.143,.044,.012,.014,8,4);
 // Front placket/seam accent and pocket opening as small tapered stitched strips.
 oval(body,2,0,1.23,-.192,.012,.244,.012,6,4);
 for(const side of [-1,1])add(body,1,new T.BoxGeometry(.080,.012,.009).rotateZ(side*.65).translate(side*.124,1.025,-.159));
 // Each limb's geometry stays inside its independently animated historical pivot.
 const arms:T.Group[]=[],legs:T.Group[]=[];
 for(const side of [-1,1]){
  const arm=part(side<0?"left-arm":"right-arm",side*.39,1.43,0);
  loft(arm,0,[{y:-.435,rx:.057,rz:.060},{y:-.375,rx:.072,rz:.083},{y:-.225,rx:.085,rz:.087},{y:-.10,rx:.089,rz:.093},{y:-.035,rx:.087,rz:.087},{y:.035,rx:.054,rz:.058}]);
  oval(arm,0,-side*.038,-.025,0,.119,.116,.106,12,7);
  loft(arm,2,[{y:-.446,rx:.057,rz:.061},{y:-.405,rx:.069,rz:.073}]);
  oval(arm,7,0,-.493,-.003,.061,.087,.060,10,7);
  oval(arm,8,-side*.045,-.482,-.036,.029,.051,.029,8,5);
  arms.push(arm.group);
  const leg=part(side<0?"left-leg":"right-leg",side*.18,.77,0);
  loft(leg,3,[{y:-.63,rx:.079,rz:.085},{y:-.54,rx:.087,rz:.103},{y:-.34,rx:.105,rz:.109},{y:-.17,rx:.115,rz:.118},{y:.02,rx:.108,rz:.119}]);
  loft(leg,4,[{y:-.65,rx:.080,rz:.086},{y:-.614,rx:.083,rz:.09}]);
  // Toe points forward; flat sole keeps the old floor height.
  loft(leg,5,[{y:-.752,rx:.109,rz:.167,z:-.060},{y:-.704,rx:.112,rz:.169,z:-.060},{y:-.653,rx:.103,rz:.149,z:-.052},{y:-.617,rx:.083,rz:.10,z:-.026}],0,12);
  loft(leg,6,[{y:-.759,rx:.108,rz:.167,z:-.060},{y:-.735,rx:.111,rz:.169,z:-.060}],0,12);
  oval(leg,4,0,-.65,-.118,.066,.025,.075,8,4,-.28);
  legs.push(leg.group);
  for(const p of [arm,leg])finish(p);
 }
 finish(body);
 function finish(p:Part){for(const [m,geos] of p.geometries){const g=mergeGeometries(geos);geos.forEach(x=>x.dispose());if(!g)throw Error("Local avatar geometry");const mesh=new T.Mesh(g,mats[m]);mesh.castShadow=true;mesh.receiveShadow=true;p.group.add(mesh)}}
 return {root,arms,legs};
}

/** Two resident slots share player geometry but own their colour materials and
 * independent limb transforms. No model requests, branding or hit targets. */
export function createLocalResident(source:T.Group){
 const root=source.clone(true),materials=new Map<T.Material,T.MeshStandardMaterial>();
 root.name="ordinary-local-resident";root.scale.setScalar(.88);root.visible=false;
 root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;const src=o.material as T.MeshStandardMaterial;let copy=materials.get(src);if(!copy){copy=src.clone();materials.set(src,copy)}o.material=copy}});
 function tint(color:string){for(const m of materials.values()){
  if(m.name==="local-clothing-0")m.color.set(color);
  if(m.name==="local-clothing-1")m.color.set(color).lerp(new T.Color("#eeeece"),.17);
  if(m.name==="local-clothing-2")m.color.set(color).multiplyScalar(.65);
 }}
 const arms=[root.getObjectByName("left-arm")!,root.getObjectByName("right-arm")!],legs=[root.getObjectByName("left-leg")!,root.getObjectByName("right-leg")!];
 let phase=0;
 function animate(distance:number,speed:number){phase=(phase+Math.abs(distance)*5.4)%(Math.PI*2);const swing=speed>.085?Math.sin(phase)*Math.min(.31,speed*.26):0;
  arms[0].rotation.x=swing*.75;arms[1].rotation.x=-swing*.75;legs[0].rotation.x=-swing;legs[1].rotation.x=swing;
 }
 function reset(){phase=0;animate(0,0)}
 return {root,tint,animate,reset};
}
