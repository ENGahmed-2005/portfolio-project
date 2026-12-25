import * as T from "three";
import {arenaSite,type GlitchKind,type GlitchIntent,type ArenaStatus} from "./cityArenaV2";

/** Original, nonviolent software-debugging plaza. No geographical claim,
 * external assets or changes to simulated movement, radius or rewards. */
export const arenaGlitchPalette:Record<GlitchKind,string>={
 tracker:"#eac174",runner:"#ff9e71",buffer:"#8bd2ae",orbiter:"#9dcdf4"
};
const shade="#263e46",ink="#1a2d32";
function floorTexture(){
 const c=document.createElement("canvas");c.width=c.height=768;const g=c.getContext("2d")!,h=384,r=h-2;
 const gradient=g.createRadialGradient(h-90,h-90,0,h,h,r);
 gradient.addColorStop(0,"#596b68");gradient.addColorStop(.57,"#435d5c");gradient.addColorStop(1,"#2c4749");
 g.fillStyle=gradient;g.fillRect(0,0,768,768);
 let seed=2919;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 // Matte mineral texture; local generation, not a photograph or external fetch.
 for(let i=0;i<4800;i++){let x=rand()*768,y=rand()*768;g.fillStyle=i%2?"#dacbad12":"#0a212817";g.fillRect(x,y,.7+rand()*2.1,.55+rand()*1.1)}
 const ring=(radius:number,color:string,width:number,dash:number[]=[])=>
 {g.beginPath();g.arc(h,h,radius,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.stroke();g.setLineDash([])};
 // Sandstone edge band, modular expansion joints and inset circuit traces.
 ring(r-12,"#20383d",23);ring(r-24,"#91a8a0",2);ring(r-5,"#ad9675",3);
 for(let i=0;i<32;i++){const a=i*Math.PI/16;g.beginPath();g.moveTo(h+Math.cos(a)*(r-24),h+Math.sin(a)*(r-24));g.lineTo(h+Math.cos(a)*(r-1),h+Math.sin(a)*(r-1));g.strokeStyle="#748b88";g.lineWidth=1.8;g.stroke()}
 // Same scale as the actual arena radar; the rings are visual guides only.
 ring(145.7,"#93c8ba7f",2.8,[6,5]);ring(291.4,"#b9d0be55",2.2,[6,7]);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,co=Math.cos(a),si=Math.sin(a),pt=(radius:number,w=0)=>[h+co*radius-si*w,h+si*radius+co*w];
  const p0=pt(74),p1=pt(164),p2=pt(194,(i%2?1:-1)*25),p3=pt(328,(i%2?1:-1)*25);
  g.beginPath();g.moveTo(p0[0],p0[1]);for(const p of [p1,p2,p3])g.lineTo(p[0],p[1]);g.strokeStyle="#9bc9b35b";g.lineWidth=4;g.stroke();g.strokeStyle="#243d4090";g.lineWidth=1.4;g.stroke();
  for(const [x,y] of [p0,p3]){g.fillStyle="#b8c6b882";g.beginPath();g.arc(x,y,4.5,0,Math.PI*2);g.fill()}
 }
 ring(73,"#b2c8b0a0",3.5);ring(65,"#253e43",2);
 g.fillStyle="#bbd2bd";g.textBaseline="middle";g.textAlign="center";g.font="bold 30px Arial,sans-serif";g.fillText("AMK",h,h-10);
 g.fillStyle="#91c2b5";g.font="bold 12px Arial,sans-serif";g.fillText("DEBUG LAB",h,h+20);
 for(const [angle,txt] of [[0,"01"],[Math.PI/2,"02"],[Math.PI,"03"],[Math.PI*1.5,"04"]] as [number,string][]){
  g.save();g.translate(h+Math.cos(angle)*317,h+Math.sin(angle)*317);g.rotate(angle+Math.PI/2);g.fillStyle="#cbd9c8a0";g.font="bold 24px Arial,sans-serif";g.fillText(txt,0,0);g.restore()
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex;
}
export type DebugGlitchVisual={root:T.Group;set:(kind:GlitchKind,intent:GlitchIntent,hp:number)=>void;kind:()=>GlitchKind};
export function createCityArenaScenery(scene:T.Scene){
 const root=new T.Group();root.name="AMK software debugging plaza";scene.add(root);
 const floor=floorTexture(),pad=new T.Mesh(new T.CircleGeometry(arenaSite.radius,80),new T.MeshStandardMaterial({map:floor,color:"#dcded4",roughness:.91}));pad.rotation.x=-Math.PI/2;pad.position.set(arenaSite.x,.18,arenaSite.z);pad.receiveShadow=true;root.add(pad);
 // Same eight original positions, now ordinary compact marker pylons.
 const post=new T.BoxGeometry(.32,.98,.32),cap=new T.BoxGeometry(.36,.15,.36),base=new T.BoxGeometry(.40,.08,.40);
 const postMat=new T.MeshStandardMaterial({color:ink,roughness:.75}),baseMat=new T.MeshStandardMaterial({color:"#788974",roughness:.89});
 const markerMat=new T.MeshStandardMaterial({color:"#8ab8ae",roughness:.34,emissive:"#73c9ae",emissiveIntensity:.34});
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,x=arenaSite.x+Math.cos(a)*13.15,z=arenaSite.z+Math.sin(a)*13.15;
  for(const [geo,y,mat] of [[base,.04,baseMat],[post,.55,postMat],[cap,1.07,markerMat]] as const){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=-a;o.castShadow=true;o.receiveShadow=true;root.add(o)}
 }
 let stageSignature="";
 function setStage(wave:number,status:ArenaStatus,warning:boolean){
  const key=wave+":"+status+":"+warning;if(key===stageSignature)return;stageSignature=key;
  const color=status==="won"?"#d8cc91":warning?"#f4b67d":wave===3?"#9cc5e5":wave===2?"#b3d8bb":"#7fbdb2";
  markerMat.color.set(color);markerMat.emissive.set(color);markerMat.emissiveIntensity=status==="playing"?.46:status==="won"?.66:.18;
 }
 // Abstract geometric software glitches: shape and hue match radar,
 // with no damage detail or weapon imagery. Shared geometries are reused.
 const cube=new T.BoxGeometry(.72,.72,.72),diamond=new T.OctahedronGeometry(.55,0),wedge=new T.ConeGeometry(.53,.91,3,1);
 wedge.rotateX(Math.PI/2);
 const bufferBlock=new T.BoxGeometry(.79,.28,.79),orb=new T.IcosahedronGeometry(.48,0);
 const coreRing=new T.TorusGeometry(.62,.055,6,20),outerRing=new T.TorusGeometry(.72,.043,6,24),small=new T.BoxGeometry(.13,.12,.13);
 const shell=new T.MeshStandardMaterial({color:shade,roughness:.64,metalness:.09});
 const glitches:DebugGlitchVisual[]=[];
 for(let i=0;i<9;i++){
  const group=new T.Group();group.name="abstract software glitch "+i;group.visible=false;scene.add(group);
  const colored=new T.MeshStandardMaterial({color:"#eac174",roughness:.42,metalness:.13,emissive:"#eac174",emissiveIntensity:.29});
  const line=new T.MeshBasicMaterial({color:"#eac174"});
  const models:Record<GlitchKind,T.Group>={tracker:new T.Group(),runner:new T.Group(),buffer:new T.Group(),orbiter:new T.Group()};
  function put(parent:T.Group,geo:T.BufferGeometry,material:T.Material,x=0,y=0,z=0){
   const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=false;parent.add(m);return m;
  }
  // Tracker = beveled-looking cubic packet with four corner contacts.
  put(models.tracker,cube,colored,0,.63,0).rotation.set(.1,.28,.05);
  for(const [x,z] of [[-.40,-.40],[.40,-.40],[.40,.40],[-.40,.40]])put(models.tracker,small,shell,x,.62,z);
  const tr=put(models.tracker,coreRing,line,0,.63,0);tr.rotation.x=Math.PI/2;
  // Runner = clearly directional triangular packet with a dark rear frame.
  put(models.runner,wedge,colored,0,.65,.09);put(models.runner,bufferBlock,shell,0,.53,-.29).scale.set(.74,.75,.56);
  // Buffer = two stacked modules, upper module only while it has two HP.
  const lower=put(models.buffer,bufferBlock,colored,0,.46,0);
  const upper=put(models.buffer,bufferBlock,colored,0,.84,0);put(models.buffer,small,shell,0,.66,.39).scale.set(3,.7,.7);
  // Orbiter = angular sphere inside a tilted floating orbit.
  put(models.orbiter,orb,colored,0,.68,0);
  const orbit=put(models.orbiter,coreRing,line,0,.68,0);orbit.rotation.set(.94,.4,.28);
  const floorHalo=put(group,outerRing,line,0,.16,0);floorHalo.rotation.x=Math.PI/2;
  for(const m of Object.values(models)){m.visible=false;group.add(m)}
  let lastKind:GlitchKind="tracker",last="";
  function set(kind:GlitchKind,intent:GlitchIntent,hp:number){
   const key=kind+":"+intent+":"+hp;if(key===last)return;last=key;lastKind=kind;
   for(const k of Object.keys(models) as GlitchKind[])models[k].visible=k===kind;
   const warning=intent==="warning"||intent==="dash",color=arenaGlitchPalette[kind];
   colored.color.set(color);colored.emissive.set(warning?"#eab98d":color);colored.emissiveIntensity=warning?.68:.24;
   line.color.set(warning?"#ffe3ac":color);upper.visible=hp>1;lower.position.y=hp>1?.46:.64;
  }
  glitches.push({root:group,set,kind:()=>lastKind});
 }
 return{root,textures:[floor],glitches,setStage,triangles:80+8*36};
}
