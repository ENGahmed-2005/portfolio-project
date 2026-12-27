import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {createPortraitHead} from "./cityPortraitAvatar";
type Ring={y:number;rx:number;rz:number;z?:number};
type Part={group:T.Group;geometries:Map<number,T.BufferGeometry[]>};
const palette=["#263c58","#3d5775","#182a40","#30445d","#3b526b","#dad8d1","#eeece4","#bb8761","#a87551","#171514","#332720","#dfc58e"];
/** Original low-data player, stylized around the published portfolio portrait.
 * Keep historical shoulder/hip pivots and neutral height so movement remains unchanged. */
export function createLocalAvatar(){
 const root=new T.Group();root.name="amk-local-avatar";
 const mats=palette.map((color,i)=>{const material=new T.MeshStandardMaterial({color,roughness:i===6?.87:.83,metalness:0});material.name="local-clothing-"+i;return material});
 const part=(name:string,x=0,y=0,z=0,parent:T.Group=root):Part=>{const group=new T.Group();group.name=name;group.position.set(x,y,z);parent.add(group);return {group,geometries:new Map()}};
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
 loft(body,0,[{y:.83,rx:.265,rz:.164},{y:.91,rx:.282,rz:.177},{y:1.06,rx:.264,rz:.178},{y:1.25,rx:.288,rz:.193},{y:1.38,rx:.328,rz:.186},{y:1.43,rx:.352,rz:.178},{y:1.50,rx:.274,rz:.143},{y:1.53,rx:.143,rz:.116}]);
 loft(body,2,[{y:.825,rx:.26,rz:.16},{y:.852,rx:.275,rz:.178},{y:.90,rx:.278,rz:.179}]);
 // A dark navy shirt collar and short, naturally proportioned portrait head.
 loft(body,7,[{y:1.49,rx:.070,rz:.066},{y:1.63,rx:.066,rz:.062}]);
 for(const side of [-1,1])add(body,1,new T.BoxGeometry(.12,.065,.04).rotateZ(side*.52).translate(side*.068,1.49,-.12));
 const portrait=createPortraitHead();portrait.position.set(0,1.61,.008);portrait.rotation.y=Math.PI;portrait.scale.setScalar(1.16);root.add(portrait);
 // Narrow button placket on the navy shirt.
 oval(body,2,0,1.23,-.192,.008,.244,.009,6,4);
 for(let i=0;i<5;i++)oval(body,1,0,1.00+i*.10,-.203,.011,.011,.005,8,4);
 // A subtle stitched pocket follows the faceted chest surface, not a
 // floating rectangular decal. Project points onto the same 12-sided rings.
 function pocketDepth(px:number,py:number){
  const a=py<=1.25?{y:1.06,rx:.264,rz:.178}:{y:1.25,rx:.288,rz:.193};
  const b=py<=1.25?{y:1.25,rx:.288,rz:.193}:{y:1.38,rx:.328,rz:.186};
  const t=(py-a.y)/(b.y-a.y),rx=a.rx+(b.rx-a.rx)*t,rz=a.rz+(b.rz-a.rz)*t;
  for(let i=6;i<12;i++){const q=i*Math.PI/6,r=(i+1)*Math.PI/6,ax=rx*Math.cos(q),bx=rx*Math.cos(r);
   if(px>=ax-1e-5&&px<=bx+1e-5){const u=(px-ax)/Math.max(.00001,bx-ax);return rz*(Math.sin(q)+(Math.sin(r)-Math.sin(q))*u)-.004;}}
  return -.17;
 }
 const edges=[[-.18,1.275,-.078,1.275],[-.18,1.275,-.18,1.17],[-.078,1.275,-.078,1.17],[-.18,1.17,-.078,1.17]];
 for(const [ax,ay,bx,by] of edges)for(let i=0;i<4;i++){
  const k=i/4,l=(i+1)/4,x1=ax+(bx-ax)*k,y1=ay+(by-ay)*k,x2=ax+(bx-ax)*l,y2=ay+(by-ay)*l;
  const u=new T.Vector3(x1,y1,pocketDepth(x1,y1)),v=new T.Vector3(x2,y2,pocketDepth(x2,y2)),d=v.clone().sub(u);
  const geo=new T.CylinderGeometry(.0035,.0035,d.length(),5).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate((u.x+v.x)/2,(u.y+v.y)/2,(u.z+v.z)/2);
  add(body,2,geo);
 }

 // Independently articulated elbows and knees; dimensions retain the
 // established world-space shoulder/hip pivots and level sole height.
 const arms:T.Group[]=[],legs:T.Group[]=[],elbows:T.Group[]=[],knees:T.Group[]=[];
 for(const side of [-1,1]){
  const tag=side<0?"left":"right";
  const arm=part(tag+"-arm",side*.36,1.43,0);
  loft(arm,0,[{y:-.225,rx:.080,rz:.081},{y:-.16,rx:.086,rz:.090},{y:-.065,rx:.093,rz:.093},{y:.005,rx:.086,rz:.084},{y:.050,rx:.058,rz:.061}]);
  oval(arm,0,-side*.038,-.022,0,.111,.115,.099,12,7);
  const elbow=part(tag+"-elbow",0,-.22,0,arm.group);
  oval(elbow,0,0,0,0,.082,.071,.080,10,6);
  loft(elbow,0,[{y:-.215,rx:.057,rz:.060},{y:-.145,rx:.071,rz:.076},{y:-.045,rx:.080,rz:.081},{y:.02,rx:.078,rz:.079}]);
  loft(elbow,2,[{y:-.226,rx:.057,rz:.061},{y:-.185,rx:.064,rz:.067}]);
  oval(elbow,7,0,-.273,-.003,.055,.075,.055,10,7);
  oval(elbow,8,-side*.042,-.262,-.032,.026,.045,.025,8,5);
  arms.push(arm.group);elbows.push(elbow.group);
  const leg=part(tag+"-leg",side*.17,.77,0);
  loft(leg,3,[{y:-.35,rx:.103,rz:.105},{y:-.18,rx:.113,rz:.116},{y:.02,rx:.108,rz:.119}]);
  const knee=part(tag+"-knee",0,-.34,0,leg.group);
  oval(knee,3,0,0,0,.101,.075,.108,10,6);
  loft(knee,3,[{y:-.29,rx:.079,rz:.085},{y:-.20,rx:.087,rz:.103},{y:.02,rx:.103,rz:.105}]);
  loft(knee,4,[{y:-.31,rx:.080,rz:.086},{y:-.274,rx:.083,rz:.09}]);
  loft(knee,5,[{y:-.412,rx:.105,rz:.157,z:-.057},{y:-.364,rx:.109,rz:.161,z:-.057},{y:-.313,rx:.100,rz:.143,z:-.05},{y:-.277,rx:.080,rz:.096,z:-.023}],0,12);
  loft(knee,6,[{y:-.419,rx:.106,rz:.157,z:-.057},{y:-.395,rx:.108,rz:.161,z:-.057}],0,12);
  oval(knee,4,0,-.31,-.111,.063,.024,.071,8,4,-.28);
  legs.push(leg.group);knees.push(knee.group);
  arm.group.position.x*=.78;arm.group.scale.set(.78,1,.82);leg.group.position.x*=.77;leg.group.scale.set(.78,1,.9);
  for(const p of [arm,elbow,leg,knee])finish(p);
 }
 body.group.scale.set(.76,1,.90);finish(body);
 function finish(p:Part){for(const [m,geos] of p.geometries){const g=mergeGeometries(geos);geos.forEach(x=>x.dispose());if(!g)throw Error("Local avatar geometry");const mesh=new T.Mesh(g,mats[m]);mesh.castShadow=true;mesh.receiveShadow=true;p.group.add(mesh)}}
 return {root,arms,legs,elbows,knees};
}

