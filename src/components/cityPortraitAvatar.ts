import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
/** Original stylized visual interpretation of the already published portfolio portrait.
 * No photo texture, scan, face recognition or new asset request. Front is +Z.
 * Coordinates are rig-local metres around the existing Head joint. */
export function createPortraitHead(generic=false){
 const root=new T.Group();root.name=generic?"local-generic-head":"amk-portrait-head";
 const colors=[generic?"#ba8966":"#bb8761","#9c694f","#171514","#5a3d31","#e8d8c7","#24201d","#8b5648","#d19c76"];
 const mats=colors.map((color,i)=>new T.MeshStandardMaterial({color,roughness:i===4?.68:.87}));
 const groups=mats.map(()=>[] as T.BufferGeometry[]);
 function add(i:number,g:T.BufferGeometry){if(g.index){const raw=g;g=raw.toNonIndexed();raw.dispose()}groups[i].push(g)}
 function oval(i:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,segments=12){
  const g=new T.SphereGeometry(1,segments,8).scale(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);add(i,g)
 }
 // A narrower chin and a fuller cheek/temple line, shaped as smoothly shaded rings.
 const rings=[[ -.033,.036,.039,.024],[-.016,.058,.052,.020],[.025,.077,.073,.011],[.073,.087,.083,.003],[.112,.087,.079,-.002],[.151,.068,.067,-.005],[.171,.034,.034,-.005]];
 const pos:number[]=[],idx:number[]=[],uv:number[]=[];const sides=24;
 for(let j=0;j<rings.length;j++){const [y,rx,rz,d]=rings[j];for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2;pos.push(Math.cos(a)*rx,y,Math.sin(a)*rz+d);uv.push(i/sides,j/(rings.length-1));if(j+1<rings.length){const a=j*sides+i,b=j*sides+(i+1)%sides,c=a+sides,d=b+sides;idx.push(a,c,b,b,c,d)}}}
 const face=new T.BufferGeometry();face.setAttribute("position",new T.Float32BufferAttribute(pos,3));face.setAttribute("uv",new T.Float32BufferAttribute(uv,2));face.setIndex(idx);face.computeVertexNormals();add(0,face);
 oval(0,0,-.032,.021,.036,.009,.040);oval(0,0,.171,-.005,.034,.013,.034);
 for(const side of [-1,1]){
  oval(0,side*.086,.044,-.004,.014,.026,.019,0,0,side*.10);
  oval(1,side*.093,.045,.003,.007,.015,.010);
  // Restrained eye, brow and socket details, no cartoon eye proportions.
  oval(1,side*.035,.074,.075,.024,.010,.010,0,side*.15);
  oval(4,side*.035,.074,.080,.016,.0055,.005,0,side*.12);
  oval(5,side*.035,.074,.084,.0065,.0060,.0030);
  oval(2,side*.035,.089,.078,.024,.004,.006,0,side*.10,-side*.10);
  oval(7,side*.048,.052,.065,.020,.021,.009);
 }
 // Nose bridge, tip and lips follow the silhouette rather than using a portrait decal.
 oval(0,0,.058,.086,.012,.027,.013,-.15);oval(0,0,.039,.098,.017,.014,.016);for(const side of [-1,1])oval(1,side*.012,.032,.099,.006,.005,.004);
 oval(6,0,.008,.079,.022,.004,.007);oval(0,0,.001,.076,.021,.0035,.006);
 if(!generic){
  // The reference has a short moustache and a neatly edged jaw beard.
  for(const side of [-1,1]){
   oval(3,side*.013,.017,.081,.013,.004,.005,0,side*.10,side*.12);
   for(let j=0;j<6;j++){const t=j/5,x=side*(.027+.037*t),y=-.018+.046*t,z=.064-.020*t;oval(3,x,y,z,.008,.009,.004,0,side*.26,side*.66);}
  }
  oval(3,0,-.020,.067,.024,.006,.004);
 }
 // Short dark wavy cap with sculpted tufts; no hair geometry covering the eyes.
 const cap=new T.SphereGeometry(1,24,11,0,Math.PI*2,0,1.59).scale(.090,.090,.086).translate(0,.121,-.005);add(2,cap);
 for(let i=0;i<18;i++){
  const a=i*2.3999632297,r=.025+.045*Math.sqrt(i/18),x=Math.cos(a)*r,z=Math.sin(a)*r-.004,y=.168+.018*Math.max(0,1-r/.08);
  oval(2,x,y,z,.025,.018,.030,-.16,.25*Math.sin(a),.16*Math.cos(a),10)
 }
 for(let i=0;i<6;i++){const x=(i-2.5)*.022;oval(2,x,.139+.005*Math.cos(i),.068,.022,.021,.020,-.28,0,-.15,10)}
 for(let i=0;i<groups.length;i++){if(!groups[i].length)continue;const g=mergeGeometries(groups[i]);groups[i].forEach(v=>v.dispose());if(!g)throw Error("portrait geometry");const m=new T.Mesh(g,mats[i]);m.castShadow=true;m.receiveShadow=true;root.add(m)}
 return root
}

/** Replace only the player's generic face/hair, not the licensed body, rig or NPCs. */
export function applyPortraitToPlayer(scene:T.Object3D){
 const head=scene.getObjectByName("Head");if(!head)return false;
 const parts:T.Mesh[]=[];scene.traverse(o=>{if(o instanceof T.Mesh){const m=Array.isArray(o.material)?o.material:[o.material];if(m.length&&m.every(v=>["Face_Casual_Man","Hair_Black"].includes(v.name)))parts.push(o)}});
 if(parts.length<2)return false;
 const portrait=createPortraitHead();head.add(portrait);for(const p of parts)p.visible=false;
 return true;
}
