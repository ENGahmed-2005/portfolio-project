import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {coastalOverlookObstacles,coastalOverlookView,coastalOverlookShadeView} from "../lib/cityCoastalOverlookData";

/** Original quiet landscaped outlook beyond the existing harbor promenade.
 * Landscape geometry only: no actual-site reproduction or external assets. */
type Batch="stone"|"paving"|"timber"|"cloth"|"foliage"|"sign";
const limestone="#d8c8aa",cream="#e8dbc1",sand="#bea986",jade="#68867a",wood="#977c59";
function rng(seed=73336){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function signTexture(){
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=512;c.height=224;
 const g=c.getContext("2d");if(!g)return null;
 g.fillStyle="#e2d2b0";g.fillRect(0,0,512,224);g.fillStyle="#4b7369";g.fillRect(9,9,494,206);g.strokeStyle="#c2ad83";g.lineWidth=3;g.strokeRect(18,18,476,188);
 g.textBaseline="middle";g.textAlign="center";g.fillStyle="#f2e8ce";g.direction="rtl";g.font="bold 65px Arial,sans-serif";g.fillText("إطلالة البحر",256,76);
 g.direction="ltr";g.fillStyle="#dfcfac";g.font="bold 34px sans-serif";g.fillText("QUIET COAST",256,154);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
export function addCityCoastalOverlook(scene:T.Object3D){
 const group=new T.Group();group.name="Quiet coast / shaded outlook";scene.add(group);
 const tex=signTexture(),mats:Record<Batch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,roughness:.96}),
  paving:new T.MeshStandardMaterial({vertexColors:true,roughness:.99}),
  timber:new T.MeshStandardMaterial({vertexColors:true,roughness:.87}),
  cloth:new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),
  foliage:new T.MeshStandardMaterial({vertexColors:true,roughness:.98}),
  sign:new T.MeshStandardMaterial({vertexColors:true,map:tex,roughness:.88}),
 };
 const batches:Record<Batch,T.BufferGeometry[]>={stone:[],paving:[],timber:[],cloth:[],foliage:[],sign:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.5,.42,1,8),new T.IcosahedronGeometry(.5,0),new T.PlaneGeometry(1,1)];
 const [cube,cyl,leaf,plane]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),col=new T.Color(),random=rng();
 function tint(g:T.BufferGeometry,b:Batch,c:string,variant=0){col.set(c);const n=g.getAttribute("position").count,colors=new Float32Array(n*3);for(let i=0;i<n;i+=3){const f=1+(random()-.5)*variant;for(let j=i;j<Math.min(i+3,n);j++){colors[j*3]=col.r*f;colors[j*3+1]=col.g*f;colors[j*3+2]=col.b*f;}}g.setAttribute("color",new T.BufferAttribute(colors,3));batches[b].push(g);}
 function add(g:T.BufferGeometry,b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,variance=0){
  m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));tint(g.clone().applyMatrix4(m),b,c,variance);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,b,c,x,y,z,w,h,d);
 function beam(b:Batch,c:string,a:number[],v:number[],w:number,d=w,g=cube){
  const aa=new T.Vector3(...a),bb=new T.Vector3(...v),dir=bb.clone().sub(aa);m.compose(p.copy(aa).add(bb).multiplyScalar(.5),q.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()),s.set(w,dir.length(),d));tint(g.clone().applyMatrix4(m),b,c);
 }
 function triangles(b:Batch,c:string,verts:number[],variance=0){
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));
  const uv=new Float32Array(verts.length*2/3);for(let i=0;i<uv.length/2;i++){uv[i*2]=verts[i*3]*.2;uv[i*2+1]=verts[i*3+2]*.2;}
  g.setAttribute("uv",new T.BufferAttribute(uv,2));g.computeVertexNormals();tint(g,b,c,variance);
 }
 function polygon(b:Batch,c:string,poly:number[][],y:number,variance=0){
  const x=poly.reduce((n,v)=>n+v[0],0)/poly.length,z=poly.reduce((n,v)=>n+v[1],0)/poly.length,verts:number[]=[];
  for(let i=0;i<poly.length;i++){const a=poly[i],bb=poly[(i+1)%poly.length],normal=(a[1]-z)*(bb[0]-x)-(a[0]-x)*(bb[1]-z);verts.push(x,y,z,...(normal>0?[a[0],y,a[1],bb[0],y,bb[1]]:[bb[0],y,bb[1],a[0],y,a[1]]));}
  triangles(b,c,verts,variance);
 }
 // A sweeping asymmetric limestone apron rather than more rectilinear
 // streets, wrapping into an intimate shade enclave and connecting the
 // curved coastal avenue to the existing boardwalk.
 const apron=[[-120.70,85.05],[-119.50,83.58],[-117.15,82.88],[-114.15,82.84],[-111.20,84.10],[-111.12,87.15],[-112.42,89.98],[-114.75,91.73],[-118.47,91.72],[-120.66,90.44],[-120.98,88.35]];
 polygon("paving","#b5a582",apron,.120,.04);
 const inset=apron.map(v=>[-116.25+(v[0]+116.25)*.95,87.35+(v[1]-87.35)*.94]);
 polygon("paving","#d0c09f",inset,.129,.045);
 // Path centerline turns slightly as the arrival leaves the existing coastal
 // road. West tip overlaps only the original sidewalk's far inland edge.
 const path=new T.CatmullRomCurve3([[-111.10,88.15],[-114.2,88.48],[-117.4,88.25],[-120.15,89.06],[-122.10,89.25]].map(([x,z])=>new T.Vector3(x,0,z)));
 const nodes=Array.from({length:43},(_,i)=>{const u=i/42,v=path.getPointAt(u),d=path.getTangentAt(u);return {x:v.x,z:v.z,nx:-d.z,nz:d.x};});
 function ribbon(lower:number,upper:number,c:string,y:number){
  const verts:number[]=[],pt=(v:typeof nodes[number],r:number)=>[v.x+v.nx*r,y,v.z+v.nz*r];
  for(let i=0;i<nodes.length-1;i++){const a=nodes[i],b=nodes[i+1],v0=pt(a,lower),v1=pt(a,upper),v2=pt(b,lower),v3=pt(b,upper);verts.push(...v0,...v1,...v2,...v1,...v3,...v2);}
  // Boardwalk upper surface is .22, but new inland apron is .12. Match the
  // old walk top progressively in the last ~1.5m, no exposed hard step.
  for(let i=0;i<verts.length;i+=3){const x=verts[i];verts[i+1]+=Math.max(0,Math.min(1,(-120.62-x)/1.22))*(.226-y);}
  triangles("paving",c,verts,.03);
 }
 ribbon(-1.00,1.00,"#a99b79",.139);
 ribbon(-.93,.93,"#e2d3b6",.146);
 ribbon(-.93,-.81,jade,.150);
 ribbon(.81,.93,jade,.150);
 for(let i=4;i<nodes.length-5;i+=3){
  const v=nodes[i];const a=[v.x+v.nx*.77,.154,v.z+v.nz*.77],b=[v.x-v.nx*.77,.154,v.z-v.nz*.77];beam("paving","#c6b695",a,b,.015,.025);
 }
 // Small radial inlay inside the shade niche, not a landmark sculpture or
 // a bright painted target. Curved patterned surface reads from ground level.
 const cx=-115.55,cz=85.02;
 const circle=(r:number,n=28)=>Array.from({length:n},(_,i)=>[cx+r*Math.cos(i*Math.PI*2/n),cz+r*Math.sin(i*Math.PI*2/n)]);
 polygon("paving","#b19e7d",circle(1.43),.141);
 polygon("paving",cream,circle(1.29),.145);
 for(let j=0;j<10;j++){const a=j*Math.PI/5,v=(ang:number,r:number)=>[cx+r*Math.cos(ang),cz+r*Math.sin(ang)];polygon("paving",j%2?jade:"#c9b28b",[v(a,1.17),v(a+.20,.72),v(a,.24),v(a-.20,.72)],.148);}
 polygon("paving","#5c786b",circle(.21,10),.150);
 // Crescent planters: stone segments join into a gently circular edge and
 // integrate two seating pockets. The mature palm itself is already part of
 // the original world at (-120.4,87), so no duplicate trunk or foliage.
 function ringBed(x:number,z:number,rx:number,rz:number,n:number,seat:boolean){
  const point=(i:number,rX:number,rZ:number)=>[x+Math.cos(i*Math.PI*2/n)*rX,z+Math.sin(i*Math.PI*2/n)*rZ];
  for(let i=0;i<n;i++){
   const a=point(i,rx,rz),b=point(i+1,rx,rz),c=point(i+1,rx-.18,rz-.17),d=point(i,rx-.18,rz-.17);
   beam("stone",i%3?limestone:sand,[a[0],.28,a[1]],[b[0],.28,b[1]],.30,.23);
   polygon("stone",i%2?cream:limestone,[a,b,c,d],.459);
   if(seat&&Math.sin((i+.5)*Math.PI*2/n)<-.25)beam("timber",wood,[d[0],.49,d[1]],[c[0],.49,c[1]],.065,.13);
  }
  polygon("paving","#8d805f",Array.from({length:n},(_,i)=>point(i,rx-.18,rz-.17)),.435,.07);
 }
 ringBed(-120.40,87.0,.91,.81,16,false);
 ringBed(-116.85,90.63,1.60,.64,18,true);
 for(let i=0;i<7;i++){
  const t=(i/6-.5),x=-116.85+t*2.35,z=90.65+.15*Math.cos(i*2.1);
  add(leaf,"foliage",["#6a875e","#8c996b","#a4a477"][i%3],x,.66+(i%2)*.09,z,.53,.57,.46,.18,i*.8,.10,.18);
  if(i%2===0)add(leaf,"foliage","#dcb77c",x,.90,z,.12,.12,.14,.17,i*.5);
 }
 // Salt-tolerant grasses clustered near palm, low profiles keep sea sightline.
 for(let i=0;i<7;i++){
  const a=i*2.399,x=-120.40+Math.cos(a)*.47,z=87+Math.sin(a)*.39;
  const vs:number[]=[];for(let j=0;j<5;j++){const t=a+j*1.33;vs.push(x-.025*Math.sin(t),.44,z+.025*Math.cos(t),x+.025*Math.sin(t),.44,z-.025*Math.cos(t),x+Math.cos(t)*.19,.65+random()*.18,z+Math.sin(t)*.19);}
  // foliage material single-sided: both sides authored by reversed triangles
  const ds=vs.slice();for(let j=0;j<vs.length;j+=9)ds.push(...vs.slice(j+6,j+9),...vs.slice(j+3,j+6),...vs.slice(j,j+3));triangles("foliage",i%2?"#a5a26d":"#849565",ds,.15);
 }
 // Lightweight wave-like roof: slender timber arches and stretched
 // sea-green/ivory sails. The west mouth is wide open toward the horizon.
 const posts=[[-117.90,83.38],[-113.35,83.38],[-117.90,86.22],[-113.35,86.22]],Y=2.98;
 for(const [x,z] of posts){
  box("stone",limestone,x,.28,z,.34,.30,.34);
  add(cyl,"timber","#876f50",x,(.41+Y)/2,z,.15,Y-.41,.15);
  box("timber","#b79a6b",x,Y,z,.23,.17,.23);
 }
 const x0=-118.12,x1=-113.13,z0=83.15,z1=86.45;
 const curve=(u:number,v:number)=>[x0+(x1-x0)*u,Y+.10+.42*Math.sin(Math.PI*u)+.09*Math.sin(Math.PI*v+Math.PI*u),z0+(z1-z0)*v+.075*Math.sin(Math.PI*u)];
 for(const v of [0,.5,1])for(let i=0;i<12;i++)beam("timber","#a1845d",curve(i/12,v),curve((i+1)/12,v),.082,.065);
 for(let strip=0;strip<7;strip++){
  const v0=strip/7,v1=(strip+1)/7,vs:number[]=[];
  for(let i=0;i<12;i++){const a=curve(i/12,v0),b=curve((i+1)/12,v0),c=curve((i+1)/12,v1),d=curve(i/12,v1);for(const q of [a,b,c,a,c,d])vs.push(q[0],q[1]+.028,q[2]);}
  triangles("cloth",strip===1||strip===5?"#8ba298":strip%2?"#d0be9a":cream,vs,.025);
 }
 // Broad curved-looking bench under the sheltered north edge. User stands
 // on open central floor; the bench stays in a single collision envelope.
 const bz=83.76,bx=-115.31;
 for(const dx of [-1.46,0,1.46])box("stone",limestone,bx+dx,.34,bz,.27,.43,.49);
 for(let j=0;j<3;j++)box("timber","#957557",bx,.58,bz-.15+j*.15,3.70,.08,.14);
 for(const dx of [-1.48,0,1.48])box("timber","#806d50",bx+dx,.83,bz-.23,.065,.49,.065);
 for(const dy of [.27,.43])box("timber","#ad8d62",bx,.58+dy,bz-.24,3.70,.12,.075);
 // Sign suspended inside the shade's far-side edge; no new post footprint.
 if(tex){
  for(const z of [84.22,85.38])beam("timber","#796b55",[-113.34,2.57,z],[-113.34,3.10,z],.036);
  box("timber",wood,-113.34,2.24,84.80,.11,.67,1.56);
  add(plane,"sign","#ffffff",-113.408,2.24,84.80,1.46,.61,1,0,-Math.PI/2);
  add(plane,"sign","#ffffff",-113.272,2.24,84.80,1.46,.61,1,0,Math.PI/2);
 }
 let triangleCount=0,batchCount=0;
 for(const b of Object.keys(batches) as Batch[]){
  const list=batches[b];if(!list.length){mats[b].dispose();continue;}const g=mergeGeometries(list);list.forEach(o=>o.dispose());if(!g){mats[b].dispose();continue;}
  triangleCount+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,mats[b]);mesh.castShadow=b==="stone"||b==="timber"||b==="cloth"||b==="foliage";mesh.receiveShadow=true;group.add(mesh);batchCount++;
 }
 [...raw,cube,cyl,leaf,plane].forEach(g=>g.dispose());
 return {group,textures:tex?[tex]:[],stats:{triangles:triangleCount,batches:batchCount},obstacles:coastalOverlookObstacles,view:coastalOverlookView,shadeView:coastalOverlookShadeView};
}
