import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

type Finish="wood"|"matte"|"metal"|"paper";
const ink="#294b44",brass="#c6ac70",paper="#eee5cc";
/** Designed for the existing 4.6x1.45m desk. All objects are visual-only. */
export function contactDeskGeometry(){
 const bins:Record<Finish,T.BufferGeometry[]>={wood:[],matte:[],metal:[],paper:[]};
 const cube=new T.BoxGeometry(1,1,1),round=new RoundedBoxGeometry(1,1,1,1,.07),cyl=new T.CylinderGeometry(.5,.5,1,16);
 const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 function add(raw:T.BufferGeometry,f:Finish,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  const g=raw.index?raw.toNonIndexed():raw.clone();g.deleteAttribute("uv");g.applyMatrix4(matrix.compose(pos.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),scale.set(w,h,d)));
  const n=g.attributes.position.count,colors=new Float32Array(n*3);tint.set(c);for(let i=0;i<n;i++)colors.set([tint.r,tint.g,tint.b],i*3);g.setAttribute("color",new T.BufferAttribute(colors,3));bins[f].push(g);
 }
 const box=(f:Finish,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,f,c,x,y,z,w,h,d);
 // Slatted oak reception desk, recessed in the current volume.
 box("wood","#684d35",0,.51,-5.128,4.17,.82,.065);
 for(let j=0;j<29;j++){const x=(j-14)*.136;box("wood",j%4===0?"#aa8258":"#9a714c",x,.51,-5.087,.088,.70,.021);}
 box("wood","#c9a87b",0,.92,-5.113,4.23,.08,.046);
 box("wood","#583f2d",0,.10,-5.133,4.15,.11,.050);
 // A restrained nameplate on the reception desk.
 add(round,"matte",ink,0,.57,-5.087,1.18,.37,.019);
 // Wide monitor on an articulated stand and shallow keyboard.
 add(round,"matte","#283f3c",.14,1.60,-6.035,1.66,.86,.102);
 add(round,"metal","#6d827d",.14,1.105,-5.98,.56,.065,.36);
 box("metal","#74837b",.14,1.29,-6.06,.085,.34,.08);
 add(cyl,"metal","#4c615b",.14,1.31,-6.06,.11,.08,.11);
 add(round,"matte","#354d49",.14,1.108,-5.42,1.22,.076,.38);
 for(let r=0;r<4;r++)for(let j=0;j<14;j++)box("matte",r%2?"#8e9b90":"#acb1a0",-.40+j*.083,1.152,-5.54+r*.076,.071,.015,.061);
 add(round,"matte","#5e766b",1.01,1.13,-5.43,.20,.11,.29);
 // Left: a small upright portfolio guide and its angled display stand.
 add(round,"matte","#385d51",-1.39,1.106,-5.97,.76,.075,.51);
 add(round,"wood","#ad875c",-1.39,1.38,-6.05,.67,.53,.09);
 box("paper",paper,-1.39,1.38,-5.988,.60,.46,.022);
 // Right: tidy document folio and unaddressed envelope plus pen.
 add(round,"matte","#426c5b",1.48,1.105,-5.97,.77,.077,.49);
 box("paper","#d8d3bd",1.48,1.155,-5.97,.65,.03,.40);
 box("paper",paper,1.48,1.178,-5.97,.62,.018,.37);
 add(cyl,"metal","#725c3f",1.86,1.15,-5.99,.033,.28,.033,Math.PI/2);
 // A small pale ceramic planter and stylized original olive stems.
 add(cyl,"matte","#c6c0a2",2.01,1.21,-6.23,.35,.31,.35);
 add(cyl,"matte","#5c5943",2.01,1.372,-6.23,.28,.025,.28);
 // Compact brushed metal desk lamp in the left rear corner, clear of the guide.
 add(cyl,"metal","#7d7759",-2.04,1.095,-6.22,.24,.06,.24);
 add(cyl,"metal","#a39165",-2.04,1.29,-6.22,.027,.37,.027);
 add(cyl,"metal","#a39165",-1.96,1.47,-6.22,.023,.18,.023,0,0,-Math.PI/2);
 add(cyl,"matte","#d4c49a",-1.87,1.49,-6.22,.21,.17,.21);
 const leaf=new T.SphereGeometry(.5,6,4);
 for(let i=0;i<5;i++){const a=i*2.4,dx=Math.cos(a)*.12,dz=Math.sin(a)*.12;add(cyl,"wood","#907d54",2.01+dx*.4,1.49,-6.23+dz*.4,.018,.25,.018,dx*2,0,-dz*2);add(leaf,"matte",i%2?"#6a8668":"#8b9d6f",2.01+dx,1.62+(i%2)*.06,-6.23+dz,.095,.16,.08,0,a,.4)}
 const rows=(Object.keys(bins) as Finish[]).map(finish=>{const a=bins[finish],geometry=mergeGeometries(a,false);a.forEach(g=>g.dispose());if(!geometry)throw Error("Contact desk merge");geometry.computeBoundingBox();geometry.computeBoundingSphere();return {finish,geometry,triangles:geometry.attributes.position.count/3}});
 [cube,round,cyl,leaf].forEach(g=>g.dispose());return rows;
}
export function contactDeskFaces(){
 const faces=[{x:0,y:0,w:704,h:400,px:.14,py:1.60,pz:-5.981,width:1.54,height:.75,rx:0},
 {x:0,y:400,w:512,h:112,px:0,py:.57,pz:-5.076,width:1.08,height:.29,rx:0},
 {x:704,y:0,w:320,h:320,px:-1.39,py:1.38,pz:-5.974,width:.56,height:.42,rx:0},
 {x:704,y:320,w:320,h:192,px:1.48,py:1.189,pz:-5.97,width:.60,height:.35,rx:-Math.PI/2}];
 const pieces=faces.map(f=>{const g=new T.PlaneGeometry(f.width,f.height);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(f.x+2+uv.getX(i)*(f.w-4))/1024,1-(f.y+2+(1-uv.getY(i))*(f.h-4))/512);g.rotateX(f.rx);g.translate(f.px,f.py,f.pz);return g});
 const geometry=mergeGeometries(pieces,false);pieces.forEach(g=>g.dispose());if(!geometry)throw Error("Contact atlas merge");geometry.computeBoundingBox();return geometry;
}
export function createContactDesk(){
 const root=new T.Group();root.name="AMK original contact reception";const materials:T.Material[]=[],geometries:T.BufferGeometry[]=[],textures:T.Texture[]=[];
 let triangles=0,batches=0,disposed=false,screen:"ready"|"fallback"="fallback";
 const spec={wood:{roughness:.84,metalness:0},matte:{roughness:.78,metalness:0},metal:{roughness:.49,metalness:.30},paper:{roughness:.98,metalness:0}};
 for(const row of contactDeskGeometry()){const mat=new T.MeshStandardMaterial({vertexColors:true,...spec[row.finish]});materials.push(mat);geometries.push(row.geometry);const mesh=new T.Mesh(row.geometry,mat);mesh.receiveShadow=true;mesh.name="Contact reception / "+row.finish;root.add(mesh);triangles+=row.triangles;batches++}
 const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=512;const c=canvas.getContext("2d");
 if(c){
  c.fillStyle=paper;c.fillRect(0,0,1024,512);c.fillStyle=ink;c.fillRect(0,0,704,400);c.fillStyle=brass;c.fillRect(0,0,704,11);
  c.textBaseline="middle";c.textAlign="left";c.direction="ltr";c.fillStyle=paper;c.font="bold 39px Arial";c.fillText("AMK / CONTACT",28,54);
  c.font="bold 20px Arial";c.fillStyle="#c6d2bb";c.fillText("PERN STACK DEVELOPER",28,100);
  c.direction="rtl";c.textAlign="right";c.font="bold 38px Arial";c.fillStyle=paper;c.fillText("أحمد الكحلوت",675,54);
  for(const [i,ar,en] of [[0,"السيرة الذاتية","CV"],[1,"المشاريع","PROJECTS"],[2,"تواصل معي","CONTACT"]] as const){
   const x=28+i*218;c.fillStyle=i===0?"#d5c28b":"#e1decb";c.fillRect(x,151,212,148);c.fillStyle=ink;c.direction="rtl";c.textAlign="center";c.font="bold 27px Arial";c.fillText(ar,x+106,195,195);c.direction="ltr";c.font="bold 22px Arial";c.fillText(en,x+106,257,195);
  }
  c.direction="rtl";c.textAlign="right";c.fillStyle="#e6dcbe";c.font="bold 21px Arial";c.fillText("اضغط E لفتح بطاقة التواصل",675,359,645);
  c.fillStyle=ink;c.fillRect(0,400,512,112);c.strokeStyle=brass;c.lineWidth=4;c.strokeRect(8,408,496,96);c.fillStyle=paper;c.font="bold 44px Arial";c.direction="ltr";c.textAlign="center";c.fillText("AMK  |  CONTACT",256,456,467);
  c.fillStyle="#f4ebd3";c.fillRect(704,0,320,320);c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(716,12,296,296);c.fillStyle=ink;c.textAlign="center";c.direction="rtl";c.font="bold 44px Arial";c.fillText("ملف الأعمال",864,72,290);c.direction="ltr";c.font="bold 24px Arial";c.fillText("PORTFOLIO",864,131,290);
  c.fillStyle="#84a18b";for(let i=0;i<4;i++)c.fillRect(744,171+i*25,240-i*26,5);
  c.fillStyle=paper;c.fillRect(704,320,320,192);c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(714,330,300,172);c.beginPath();c.moveTo(716,332);c.lineTo(864,427);c.lineTo(1012,332);c.stroke();c.fillStyle=ink;c.font="bold 25px Arial";c.direction="ltr";c.textAlign="center";c.fillText("AMK",864,460);
  const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=2;atlas.name="AMK original contact exhibit atlas";textures.push(atlas);
  const geometry=contactDeskFaces(),mat=new T.MeshBasicMaterial({map:atlas,toneMapped:false});materials.push(mat);geometries.push(geometry);const mesh=new T.Mesh(geometry,mat);mesh.name="Contact reception labels";root.add(mesh);triangles+=geometry.index!.count/3;batches++;screen="ready";
 }
 return {root,triangles,batches,screen,dispose(){if(disposed)return;disposed=true;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.removeFromParent()}};
}
