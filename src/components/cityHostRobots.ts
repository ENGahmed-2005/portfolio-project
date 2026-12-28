import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {hosts} from "@/lib/cityHosts";
import {buildDocentDetail} from "./cityDocentDetail";
/** Locally authored non-solid docents. Two small vertex-color batches per visible host. */
export function addCityHostRobots(scene:T.Object3D){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,emissive:"#17332c",emissiveIntensity:.10});
 const raw=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(1,1,1,12),new T.SphereGeometry(1,10,8)];
 const [cube,cylinder,sphere]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),color=new T.Color();
 const robots=hosts.map((h,index)=>{
  const root=new T.Group();root.name="AMK fictional moving docent / "+h.id;root.position.set(h.x,0,h.z);scene.add(root);
  const body=new T.Group();body.name="Floating shell";root.add(body);
  const parts:T.BufferGeometry[]=[],plinth:T.BufferGeometry[]=[];
  const ink="#132e35",ivory="#fff1b9",baseYaw=(h.x<0?1:-1)*Math.atan2(.6,.8);
  body.rotation.y=baseYaw;
  function add(dst:T.BufferGeometry[],g:T.BufferGeometry,hex:string,x:number,y:number,z:number,w:number,hh:number,d:number,rz=0){
   m.compose(pos.set(x,y,z),q.setFromEuler(e.set(0,0,rz)),scale.set(w,hh,d));
   const part=g.clone().applyMatrix4(m),n=part.getAttribute("position").count,c=new Float32Array(n*3);color.set(hex);for(let i=0;i<n;i++)c.set([color.r,color.g,color.b],i*3);part.setAttribute("color",new T.BufferAttribute(c,3));dst.push(part);
  }
  const part=(hex:string,x:number,y:number,z:number,w:number,hh:number,d:number,rz=0)=>add(parts,cube,hex,x,y,z,w,hh,d,rz);
  add(plinth,cylinder,ink,0,.18,0,.70,.05,.70);add(plinth,cylinder,h.color,0,.22,0,.61,.04,.61);
  add(parts,cylinder,h.color,0,.79,0,.29,.18,.29);
  part(ivory,0,1.14,0,.72,.56,.52);part(h.color,0,1.14,.27,.39,.15,.04);part(h.color,0,1.78,0,1.08,.75,.7);part(ink,0,1.77,.36,.91,.47,.08);
  for(const side of [-1,1]){part(ivory,side*.21,1.80,.414,.1,.19,.05);part(h.color,side*.54,1.18,0,.2,.43,.32,side*.42);
   if(h.id==="spark"||h.id==="vector")part(ivory,side*.48,2.15,0,.15,.45,.26,-side*.42)}
  if(h.id==="wave"||h.id==="nabta"){add(parts,cylinder,ink,0,2.31,0,.04,.35,.04);add(parts,sphere,ivory,0,2.53,0,.13,.13,.13)}
  else if(h.id==="midad"){part(ivory,0,2.25,0,.42,.13,.45);part(h.color,0,2.40,0,.25,.22,.25)}
  else if(h.id==="wasl"){part(ivory,0,2.29,0,.13,.34,.13);part(h.color,0,2.46,0,.56,.12,.19)}
  else part(h.color,0,2.43,0,.27,.27,.12,Math.PI/4);
  let triangles=0;for(const [list,target] of [[plinth,root],[parts,body]] as const){const g=mergeGeometries(list,false);list.forEach(v=>v.dispose());if(!g)continue;triangles+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,mat);mesh.castShadow=target===root;mesh.receiveShadow=true;target.add(mesh)}
  return {h,root,body,baseYaw,triangles,offset:index*1.37, fallback:body.children[0] as T.Mesh, detail:null as T.Group|null, detailTriangles:0};
 });
 [...raw,cube,cylinder,sphere].forEach(g=>g.dispose());
 // Locally generated HD shell is created only when a visitor reaches a
 // guide in HD. The old lightweight mesh is never removed or rebuilt.
 let shellMaterial:T.MeshStandardMaterial|null=null,visorMaterial:T.MeshStandardMaterial|null=null;
 function ensureDetail(r:typeof robots[number]){
  if(r.detail)return r.detail;
  const rows=buildDocentDetail(r.h.color,r.h.id);
  shellMaterial??=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.20});
  visorMaterial??=new T.MeshStandardMaterial({vertexColors:true,roughness:.30,metalness:.08,emissive:"#264f4c",emissiveIntensity:.10});
  const detail=new T.Group();detail.name="Original HD docent shell / "+r.h.id;
  for(const row of rows){const mesh=new T.Mesh(row.geometry,row.finish==="shell"?shellMaterial:visorMaterial);mesh.receiveShadow=true;detail.add(mesh);r.detailTriangles+=row.geometry.attributes.position.count/3}
  r.body.add(detail);r.detail=detail;return detail;
 }
 let last=0,phase=0;
 function motionNear(x:number,z:number){return robots.some(r=>Math.hypot(r.h.x-x,r.h.z-z)<15)}
 function update(x:number,z:number,now:number,reduced:boolean,frozen:boolean,top:boolean,high:boolean){
  const dt=Math.min(.13,Math.max(0,(now-(last||now))/1000));last=now;
  let nearest:null|typeof robots[number]=null,nearestDistance=Infinity,animated=0,visible=0,detailVisible=0,detailTriangles=0;
  if(!reduced&&!frozen&&!top)phase+=dt;
  for(const r of robots){
   const dx=x-r.h.x,dz=z-r.h.z,d=Math.hypot(dx,dz);
   r.root.visible=!top&&d<(high?115:85);if(!r.root.visible){if(r.detail)r.detail.visible=false;r.fallback.visible=true;continue}visible++;
   const near=d<15,showDetail=high&&d<(r.detail?.visible&&r.fallback.visible===false?24:20);
   if(showDetail){const detail=ensureDetail(r);detail.visible=true;r.fallback.visible=false;detailVisible++;detailTriangles+=r.detailTriangles;}
   else{if(r.detail)r.detail.visible=false;r.fallback.visible=true;}
   if(near&&d<nearestDistance){nearest=r;nearestDistance=d}
   if(reduced){r.body.position.y=0;r.body.rotation.set(0,r.baseYaw,0);continue}
   if(frozen)continue;
   const targetY=near?.13*Math.sin(phase*2+r.offset):0;
   r.body.position.y+=(targetY-r.body.position.y)*.35;
   const targetYaw=near&&d>.1?Math.atan2(dx,dz):r.baseYaw,delta=Math.atan2(Math.sin(targetYaw-r.body.rotation.y),Math.cos(targetYaw-r.body.rotation.y));
   r.body.rotation.y+=delta*.20;r.body.rotation.z=near&&d<4.2?.07*Math.sin(phase*2.1+r.offset):0;
   if(near)animated++;
  }
  return {visible,animated,phase,nearest:nearest?.h.id??"none",height:nearest?.body.position.y??0,yaw:nearest?.body.rotation.y??0,detailVisible,detailTriangles,detailBuilt:robots.filter(r=>r.detail).length};
 }
 return {update,motionNear,triangles:robots.reduce((a,r)=>a+r.triangles,0)};
}
