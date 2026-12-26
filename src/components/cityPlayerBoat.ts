import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {createHarborBoat} from "./cityHarborBoats";
import {boatPier,boatSpawn,boatBob,type BoatPose} from "@/lib/cityBoating";
import {heightAt} from "@/lib/city";
/** Original small fictional leisure boat; three-dimensional hull, console,
 * boarding marker and a local animated wake, no external assets. */
export function addPlayerBoat(scene:T.Scene){
 const hullMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,side:T.DoubleSide});
 const hull=createHarborBoat({id:-1,x:boatSpawn.x,z:boatSpawn.z,yaw:boatSpawn.yaw+Math.PI,length:4.8,beam:2.05,kind:"open",hull:"#315f75",hd:false},hullMat);
 scene.add(hull.group);hull.group.name="AMK leisure boat";
 const consoleMat=new T.MeshStandardMaterial({color:"#e5d9bb",roughness:.7});
 const consoleMesh=new T.Mesh(new T.BoxGeometry(.48,.78,.42),consoleMat);consoleMesh.position.set(0,.88,.37);hull.group.add(consoleMesh);
 const glass=new T.Mesh(new T.BoxGeometry(.48,.25,.035),new T.MeshStandardMaterial({color:"#8eb6c0",roughness:.23,transparent:true,opacity:.72}));glass.position.set(0,1.36,.5);glass.rotation.x=-.18;hull.group.add(glass);
 const wheel=new T.Mesh(new T.TorusGeometry(.135,.027,8,24),new T.MeshStandardMaterial({color:"#253633",roughness:.68}));wheel.position.set(0,1.20,.11);wheel.rotation.x=-.42;hull.group.add(wheel);
 // Original small leisure-boat finishing details in a single colored mesh.
 // Decorative surfaces only: do not alter navigation radius, collision, or speed.
 const detailParts:T.BufferGeometry[]=[];const detailBox=new T.BoxGeometry(1,1,1),detailTube=new T.CylinderGeometry(.5,.5,1,10),detailSphere=new T.SphereGeometry(.5,12,8),detailRing=new T.TorusGeometry(.35,.079,8,24);
 const detailMatrix=new T.Matrix4(),detailPos=new T.Vector3(),detailRot=new T.Quaternion(),detailScale=new T.Vector3(),detailEuler=new T.Euler(),detailColor=new T.Color();
 const trim=(template:T.BufferGeometry,tint:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>{
  const g=template.index?template.toNonIndexed():template.clone();g.deleteAttribute("uv");g.applyMatrix4(detailMatrix.compose(detailPos.set(x,y,z),detailRot.setFromEuler(detailEuler.set(rx,ry,rz)),detailScale.set(w,h,d)));
  detailColor.set(tint);const count=g.getAttribute("position").count,colors=new Float32Array(count*3);for(let j=0;j<count;j++){colors[j*3]=detailColor.r;colors[j*3+1]=detailColor.g;colors[j*3+2]=detailColor.b}g.setAttribute("color",new T.BufferAttribute(colors,3));detailParts.push(g)
 };
 // Small rounded rubber fenders with a rope-colored tie and upper rail.
 for(const side of [-1,1]){
  for(const z of [-1.25,.5]){
   trim(detailSphere,"#e8e0cd",side*.94,.22,z,.25,.57,.25);trim(detailTube,"#334849",side*.94,.38,z,.25,.035,.25);trim(detailTube,"#b9a17c",side*.94,.515,z,.026,.17,.026);
  }
  for(const z of [-1.62,.9])trim(detailTube,"#b9b7a0",side*.66,.68,z,.055,.50,.055);
  trim(detailTube,"#d7d2bf",side*.66,.93,-.36,.065,2.52,.065,Math.PI/2);
 }
 // Rounded stern casing and small cabin-deck rescue ring. The casing is a
 // visual silhouette, not a mechanical/operational model.
 trim(detailBox,"#405653",0,.38,-2.23,.48,.62,.32);trim(detailSphere,"#334b4f",0,.82,-2.21,.66,.51,.54);
 trim(detailBox,"#d2d1bf",0,.82,-2.48,.28,.055,.025);trim(detailBox,"#788482",0,.16,-2.23,.23,.39,.18);
 trim(detailRing,"#cc8455",.53,.54,1.21,.71,.71,.71,-Math.PI/2);
 for(const [x,z] of [[.53-.25,1.21],[.53+.25,1.21],[.53,1.21-.25],[.53,1.21+.25]])trim(detailBox,"#f0e4ca",x,.585,z,.12,.043,.095);
 trim(detailBox,"#b4ab97",0,.54,-1.2,.85,.16,.44);trim(detailBox,"#e1d6b5",0,.67,-1.37,.89,.32,.12,Math.PI*.04);
 const trimGeometry=mergeGeometries(detailParts,false);detailParts.forEach(g=>g.dispose());[detailBox,detailTube,detailSphere,detailRing].forEach(g=>g.dispose());
 if(!trimGeometry)throw new Error("Player boat trim geometry could not be merged");const detailMesh=new T.Mesh(trimGeometry,hullMat);detailMesh.name="AMK boat finishing details";detailMesh.receiveShadow=true;hull.group.add(detailMesh);
 const trimTriangles=trimGeometry.getAttribute("position").count/3;
 const dockRing=new T.Mesh(new T.RingGeometry(.72,.88,32),new T.MeshBasicMaterial({color:"#dbb76a",transparent:true,opacity:.91,side:T.DoubleSide,depthWrite:false}));dockRing.rotation.x=-Math.PI/2;dockRing.position.set(boatPier.x,heightAt(boatPier.x,boatPier.z)+.16,boatPier.z);scene.add(dockRing);
 const mooring=new T.Mesh(new T.RingGeometry(1.45,1.67,36),new T.MeshBasicMaterial({color:"#d5c17f",transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}));mooring.rotation.x=-Math.PI/2;mooring.position.set(boatSpawn.x,-.045,boatSpawn.z);mooring.visible=false;scene.add(mooring);
 const wake=new T.Group();const foam=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{clock:{value:0},strength:{value:.4}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec2 vUv;uniform float clock;uniform float strength;void main(){float edge=smoothstep(0.,.25,vUv.x)*(1.-smoothstep(.75,1.,vUv.x));float fade=pow(1.-vUv.y,1.55);float ripple=.68+.32*sin(vUv.y*24.-clock*4.+vUv.x*9.);gl_FragColor=vec4(.76,.91,.92,edge*fade*ripple*strength);}`});
 // V-shaped wake is a pair of feathered, tapering low-cost river strips.
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute([-.25,0,0,-.54,0,0,-2.5,0,7,-2.8,0,7, .25,0,0,.54,0,0,2.5,0,7,2.8,0,7],3));g.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,0,1,1,1,0,0,1,0,0,1,1,1],2));g.setIndex([0,1,2,1,3,2,4,6,5,5,6,7]);wake.add(new T.Mesh(g,foam));scene.add(wake);wake.visible=false;
 function update(p:BoatPose,seconds:number,occupied:boolean,reduced:boolean){const b=boatBob(p.x,p.z,seconds,reduced);hull.group.position.set(p.x,-.07+b.y,p.z);hull.group.rotation.set(b.pitch,p.yaw+Math.PI,b.roll);wake.rotation.y=p.yaw+(p.speed<0?Math.PI:0);wake.position.set(p.x+Math.sin(wake.rotation.y)*1.95,-.095,p.z+Math.cos(wake.rotation.y)*1.95);wake.visible=occupied&&Math.abs(p.speed)>.5;wake.scale.z=Math.max(.15,Math.min(1.5,Math.abs(p.speed)/5));foam.uniforms.clock.value=reduced?0:seconds%3600;foam.uniforms.strength.value=Math.min(.70,.16+Math.abs(p.speed)*.045);dockRing.visible=!occupied;mooring.visible=occupied;return {wakeVisible:wake.visible,staticWake:reduced,reverseWake:p.speed<0,wakeYaw:wake.rotation.y,wakePhase:foam.uniforms.clock.value,wakeOffset:Math.hypot(wake.position.x-p.x,wake.position.z-p.z)}}
 return {root:hull.group,update,trimTriangles};
}
