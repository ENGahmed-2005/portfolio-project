import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {makeOliveCanopy,oliveLeafColors,type OliveLeaf,type OlivePoint} from "../lib/cityOliveCanopy";

type GardenOptions={heightAt:(x:number,z:number)=>number;quality?:boolean};
type Point={x:number;z:number};
type Batch="earth"|"stone"|"wood"|"leaves"|"canopy"|"flowers";

import {olivePositions,pergolaPosts,seatPositions,oliveGardenObstacles} from "@/lib/cityOliveGardenData";
export {oliveGardenObstacles};
// Central walkway changes bearing on both hill slopes; its center is never
// obstructed by any decorative prop. The short north spur serves a shady nook.
const paths=[
 {w:1.84,points:[[119.6,154.7],[124.6,154.0],[129.1,156.9],[134.2,155.3],[139.4,153.7],[143.0,155.0],[147.6,155.6]]},
 {w:1.45,points:[[133.4,167.2],[135.4,163.1],[133.8,159.0],[134.2,155.3],[134.1,153.6],[134.1,151.5],[134.1,150.2]]},
] as const;
const leafPalette=["#657b49","#84946b","#a5ab7f","#728665","#52694e","#919c75"];
const groundPalette=["#a7a071","#b4a676","#9da478","#b8ae80","#aeb58a"];
function random(seed=402685){let s=seed;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}

