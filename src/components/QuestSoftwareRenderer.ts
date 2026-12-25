// Lightweight original CPU polygon renderer for browsers without WebGL.
// Uses the identical Three.js geometry, object transforms and orthographic camera,
// so camera orbit and ray-based picking still work. This is not a 2D sprite map.
import * as THREE from "three";
type Face={x0:number;y0:number;x1:number;y1:number;x2:number;y2:number;depth:number;layer:number;color:string;opacity:number};
type Color=[number,number,number];
const light=new THREE.Vector3(-.45,.86,.35).normalize();
const fill=new THREE.Vector3(.6,.6,-.5).normalize();
export class QuestSoftwareRenderer{
 private ctx:CanvasRenderingContext2D;
 private canvas:HTMLCanvasElement;
 private dpr=1;
 private width=1;private height=1;
 private faces:Face[]=[];
 private colors=new Map<THREE.Material,Color>();
 private vp=new THREE.Matrix4();
 private matrix=new THREE.Matrix4();private modelProjection=new THREE.Matrix4();private normalMatrix=new THREE.Matrix3();
 private instance=new THREE.Matrix4();
 private normal=new THREE.Vector3();
 public shadowMap={enabled:false,type:0};
 public outputColorSpace="";
 public toneMapping=0;
 public toneMappingExposure=1;
 public readonly software=true;
 constructor(canvas:HTMLCanvasElement){
  const c=canvas.getContext("2d",{alpha:false});
  if(!c)throw new Error("Canvas 2D unavailable");
  this.ctx=c;this.canvas=canvas;
 }
 setPixelRatio(ratio:number){this.dpr=Math.min(1.15,ratio)}
 setSize(w:number,h:number,_style=false){this.width=Math.max(1,Math.round(w*this.dpr));this.height=Math.max(1,Math.round(h*this.dpr));this.canvas.width=this.width;this.canvas.height=this.height}
 dispose(){this.faces=[];this.colors.clear()}
 private project(x:number,y:number,z:number,e:number[]):[number,number,number]{
  const wx=e[3]*x+e[7]*y+e[11]*z+e[15],ix=wx?1/wx:1;
  return [(e[0]*x+e[4]*y+e[8]*z+e[12])*ix*.5*this.width+this.width*.5, (1-(e[1]*x+e[5]*y+e[9]*z+e[13])*ix)*.5*this.height, (e[2]*x+e[6]*y+e[10]*z+e[14])*ix];
 }
 private mesh(mesh:THREE.Mesh,world:THREE.Matrix4){
  const mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
  if(!mat||!mat.visible)return;
  const geo=mesh.geometry as THREE.BufferGeometry;
  const pos=geo.getAttribute("position"),normal=geo.getAttribute("normal"),index=geo.index;
  if(!pos)return;
  const basic=mat instanceof THREE.MeshBasicMaterial;
  const standard=mat instanceof THREE.MeshStandardMaterial;
  const color=(basic||standard)?mat.color:new THREE.Color(0x819380);
  const rgb=color.clone().convertLinearToSRGB();
  const emissive=standard?Math.min(.2,mat.emissiveIntensity*.16):0;
  const base:Color=[rgb.r*255,rgb.g*255,rgb.b*255];
  this.modelProjection.multiplyMatrices(this.vp,world);const e=this.modelProjection.elements;
  this.normalMatrix.getNormalMatrix(world);
  // Project every unique vertex only once per object / instance.
  const px=new Float32Array(pos.count*3);
  for(let v=0;v<pos.count;v++){const p=this.project(pos.getX(v),pos.getY(v),pos.getZ(v),e);px[v*3]=p[0];px[v*3+1]=p[1];px[v*3+2]=p[2]}
  const n=index?index.count:pos.count;
  for(let i=0;i<n;i+=3){
   const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
   if(c>=pos.count||b>=pos.count)continue;
   const ia=a*3,ib=b*3,ic=c*3;
   const x0=px[ia],y0=px[ia+1],x1=px[ib],y1=px[ib+1],x2=px[ic],y2=px[ic+1];
   const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);
   if((mat.side!==THREE.DoubleSide&&area>=0)||Math.abs(area)<.03)continue;
   if(Math.max(x0,x1,x2)<-5||Math.min(x0,x1,x2)>this.width+5||Math.max(y0,y1,y2)<-5||Math.min(y0,y1,y2)>this.height+5)continue;
   let intensity=1;
   if(!basic&&normal){
    this.normal.set((normal.getX(a)+normal.getX(b)+normal.getX(c))/3,(normal.getY(a)+normal.getY(b)+normal.getY(c))/3,(normal.getZ(a)+normal.getZ(b)+normal.getZ(c))/3).applyMatrix3(this.normalMatrix).normalize();
    intensity=.58+.38*Math.max(0,this.normal.dot(light))+.13*Math.max(0,this.normal.dot(fill))+emissive;
   }
   const channel=(v:number)=>Math.min(255,Math.max(0,Math.round(v*intensity)));
   this.faces.push({x0,y0,x1,y1,x2,y2,depth:(px[ia+2]+px[ib+2]+px[ic+2])/3,layer:Number(mesh.userData.cpuLayer??0),color:`rgb(${channel(base[0])},${channel(base[1])},${channel(base[2])})`,opacity:mat.transparent?mat.opacity:1});
  }
 }
 render(scene:THREE.Scene,camera:THREE.Camera){
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  this.faces.length=0;
  scene.traverseVisible(o=>{
   if(o instanceof THREE.InstancedMesh){
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,this.instance);this.matrix.multiplyMatrices(o.matrixWorld,this.instance);this.mesh(o,this.matrix)}
   }else if(o instanceof THREE.Mesh)this.mesh(o,o.matrixWorld);
  });
  this.faces.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);
  const c=this.ctx;c.globalAlpha=1;
  c.fillStyle=scene.background instanceof THREE.Color?"#"+scene.background.getHexString():"#22372f";c.fillRect(0,0,this.width,this.height);
  let lastColor="",lastOpacity=1;
  c.lineWidth=.52;
  for(const f of this.faces){
   if(f.color!==lastColor){c.fillStyle=f.color;c.strokeStyle=f.color;lastColor=f.color}
   if(f.opacity!==lastOpacity){c.globalAlpha=f.opacity;lastOpacity=f.opacity}
   c.beginPath();c.moveTo(f.x0,f.y0);c.lineTo(f.x1,f.y1);c.lineTo(f.x2,f.y2);c.closePath();c.fill();
   if(f.opacity>=.99)c.stroke();
  }
  c.globalAlpha=1;
 }
}
