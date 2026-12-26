import * as T from "three";
import {wetRoadPatches} from "@/lib/cityWetRoadData";
/** A local, single-batch layer of subtle elongated puddles, never obstacles. */
export function addCityWetRoad(scene:T.Object3D){
 const c=document.createElement("canvas");c.width=64;c.height=64;const g=c.getContext("2d")!;
 const a=g.createRadialGradient(32,32,3,32,32,31);a.addColorStop(0,"#b1c4c888");a.addColorStop(.58,"#91a6ac77");a.addColorStop(.82,"#6e858850");a.addColorStop(1,"#6e858800");g.fillStyle=a;g.fillRect(0,0,64,64);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const geom=new T.PlaneGeometry(1,1);geom.rotateX(-Math.PI/2);
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.68,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1});
 const mesh=new T.InstancedMesh(geom,mat,wetRoadPatches.length);mesh.name="AMK rain-only wet road detail";mesh.visible=false;
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
 wetRoadPatches.forEach((v,i)=>{m.compose(p.set(v.x,v.y,v.z),q.setFromEuler(e.set(0,v.angle,0)),s.set(v.w,1,v.d));mesh.setMatrixAt(i,m)});
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);
 return {texture:tex,count:wetRoadPatches.length,setWet:(wet:boolean)=>{mesh.visible=wet}};
}
