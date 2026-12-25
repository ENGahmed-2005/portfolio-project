import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {servicesWorkshopSite as site,servicesWorkshopForecourt as court,servicesWorkshopNiches as niches} from "@/lib/cityServicesWorkshopData";

/** The scope workshop uses original procedural signage and a modern
 * limestone/earth-toned facade with a sheltered workbench. */
type Batch="stone"|"metal"|"glass"|"ink"|"leaf";
const clay="#9d624c",slate="#283f37",wood="#ab784a",ochre="#c59c57",ivory="#e7dcc5";
function signAtlas(){
 const c=document.createElement("canvas");c.width=c.height=1024;const g=c.getContext("2d")!;
 const rows=[
  ["#283f37","AMK · CLIENT BRIEF WORKSHOP","ورشة تحديد نطاق المشروع","FICTIONAL BRIEFS · BUILD / REVIEW"],
  ["#734a3b","DASHBOARDS","لوحات التحكم","STAFF WORKFLOW"],
  ["#32574c","LANDING PAGES","صفحات الهبوط","CLEAR VALUE & ACTION"],
  ["#375664","PRODUCT UI","واجهات المنتجات","RESPONSIVE / RTL"]
 ];
 for(let i=0;i<rows.length;i++){const [bg,en,ar,sub]=rows[i],y=i*256;g.fillStyle=bg;g.fillRect(0,y,1024,256);g.strokeStyle="#d7b370";g.lineWidth=4;g.strokeRect(16,y+16,992,224);g.textAlign="center";g.textBaseline="middle";g.direction="ltr";g.fillStyle="#fff3d9";g.font="bold 55px Arial,sans-serif";g.fillText(en,512,y+60,940);g.direction="rtl";g.font="bold 58px Arial,sans-serif";g.fillText(ar,512,y+132,950);g.direction="ltr";g.fillStyle="#e4daba";g.font="bold 30px Arial";g.fillText(sub,512,y+195,930)}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex
}
function masonry(){
 const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d")!;g.fillStyle="#b8b09e";g.fillRect(0,0,256,256);
 let seed=89;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let r=0;r<8;r++)for(let i=-1;i<5;i++){const x=i*64+(r%2?32:0),y=r*32,v=219+Math.floor(rnd()*17);g.fillStyle=`rgb(${v},${v-8},${v-19})`;g.fillRect(x+.5,y+.8,62.7,30.3);for(let p=0;p<20;p++){g.fillStyle=p%2?"#786b5413":"#fff5d92a";g.fillRect(x+2+rnd()*58,y+2+rnd()*27,1+rnd()*3,1)}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t
}
export function addCityServicesWorkshop(scene:T.Object3D){
 const root=new T.Group();root.name="AMK / fictional scope workshop";scene.add(root);const atlas=signAtlas(),stone=masonry();
 const mats:Record<Batch,T.MeshStandardMaterial>={stone:new T.MeshStandardMaterial({vertexColors:true,map:stone,roughness:.92}),metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.12}),glass:new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.2,emissive:"#efc286",emissiveIntensity:0}),ink:new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.92}),leaf:new T.MeshStandardMaterial({vertexColors:true,roughness:.9})};
 const parts:Record<Batch,T.BufferGeometry[]>={stone:[],metal:[],glass:[],ink:[],leaf:[]};
 const all=[new T.BoxGeometry(1,1,1),new T.PlaneGeometry(1,1),new T.IcosahedronGeometry(.5,1),new T.CylinderGeometry(.5,.5,1,12)];
 const [cube,plane,leaf,cyl]=all.map(g=>g.index?g.toNonIndexed():g.clone());const m=new T.Matrix4(),v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),color=new T.Color();
 function add(g:T.BufferGeometry,b:Batch,hex:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,row?:number){
  m.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));const k=g.clone().applyMatrix4(m),uv=k.getAttribute("uv"),norm=k.getAttribute("normal"),n=k.getAttribute("position").count;color.set(hex);const col=new Float32Array(n*3);
  for(let i=0;i<n;i++){col.set([color.r,color.g,color.b],i*3);if(row!==undefined)uv.setY(i,(3-row+.012+uv.getY(i)*.976)/4);else if(b==="stone")uv.setXY(i,uv.getX(i)*(Math.abs(norm.getX(i))>.5?d:w)/2.8,uv.getY(i)*(Math.abs(norm.getY(i))>.5?d:h)/2.8)}
  k.setAttribute("color",new T.BufferAttribute(col,3));parts[b].push(k)
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,b,c,x,y,z,w,h,d);
 const flat=(b:Batch,c:string,x:number,y:number,z:number,w:number,d:number)=>add(plane,b,c,x,y,z,w,d,1,-Math.PI/2);
 const sign=(i:number,x:number,y:number,z:number,w:number,h:number)=>add(plane,"ink","#fff",x,y,z,w,h,1,0,-Math.PI/2,0,i);
 const {x,z,front:f}=site;
 // Strong carved street-level plinth, taller masonry wings and a recessed roof room.
 box("stone","#d0bca0",x,.32,z,13,.42,13);box("stone","#dbc9ab",x,1.90,z,13,3.55,13);
 box("stone","#d8c6a5",x,6.17,z-4.22,13,4.96,4.56);
 box("stone","#e4d4b9",x,6.17,z+4.22,13,4.96,4.56);
 box("metal",slate,x,6.17,z,13,4.96,3.88);
 box("stone",ivory,x,8.77,z,13.14,.29,13.14);
 box("metal",clay,x,9.01,z,13.18,.18,13.18);
 box("metal",slate,60.05,9.74,z,8.8,1.45,7.8);
 for(let i=0;i<7;i++)box("glass","#76988a",55.63,9.77,z-3.17+i*1.05,.06,1.03,.94);
 box("metal",ochre,60.05,10.51,z,8.98,.15,7.98);
 // A wide shadowed entrance and a sculpted warm metal screen over the second floor.
 box("metal",slate,f-.075,1.84,z,.15,3.33,6.38);
 box("glass","#6f9082",f-.16,1.90,z,.065,2.93,3.48);
 box("metal",wood,f-.205,2.0,z,.09,3.15,.075);
 box("metal",clay,51.55,3.47,z,2.0,.31,6.6);
 box("metal",ochre,50.52,3.48,z,.10,.21,6.72);
 for(let i=0;i<15;i++)box("metal",wood,51.54,3.28,z-3.15+i*.45,1.98,.09,.065);
 for(const [cz,w] of [[z-4.17,3.6],[z-.1,3.65],[z+4.19,3.6]]){
  box("metal",slate,f-.05,5.90,cz,.12,2.76,w);
  box("glass","#6c8f84",f-.132,5.9,cz,.055,2.38,w-.28);
  for(let j=0;j<7;j++)add(cube,"metal",j%2?ochre:clay,f-.25,5.9,cz-w/2+.18+j*(w-.36)/6,.21,2.53,.08,0,0,0);
 }
 sign(0,f-.34,7.75,z,11.65,1.04);
 // Three service boards, above the sheltered workshop desk and beside the entrance.
 for(const [i,dz,col] of [[1,-4.62,clay],[2,4.62,slate]] as const){
  box("metal",col,f-.06,1.92,z+dz,.1,2.65,2.7);sign(i,f-.15,1.99,z+dz,2.58,1.25);
 }
 sign(3,f-.30,4.18,z,4.92,.68);
 // Layered side glazing with asymmetric solid piers, terrace trim.
 for(const side of [-1,1]){const zz=z+side*6.51;for(let j=0;j<5;j++){const xx=53.82+j*2.52;box("metal",slate,xx,5.86,zz,2.08,2.41,.10);box("glass","#7b9a8d",xx,5.86,zz+side*.075,1.82,2.08,.06);box("metal",ochre,xx,5.86,zz+side*.11,.07,2.13,.085)}}
 flat("stone","#e4d2b2",(court.minX+court.maxX)/2,.160,z,court.maxX-court.minX,court.maxZ-court.minZ);
 for(let j=0;j<10;j++)flat("metal","#ad8c57",49.06,.164,z-5.6+j*1.24,.18,.93);
 for(const n of niches){box("metal",slate,n.x,.39,n.z,n.w,.5,n.d);box("metal",ochre,n.x,.66,n.z,n.w+.05,.11,n.d+.05);box("stone",ivory,n.x,.72,n.z,n.w-.17,.055,n.d-.14);
  for(const dz of [-.67,.67]){add(cyl,"metal","#987655",n.x,.83,n.z+dz,.44,.35,.44);add(leaf,"leaf","#567e58",n.x,1.16,n.z+dz,.76,.64,.78);add(leaf,"leaf","#688d63",n.x+.08,1.38,n.z+dz,.56,.48,.59)}
  box("metal",wood,n.x,.70,n.z,n.w-.22,.12,.65)
 }
 let triangles=0;for(const b of Object.keys(parts) as Batch[]){const list=parts[b];if(!list.length)continue;const g=mergeGeometries(list);for(const e of list)e.dispose();if(!g)continue;triangles+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,mats[b]);mesh.castShadow=b!=="ink"&&b!=="glass";mesh.receiveShadow=true;root.add(mesh)}
 for(const g of [...all,cube,plane,leaf,cyl])g.dispose();
 return {textures:[atlas,stone],windowMaterial:mats.glass,stats:{triangles}}
}
