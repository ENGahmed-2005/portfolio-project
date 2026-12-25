import * as T from "three";
import {COASTAL_BIRD_COUNT,coastalBirdPose,coastalBirdsVisible} from "@/lib/cityCoastalBirdsData";

// Original small seabird silhouette. Ivory body, pale swept wings with dark
// tips. Three instanced meshes total; never a new network asset or collider.
function wingGeometry(side:number){
 const vertices:number[]=[],colors:number[]=[],white=new T.Color("#ebe7d6"),grey=new T.Color("#c6c3b5"),dark=new T.Color("#46555b");
 const point=(x:number,y:number,z:number)=>[x*side,y,z];
 const hinge=point(.04,.015,.02),shoulder=point(.29,.04,.15),mid=point(.52,.015,.06),back=point(.30,-.025,-.26),tip=point(.88,-.04,-.16),outer=point(.68,-.025,-.22);
 const tri=(a:number[],b:number[],c:number[],t:T.Color)=>{vertices.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(t.r,t.g,t.b)};
 tri(hinge,shoulder,back,white);tri(shoulder,mid,back,grey);tri(mid,outer,back,grey);tri(mid,tip,outer,dark);
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
export function createCityCoastalBirds(scene:T.Object3D){
 const group=new T.Group();group.name="Ordinary harbour seabirds";scene.add(group);group.visible=false;
 const bodyGeo=new T.IcosahedronGeometry(1,0);bodyGeo.scale(.105,.095,.29);
 const bodyMat=new T.MeshStandardMaterial({color:"#e9e6d7",roughness:1});
 const wingMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
 const body=new T.InstancedMesh(bodyGeo,bodyMat,COASTAL_BIRD_COUNT),left=new T.InstancedMesh(wingGeometry(-1),wingMat,COASTAL_BIRD_COUNT),right=new T.InstancedMesh(wingGeometry(1),wingMat,COASTAL_BIRD_COUNT);
 for(const obj of [body,left,right]){obj.instanceMatrix.setUsage(T.DynamicDrawUsage);obj.frustumCulled=false;group.add(obj)}
 const root=new T.Matrix4(),wing=new T.Matrix4(),position=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,"YXZ"),rotation=new T.Matrix4();
 let time=0,lastPose=NaN;
 function update(params:{x:number;z:number;night:boolean;top:boolean;seconds:number;freeze:boolean}){
  const show=coastalBirdsVisible(params.x,params.z,params.night,params.top);group.visible=show;
  if(!show)return 0;
  if(!params.freeze)time=params.seconds;
  if(time===lastPose)return COASTAL_BIRD_COUNT;
  lastPose=time;
  for(let i=0;i<COASTAL_BIRD_COUNT;i++){
   const p=coastalBirdPose(i,time);
   root.compose(position.set(p.x,p.y,p.z),q.setFromEuler(e.set(0,p.yaw,p.roll,"YXZ")),scale.setScalar(p.scale));
   body.setMatrixAt(i,root);left.setMatrixAt(i,wing.copy(root).multiply(rotation.makeRotationZ(-p.flap)));right.setMatrixAt(i,wing.copy(root).multiply(rotation.makeRotationZ(p.flap)));
  }
  for(const obj of [body,left,right])obj.instanceMatrix.needsUpdate=true;
  return COASTAL_BIRD_COUNT;
 }
 return {update,phase:()=>time,triangles:COASTAL_BIRD_COUNT*(20+8)};
}
