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
 private cacheKey="";
 private background:HTMLCanvasElement|null=null;
 private staticRoom:HTMLCanvasElement|null=null;
 private bands:{canvas:HTMLCanvasElement,left:number,top:number}[]=[];
 private depthMin=0;private depthStep=1;
 private dynamicRoots:THREE.Object3D[]=[];
 private pendingFaces:Face[][]=[];
 private bandCount=22;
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
 setSize(w:number,h:number,_style=false){
  const width=Math.max(1,Math.round(w*this.dpr)),height=Math.max(1,Math.round(h*this.dpr));
  if(width===this.width&&height===this.height&&this.canvas.width===width&&this.canvas.height===height)return;
  this.width=width;this.height=height;this.canvas.width=width;this.canvas.height=height;this.cacheKey="";
 }
 dispose(){this.faces=[];this.clearCache()}
 private clearCache(){
  if(this.background){this.background.width=0;this.background.height=0;this.background=null}
  if(this.staticRoom){this.staticRoom.width=0;this.staticRoom.height=0;this.staticRoom=null}
  for(const b of this.bands){b.canvas.width=0;b.canvas.height=0}
  this.bands=[];this.dynamicRoots=[];this.pendingFaces=[];this.cacheKey="";
 }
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
 private addMesh(o:THREE.Object3D){
  if(o instanceof THREE.InstancedMesh){
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,this.instance);this.matrix.multiplyMatrices(o.matrixWorld,this.instance);this.mesh(o,this.matrix)}
  }else if(o instanceof THREE.Mesh)this.mesh(o,o.matrixWorld);
 }
 private drawFaces(c:CanvasRenderingContext2D,faces:Face[]){
  let lastColor="",lastOpacity=1;c.globalAlpha=1;c.lineWidth=.52;
  for(const f of faces){
   if(f.color!==lastColor){c.fillStyle=f.color;c.strokeStyle=f.color;lastColor=f.color}
   if(f.opacity!==lastOpacity){c.globalAlpha=f.opacity;lastOpacity=f.opacity}
   c.beginPath();c.moveTo(f.x0,f.y0);c.lineTo(f.x1,f.y1);c.lineTo(f.x2,f.y2);c.closePath();c.fill();
   if(f.opacity>=.99)c.stroke();
  }
  c.globalAlpha=1;
 }
 private band(depth:number){return Math.max(0,Math.min(this.bandCount-1,Math.floor((depth-this.depthMin)/this.depthStep)))}
 private makeCanvas(w:number,h:number){const c=document.createElement("canvas");c.width=w;c.height=h;return c}
 private rebuild(scene:THREE.Scene,revision:string){
  this.clearCache();this.faces.length=0;
  // Dynamic avatar and its contact shadow are not projected with the static room.
  const walk=(node:THREE.Object3D)=>{
   if(!node.visible)return;
   if(node.userData.cpuDynamic){this.dynamicRoots.push(node);return}
   this.addMesh(node);node.children.forEach(walk);
  };
  walk(scene);
  const floor=this.faces.filter(f=>f.layer<0).sort((a,b)=>a.layer-b.layer||b.depth-a.depth);
  const props=this.faces.filter(f=>f.layer>=0).sort((a,b)=>b.depth-a.depth);
  this.background=this.makeCanvas(this.width,this.height);
  const bg=this.background.getContext("2d")!;
  bg.fillStyle=scene.background instanceof THREE.Color?"#"+scene.background.getHexString():"#22372f";bg.fillRect(0,0,this.width,this.height);this.drawFaces(bg,floor);
  this.depthMin=props.length?props[props.length-1].depth-.002:-1;
  const max=props.length?props[0].depth+.002:1;
  this.depthStep=Math.max(.001,(max-this.depthMin)/this.bandCount);
  const groups:Face[][]=Array.from({length:this.bandCount},()=>[]);
  for(const f of props)groups[this.band(f.depth)].push(f);
  // Pre-render static props to tightly cropped transparent depth slices.
  // This preserves occlusion with the moving avatar without projecting and
  // painting hundreds of fixed tiles and props on every keyboard input.
  this.bands=groups.map(group=>{
   if(!group.length)return{canvas:this.makeCanvas(1,1),left:0,top:0};
   let left=this.width,right=0,top=this.height,bottom=0;
   for(const f of group){left=Math.min(left,f.x0,f.x1,f.x2);right=Math.max(right,f.x0,f.x1,f.x2);top=Math.min(top,f.y0,f.y1,f.y2);bottom=Math.max(bottom,f.y0,f.y1,f.y2)}
   left=Math.max(0,Math.floor(left)-2);top=Math.max(0,Math.floor(top)-2);
   const w=Math.max(1,Math.min(this.width,Math.ceil(right)+2)-left),h=Math.max(1,Math.min(this.height,Math.ceil(bottom)+2)-top);
   const canvas=this.makeCanvas(w,h),ctx=canvas.getContext("2d")!;ctx.translate(-left,-top);this.drawFaces(ctx,group);return{canvas,left,top}
  });
  // A flattened static image is reused for the untouched part of each frame.
  this.staticRoom=this.makeCanvas(this.width,this.height);
  const room=this.staticRoom.getContext("2d")!;
  room.drawImage(this.background,0,0);
  for(let i=this.bands.length-1;i>=0;i--){const layer=this.bands[i];room.drawImage(layer.canvas,layer.left,layer.top)}
  this.cacheKey=revision;
 }
 render(scene:THREE.Scene,camera:THREE.Camera,revision=""){
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(!this.background||this.cacheKey!==revision)this.rebuild(scene,revision);
  this.faces.length=0;
  for(const root of this.dynamicRoots)root.traverseVisible(o=>this.addMesh(o));
  const c=this.ctx;c.globalAlpha=1;
  if(this.staticRoom)c.drawImage(this.staticRoom,0,0);
  if(!this.faces.length||!this.background)return;
  let minX=this.width,minY=this.height,maxX=0,maxY=0;
  for(const f of this.faces){minX=Math.min(minX,f.x0,f.x1,f.x2);minY=Math.min(minY,f.y0,f.y1,f.y2);maxX=Math.max(maxX,f.x0,f.x1,f.x2);maxY=Math.max(maxY,f.y0,f.y1,f.y2)}
  const left=Math.max(0,Math.floor(minX)-3),top=Math.max(0,Math.floor(minY)-3);
  const right=Math.min(this.width,Math.ceil(maxX)+3),bottom=Math.min(this.height,Math.ceil(maxY)+3);
  const w=right-left,h=bottom-top;if(w<=0||h<=0)return;
  // Only the avatar's small footprint needs exact depth compositing; elsewhere
  // the static room is already correct. Crop both the background and intersecting
  // depth-band images rather than repainting the entire viewport 22 times.
  c.save();c.beginPath();c.rect(left,top,w,h);c.clip();
  c.drawImage(this.background,left,top,w,h,left,top,w,h);
  this.drawFaces(c,this.faces.filter(f=>f.layer<0).sort((a,b)=>a.layer-b.layer||b.depth-a.depth));
  this.pendingFaces=Array.from({length:this.bandCount},()=>[]);
  for(const f of this.faces)if(f.layer>=0)this.pendingFaces[this.band(f.depth)].push(f);
  for(let i=this.bandCount-1;i>=0;i--){
   const layer=this.bands[i];if(layer){
    const x=Math.max(left,layer.left),y=Math.max(top,layer.top);
    const rw=Math.min(right,layer.left+layer.canvas.width)-x,rh=Math.min(bottom,layer.top+layer.canvas.height)-y;
    if(rw>0&&rh>0)c.drawImage(layer.canvas,x-layer.left,y-layer.top,rw,rh,x,y,rw,rh);
   }
   const dynamic=this.pendingFaces[i];if(dynamic.length)this.drawFaces(c,dynamic.sort((a,b)=>b.depth-a.depth));
  }
  c.restore();
 }
}