export function addCityOliveGarden(scene:T.Object3D,opts:GardenOptions){
 const group=new T.Group();group.name="Olive garden / hillside walk";scene.add(group);
 const h=opts.heightAt,rand=random(),palette=opts.quality?1:0;
 const materials:Record<Batch,T.MeshStandardMaterial>={
  earth:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),
  stone:new T.MeshStandardMaterial({vertexColors:true,roughness:.94}),
  wood:new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),
  leaves:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),
  canopy:new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide}),
  flowers:new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),
 };
 const pieces:Record<Batch,T.BufferGeometry[]>={earth:[],stone:[],wood:[],leaves:[],canopy:[],flowers:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.38,.5,1,7),new T.IcosahedronGeometry(.5,palette),new T.IcosahedronGeometry(.5,0)];
 const [boxG,branchG,crownG,pebbleG]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 function paint(g:T.BufferGeometry,b:Batch,c:string,variation=0){
  tint.set(c);const n=g.getAttribute("position").count,colors=new Float32Array(n*3);
  for(let i=0;i<n;i+=3){const a=1+(rand()-.5)*variation;for(let j=i;j<Math.min(i+3,n);j++){colors[j*3]=tint.r*a;colors[j*3+1]=tint.g*a;colors[j*3+2]=tint.b*a;}}
  g.setAttribute("color",new T.BufferAttribute(colors,3));pieces[b].push(g);
 }
 function add(g:T.BufferGeometry,b:Batch,c:string,x:number,y:number,z:number,w:number,H:number,d:number,rx=0,ry=0,rz=0,variation=0){
  m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,H,d));paint(g.clone().applyMatrix4(m),b,c,variation);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,H:number,d:number,ry=0)=>add(boxG,b,c,x,y,z,w,H,d,0,ry);
 function beam(g:T.BufferGeometry,b:Batch,c:string,a:T.Vector3,v:T.Vector3,w:number){
  const diff=v.clone().sub(a);m.compose(p.copy(a).add(v).multiplyScalar(.5),q.setFromUnitVectors(new T.Vector3(0,1,0),diff.clone().normalize()),s.set(w,diff.length(),w));paint(g.clone().applyMatrix4(m),b,c,.09);
 }
 function tris(b:Batch,c:string,vertices:number[],uv:number[],variance=0){
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();paint(g,b,c,variance);
 }
 // Curves sampled densely so slopes use the same sampler as the avatar.
 // Any path is at the hill mesh surface, not a raised platform.
 const tracks=paths.map(({points,w})=>{
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
  const count=Math.ceil(curve.getLength()/.29);
  return {w:Number(w),points:Array.from({length:count+1},(_,i)=>{const u=i/count,v=curve.getPointAt(u),dir=curve.getTangentAt(u);return {x:v.x,z:v.z,nx:-dir.z,nz:dir.x}})};
 });
 function nearPath(x:number,z:number,r=0){return tracks.some(t=>t.points.some(p=>Math.hypot(x-p.x,z-p.z)<t.w/2+r));}
 function ribbon(track:typeof tracks[number],l:number,r:number,offset:number,color:string,b:Batch){
  const verts:number[]=[],uv:number[]=[];
  const node=(p:typeof track.points[number],d:number)=>{const x=p.x+p.nx*d,z=p.z+p.nz*d;return [x,h(x,z)+offset,z];};
  for(let i=0;i<track.points.length-1;i++){
   const a=track.points[i],bb=track.points[i+1];const v0=node(a,l),v1=node(a,r),v2=node(bb,l),v3=node(bb,r);
   verts.push(...v0,...v1,...v2,...v1,...v3,...v2);uv.push(0,i,1,i,0,i+1,1,i,1,i+1,0,i+1);
  }
  tris(b,color,verts,uv,.025);
 }
 for(const [index,track] of tracks.entries()){
  const dz=index*.020;
  // Both pale stone edges are flush with the walk. Slightly wider earth bedding.
  ribbon(track,-track.w/2-.13,track.w/2+.13,.092+dz,"#a99b73","earth");
  ribbon(track,-track.w/2,track.w/2,.105+dz,"#d4c4a1","stone");
  ribbon(track,-track.w/2,-track.w/2+.12,.122+dz,"#e4d5b6","stone");
  ribbon(track,track.w/2-.12,track.w/2,.122+dz,"#e4d5b6","stone");
 }
 // Paver seams follow the terrain rather than floating over slopes.
 // Their short variation and staggered joints avoid a repeated grid carpet.
 for(const track of tracks){
  for(let i=5;i<track.points.length-5;i+=5){
   const a=track.points[i],p=track.points[i+1],dz=track===tracks[1]?.020:0;
   const v=(n:typeof a,s:number)=>{const x=n.x+n.nx*s,z=n.z+n.nz*s;return [x,h(x,z)+.124+dz,z]};
   const width=track.w/2-.14;
   const q={...a,x:a.x+(p.x-a.x)*.105,z:a.z+(p.z-a.z)*.105};
   const edge0=v(a,-width),edge1=v(a,width),edge2=v(q,-width),edge3=v(q,width);
   tris("stone",i%3?"#b9a886":"#c3b18e",[...edge0,...edge1,...edge2,...edge1,...edge3,...edge2],[0,0,1,0,0,1,1,0,1,1,0,1],.02);
  }
 }
 // Natural drift-like irregular soil pockets, sampled over terrain and kept
 // clear of walkways. Flat color variations instead of a noisy grass carpet.
 function patch(x:number,z:number,rx:number,rz:number,col:string,n=22,dy=.073){
  const vertices:number[]=[],uv:number[]=[],ring=Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,r=.92+.18*rand();return [x+Math.cos(a)*rx*r,z+Math.sin(a)*rz*r]});
  for(let i=0;i<n;i++){const a=ring[i],b=ring[(i+1)%n];if([a,b].some(([u,v])=>nearPath(u,v,.04)))continue;vertices.push(x,h(x,z)+dy,z,b[0],h(b[0],b[1])+dy,b[1],a[0],h(a[0],a[1])+dy,a[1]);uv.push(.5,.5,0,0,1,0);}
  if(vertices.length)tris("earth",col,vertices,uv,.04);
 }
 // Silhouette lacing uses folded, tapered leaves on visible shoots.
 // Draw them in a single merged canopy; no per-leaf mesh or texture.
 const canopyVerts:number[]=[],canopyUV:number[]=[],canopyColors:number[]=[];
 const upperTint=new T.Color(),silverTint=new T.Color("#a9af9a");
 function foldedLeaf(leaf:OliveLeaf,origin:T.Vector3,factor:number){
  const center=origin.clone().add(new T.Vector3(leaf.center.x,leaf.center.y,leaf.center.z).multiplyScalar(factor));
  const axis=new T.Vector3(Math.cos(leaf.azimuth)*Math.cos(leaf.tilt),Math.sin(leaf.tilt),Math.sin(leaf.azimuth)*Math.cos(leaf.tilt));
  const sideways=new T.Vector3(-Math.sin(leaf.azimuth),0,Math.cos(leaf.azimuth));
  const normal=sideways.clone().cross(axis).normalize();
  const base=center.clone().addScaledVector(axis,-leaf.length*.5*factor),tip=center.clone().addScaledVector(axis,leaf.length*.5*factor);
  const left=center.clone().addScaledVector(sideways,-leaf.width*.5*factor),right=center.clone().addScaledVector(sideways,leaf.width*.5*factor);
  const ridge=center.clone().addScaledVector(normal,.018*factor);
  upperTint.set(oliveLeafColors[leaf.tone]);
  for(const [index,v] of [[base,ridge,left],[left,ridge,tip],[base,right,ridge],[ridge,right,tip]].entries()){
   const c=index<2?upperTint:upperTint.clone().lerp(silverTint,.19);
   for(const pt of v){canopyVerts.push(pt.x,pt.y,pt.z);canopyColors.push(c.r,c.g,c.b);}
   canopyUV.push(0,0,.5,.5,1,1);
  }
 }
 let trees=0,leafCount=0,twigCount=0;
 for(const tree of olivePositions){
  const {x,z,s:factor}=tree,y=h(x,z)+.06;
  patch(x,z,1.1*factor,.92*factor,"#b7a47a");
  const root=new T.Vector3(x,y,z),local=(v:OlivePoint)=>root.clone().add(new T.Vector3(v.x,v.y,v.z).multiplyScalar(factor));
  const design=makeOliveCanopy(Math.round(x*193+z*371),Boolean(opts.quality));
  const kneel=local(design.kneel),trunk=local(design.stem);
  // Twisted two-section trunk, thinner visible branch forks, grey-green
  // silhouette behind the terminal leaves. No new collision footprints.
  beam(branchG,"wood","#796d53",root,kneel,.39*factor);
  beam(branchG,"wood","#887a62",kneel,trunk,.31*factor);
  for(const [i,limb] of design.limbs.entries()){
   const fork=local(limb.to);
   beam(branchG,"wood","#897b62",trunk,fork,.14*factor);
   add(crownG,"leaves",leafPalette[i%leafPalette.length],fork.x,fork.y+.22*factor,fork.z,.69*factor,.58*factor,.73*factor,.18,i*2.1,.12,.19);
   for(const [j,twig] of limb.twigs.entries()){
    const from=local(twig.from),tip=local(twig.to);
    beam(branchG,"wood","#a08e72",from,tip,twig.radius*factor);
    // A compact irregular core fills the distant silhouette while gaps
    // expose the actual paired leaves and branches at street level.
    const middle=from.clone().lerp(tip,.76);
    add(pebbleG,"leaves",leafPalette[(i+j+2)%leafPalette.length],middle.x,middle.y+.12*factor,middle.z,.47*factor,.44*factor,.44*factor,.20,i+j*.9,.14,.23);
    twig.leaves.forEach(leaf=>{foldedLeaf(leaf,root,factor);leafCount++;});
    twigCount++;
   }
  }
  add(crownG,"leaves","#84946b",x,y+2.13*factor,z,.94*factor,.65*factor,.89*factor,.08,.34,.17,.20);
  for(const a of [.15,2.2,4.4]){
   const xx=x+Math.cos(a)*.34*factor,zz=z+Math.sin(a)*.34*factor;
   beam(branchG,"wood","#8a795c",new T.Vector3(xx,h(xx,zz)+.095,zz),new T.Vector3(x,y+.16*factor,z),.095*factor);
  }
  trees++;
 }
 const canopyGeometry=new T.BufferGeometry();
 canopyGeometry.setAttribute("position",new T.Float32BufferAttribute(canopyVerts,3));
 canopyGeometry.setAttribute("color",new T.Float32BufferAttribute(canopyColors,3));
 canopyGeometry.setAttribute("uv",new T.Float32BufferAttribute(canopyUV,2));
 canopyGeometry.computeVertexNormals();pieces.canopy.push(canopyGeometry);
 // Pergola built on the upper north flank, open on the south toward the path;
 // roof is a slender trellis with alternating slats and a small fabric strip.
 const px=134.05,pz=149.975;
 const top=Math.max(...pergolaPosts.map(o=>h(o.x,o.z)))+2.45;
 for(const o of pergolaPosts){
  const y=h(o.x,o.z)+.07;
  box("stone","#c8b79b",o.x,y+.10,o.z,.31,.2,.31);
  box("wood","#87684b",o.x,(y+.20+top)/2,o.z,.19,top-y-.20,.19);
 }
 for(const z of [148.50,151.45])box("wood","#987957",px,top+.03,z,4.42,.17,.19);
 for(const x of [132.05,136.05])box("wood","#83684e",x,top+.03,pz,.19,.17,3.32);
 for(let i=0;i<10;i++)box("wood",i%2?"#bc9a6a":"#a5835b",132.05+i*4/9,top+.16,pz,.14,.12,3.56);
 for(let i=0;i<5;i++)box("wood","#ceb38b",px,top+.25,148.42+i*.75,4.46,.055,.085);
 // Narrow canvas sails threaded through the pergola leave patterned gaps.
 // Soft olive and cream alternate, all above the existing walk clearance.
 for(const [i,x] of [132.42,133.35,134.28,135.21].entries()){
  const pos:number[]=[],uv:number[]=[];
  for(let j=0;j<10;j++){
   const p=(k:number,side:number)=>[x+side*.33,top+.18-.08*Math.sin(Math.PI*k/10),148.42+3.05*k/10];
   const a=p(j,-1),b=p(j,1),c=p(j+1,-1),d=p(j+1,1);
   pos.push(...a,...b,...c,...b,...d,...c);uv.push(0,0,1,0,0,1,1,0,1,1,0,1);
  }
  tris("flowers",i%2?"#b3beaa":"#e1d1ae",pos,uv,.025);
 }
 // Small stone forecourt: flush with terrain and main route, no floating slab.
 const court=tracks[1].points.filter(p=>p.z<151.9&&p.z>149.8);
 if(court.length>1)ribbon({w:1,points:court},-1.75,1.75,.130,"#dac7a1","stone");
 function bench(pos:typeof seatPositions[number]){
  const {x,z}=pos,top=Math.max(h(x-1,z),h(x+1,z))+.56;
  for(const dx of [-.82,.82]){const yy=h(x+dx,z)+.05;box("stone","#c2b391",x+dx,(yy+top)/2,z,.25,top-yy,.45);}
  for(const dz of [-.16,0,.16])box("wood","#936d4a",x,top+.035,z+dz,2.28,.08,.14);
  for(const dx of [-.85,.85])box("wood","#79674f",x+dx,top+.27,z-.22,.06,.52,.06);
  for(const dy of [.26,.42])box("wood","#a98456",x,top+dy,z-.23,2.28,.115,.085);
 }
 seatPositions.forEach(bench);
 let shrubs=0,tufts=0;
 // Sparse thyme-like shrubs, flowering grasses and pale pebbles in irregular
 // pockets, avoiding the footpath and all large vegetation/furniture footprints.
 for(let i=0;i<238;i++){
  const x=121+rand()*25.8,z=143+rand()*24;
  if(((x-134)/13)**2+((z-155)/12)**2>1.02||nearPath(x,z,.44)||oliveGardenObstacles.some(o=>Math.abs(x-o.x)<o.w/2+.72&&Math.abs(z-o.z)<o.d/2+.72)||(x>131.5&&x<136.6&&z>147.9&&z<152.0))continue;
  const y=h(x,z)+.068,r=rand();
  if(r<.14){
   const scale=.45+rand()*.36;
   for(let j=0;j<3;j++)add(pebbleG,"leaves",groundPalette[(j+i)%groundPalette.length],x+(rand()-.5)*.32,y+.17,z+(rand()-.5)*.32,scale,.39,scale,.15,rand()*3,.10,.19);
   shrubs++;
  }else if(r<.24){
   add(pebbleG,"stone","#c4b99d",x,y+.05,z,.18+rand()*.23,.12,.16+rand()*.18,0,rand()*3,.08,.14);
  }else{
   const vertices:number[]=[],uv:number[]=[];
   for(let j=0;j<5;j++){const a=rand()*Math.PI*2,radius=.15+rand()*.08,hh=.12+rand()*.23,sx=x+(rand()-.5)*.21,sz=z+(rand()-.5)*.21;
    vertices.push(sx-.025*Math.sin(a),y,sz+.025*Math.cos(a),sx+.025*Math.sin(a),y,sz-.025*Math.cos(a),sx+Math.cos(a)*radius,y+hh,sz+Math.sin(a)*radius);uv.push(0,0,1,0,.5,1);
   }
   tris("flowers",i%5?"#a69e68":"#d4c18c",vertices,uv,.14);tufts++;
   if(i%7===0)add(pebbleG,"flowers",i%2?"#d9bd69":"#e0d2ac",x,y+.23,z,.095,.065,.095,0,rand()*3);
  }
 }
 let triangles=0,batches=0,canopyMesh:T.Mesh|null=null;
 for(const batch of Object.keys(pieces) as Batch[]){
  const list=pieces[batch];if(!list.length){materials[batch].dispose();continue;}
  const geo=mergeGeometries(list);list.forEach(g=>g.dispose());if(!geo){materials[batch].dispose();continue;}
  triangles+=geo.getAttribute("position").count/3;
  const mesh=new T.Mesh(geo,materials[batch]);mesh.receiveShadow=true;mesh.castShadow=batch==="wood"||batch==="leaves";mesh.name="garden / "+batch;if(batch==="canopy")canopyMesh=mesh;group.add(mesh);batches++;
 }
 [...raw,boxG,branchG,crownG,pebbleG].forEach(g=>g.dispose());
 return {group,showCanopy(visible:boolean){if(canopyMesh)canopyMesh.visible=visible},textures:[] as T.Texture[],stats:{trees,leafCount,twigCount,shrubs,tufts,triangles,batches,pathSamples:tracks.reduce((n,t)=>n+t.points.length,0)},obstacles:oliveGardenObstacles};
}
