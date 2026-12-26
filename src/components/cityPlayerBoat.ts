import * as T from "three";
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
 const dockRing=new T.Mesh(new T.RingGeometry(.72,.88,32),new T.MeshBasicMaterial({color:"#dbb76a",transparent:true,opacity:.91,side:T.DoubleSide,depthWrite:false}));dockRing.rotation.x=-Math.PI/2;dockRing.position.set(boatPier.x,heightAt(boatPier.x,boatPier.z)+.16,boatPier.z);scene.add(dockRing);
 const mooring=new T.Mesh(new T.RingGeometry(1.45,1.67,36),new T.MeshBasicMaterial({color:"#d5c17f",transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}));mooring.rotation.x=-Math.PI/2;mooring.position.set(boatSpawn.x,-.045,boatSpawn.z);mooring.visible=false;scene.add(mooring);
 const wake=new T.Group();const foam=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{clock:{value:0},strength:{value:.4}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec2 vUv;uniform float clock;uniform float strength;void main(){float edge=smoothstep(0.,.25,vUv.x)*(1.-smoothstep(.75,1.,vUv.x));float fade=pow(1.-vUv.y,1.55);float ripple=.68+.32*sin(vUv.y*24.-clock*4.+vUv.x*9.);gl_FragColor=vec4(.76,.91,.92,edge*fade*ripple*strength);}`});
 // V-shaped wake is a pair of feathered, tapering low-cost river strips.
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute([-.25,0,0,-.54,0,0,-2.5,0,7,-2.8,0,7, .25,0,0,.54,0,0,2.5,0,7,2.8,0,7],3));g.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,0,1,1,1,0,0,1,0,0,1,1,1],2));g.setIndex([0,1,2,1,3,2,4,6,5,5,6,7]);wake.add(new T.Mesh(g,foam));scene.add(wake);wake.visible=false;
 function update(p:BoatPose,seconds:number,occupied:boolean,reduced:boolean){const b=boatBob(p.x,p.z,seconds,reduced);hull.group.position.set(p.x,-.07+b.y,p.z);hull.group.rotation.set(b.pitch,p.yaw+Math.PI,b.roll);wake.rotation.y=p.yaw+(p.speed<0?Math.PI:0);wake.position.set(p.x+Math.sin(wake.rotation.y)*1.95,-.095,p.z+Math.cos(wake.rotation.y)*1.95);wake.visible=occupied&&Math.abs(p.speed)>.5;wake.scale.z=Math.max(.15,Math.min(1.5,Math.abs(p.speed)/5));foam.uniforms.clock.value=reduced?0:seconds%3600;foam.uniforms.strength.value=Math.min(.70,.16+Math.abs(p.speed)*.045);dockRing.visible=!occupied;mooring.visible=occupied;return {wakeVisible:wake.visible,staticWake:reduced,reverseWake:p.speed<0,wakeYaw:wake.rotation.y,wakePhase:foam.uniforms.clock.value,wakeOffset:Math.hypot(wake.position.x-p.x,wake.position.z-p.z)}}
 return {root:hull.group,update};
}
