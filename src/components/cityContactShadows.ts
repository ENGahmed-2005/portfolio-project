import * as T from "three";
import {cityContactGround,contactPose,trafficContactPose,type ContactGround} from "@/lib/cityGroundContact";
type ContactSubject={x:number;z:number;yaw?:number;visible:boolean;ground?:ContactGround};
function texture(){
 const c=document.createElement("canvas");c.width=c.height=96;
 const g=c.getContext("2d")!,radial=g.createRadialGradient(48,48,0,48,48,48);
 radial.addColorStop(0,"rgba(18,25,21,.86)");radial.addColorStop(.24,"rgba(18,25,21,.75)");radial.addColorStop(.55,"rgba(18,25,21,.42)");radial.addColorStop(.82,"rgba(18,25,21,.10)");radial.addColorStop(1,"rgba(18,25,21,0)");
 g.fillStyle=radial;g.fillRect(0,0,96,96);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
/** Two moving contact decals plus at most two nearby ordinary residents. Original
 * 96px alpha gradient, no downloads/shadow render target, 2 triangles each. */
export function createCityContactShadows(scene:T.Object3D){
 const tex=texture(),geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);
 const group=new T.Group();group.name="Local contact shading";scene.add(group);
 const make=(name:string)=>{const mat=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.7,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});const mesh=new T.Mesh(geo,mat);mesh.name=name;mesh.visible=false;mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh);return mesh};
 const person=make("Player contact"),car=make("Roadster contact"),residents=[make("Resident contact A"),make("Resident contact B")];
 const up=new T.Vector3(0,1,0),normal=new T.Vector3(),turn=new T.Quaternion();
 let visible=0,playerOpacity=0,carOpacity=0;
 function place(mesh:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>,s:ContactSubject|undefined,kind:"person"|"car"|"resident",j:number,high:boolean,night:boolean,top:boolean){
  mesh.visible=Boolean(s?.visible&&!top);if(!mesh.visible||!s)return 0;
  const ground=s.ground??cityContactGround(s.x,s.z),p=contactPose(kind,j,high,night);mesh.position.set(s.x,ground.y,s.z);mesh.scale.set(p.width,1,p.depth);
  normal.set(-ground.slopeX,1,-ground.slopeZ).normalize();mesh.quaternion.setFromUnitVectors(up,normal);turn.setFromAxisAngle(up,s.yaw??0);mesh.quaternion.multiply(turn);mesh.material.opacity=p.opacity;visible++;return p.opacity
 }
 function update(args:{person:ContactSubject;car:ContactSubject;residents:readonly ContactSubject[];jump:number;high:boolean;night:boolean;top:boolean}){
  visible=0;playerOpacity=place(person,args.person,"person",args.jump,args.high,args.night,args.top);
  carOpacity=place(car,args.car,"car",0,args.high,args.night,args.top);
  for(let i=0;i<2;i++)place(residents[i],args.residents[i],"resident",0,args.high,args.night,args.top);
  return {visible,playerOpacity,carOpacity};
 }
 return {group,texture:tex,update,triangles:8};
}

type TrafficContact={kind:"sedan"|"taxi"|"van";x:number;z:number;yaw:number;visible:boolean};
/** Three bounded decals share the existing 96px player/contact texture.
 * Keep them on the exterior render layer; no shadow map or new assets. */
export function createTrafficContacts(scene:T.Object3D,tex:T.Texture){
 const group=new T.Group();group.name="Ambient vehicle contact shading";scene.add(group);
 const geometry=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const meshes=Array.from({length:3},(_,i)=>{
  const material=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const mesh=new T.Mesh(geometry,material);mesh.name="Traffic contact "+i;mesh.visible=false;group.add(mesh);return mesh;
 });
 const up=new T.Vector3(0,1,0),normal=new T.Vector3(),turn=new T.Quaternion();
 return {update(vehicles:readonly TrafficContact[],player:{x:number;z:number},high:boolean,night:boolean,hidden:boolean){
  const rows:{kind:TrafficContact["kind"];x:number;z:number;y:number;yaw:number;opacity:number}[]=[];
  for(const [i,mesh] of meshes.entries()){
   const v=vehicles[i];
   if(hidden||!v?.visible){mesh.visible=false;continue}
   const pose=trafficContactPose(v.kind,Math.hypot(v.x-player.x,v.z-player.z),high,night);
   mesh.visible=pose.opacity>.008;if(!mesh.visible)continue;
   const ground=cityContactGround(v.x,v.z);
   mesh.position.set(v.x,ground.y,v.z);mesh.scale.set(pose.width,1,pose.depth);
   normal.set(-ground.slopeX,1,-ground.slopeZ).normalize();mesh.quaternion.setFromUnitVectors(up,normal);turn.setFromAxisAngle(up,v.yaw);mesh.quaternion.multiply(turn);mesh.material.opacity=pose.opacity;
   rows.push({kind:v.kind,x:v.x,z:v.z,y:ground.y,yaw:v.yaw,opacity:+pose.opacity.toFixed(3)});
  }
  return rows;
 }};
}