/** Two resident slots share player geometry but own their colour materials and
 * independent limb transforms. No model requests, branding or hit targets. */
export function createLocalResident(source:T.Group){
 const root=source.clone(true),materials=new Map<T.Material,T.MeshStandardMaterial>();
 root.name="ordinary-local-resident";root.scale.setScalar(.88);root.visible=false;
 const original=root.getObjectByName("amk-portrait-head");if(original){const generic=createPortraitHead(true);generic.position.copy(original.position);generic.rotation.copy(original.rotation);generic.scale.copy(original.scale);original.removeFromParent();root.add(generic)}
 root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;const src=o.material as T.MeshStandardMaterial;let copy=materials.get(src);if(!copy){copy=src.clone();materials.set(src,copy)}o.material=copy}});
 function tint(color:string){for(const m of materials.values()){
  if(m.name==="local-clothing-0")m.color.set(color);
  if(m.name==="local-clothing-1")m.color.set(color).lerp(new T.Color("#eeeece"),.17);
  if(m.name==="local-clothing-2")m.color.set(color).multiplyScalar(.65);
 }}
 const arms=[root.getObjectByName("left-arm")!,root.getObjectByName("right-arm")!],legs=[root.getObjectByName("left-leg")!,root.getObjectByName("right-leg")!];
 const elbows=[root.getObjectByName("left-elbow")!,root.getObjectByName("right-elbow")!],knees=[root.getObjectByName("left-knee")!,root.getObjectByName("right-knee")!];
 const head=root.getObjectByName("local-generic-head"),headRest=head?.rotation.y??0;
 function look(angle:number){if(!head)return false;head.rotation.y=headRest+angle;return true}
 let phase=0;
 function animate(distance:number,speed:number){phase=(phase+Math.abs(distance)*5.4)%(Math.PI*2);const swing=speed>.085?Math.sin(phase)*Math.min(.31,speed*.26):0;
  arms[0].rotation.x=swing*.75;arms[1].rotation.set(-swing*.75,0,0);legs[0].rotation.x=-swing;legs[1].rotation.x=swing;for(let i=0;i<2;i++){elbows[i].rotation.x=speed>.085?.14+Math.max(0,(i?swing:-swing))*.5:0;knees[i].rotation.x=speed>.085?-Math.max(0,(i?-swing:swing))*.75:0}
 }
 // The idle pose is freshly evaluated by animate() before each draw.
 const upperBase=new T.Quaternion(),lowerBase=new T.Quaternion();
 function greet(pose:{outward:number;forward:number;elbow:number}){
  upperBase.copy(arms[1].quaternion);lowerBase.copy(elbows[1].quaternion);
  arms[1].rotation.z=pose.outward;arms[1].rotation.x+=pose.forward;elbows[1].rotation.x+=pose.elbow;
  return {upper:arms[1].quaternion.angleTo(upperBase),lower:elbows[1].quaternion.angleTo(lowerBase)};
 }
 function reset(){phase=0;animate(0,0);look(0)}
 return {root,tint,animate,reset,look,greet};
}
