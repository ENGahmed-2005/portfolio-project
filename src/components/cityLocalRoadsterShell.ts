import * as T from "three";

/** Original touring-coupe proportions, independent of the optional licensed HD vehicle. */
type BodyRing={z:number;width:number;floor:number;shoulder:number;crown:number;arch:number;inner:number};
const axleZ=[-1.05,1.05] as const;
const axleY=.38,archRadius=.45,innerWell=.425;
const profiles=[
 [-1.78,.58,.35,.50,.53],[-1.65,.76,.34,.59,.65],[-1.48,.91,.37,.72,.78],
 [-1.23,.99,.38,.89,.77],[-1.05,1.02,.38,.92,.78],[-.80,.99,.38,.89,.80],
 [-.58,.90,.38,.74,.79],[-.15,.88,.38,.73,.78],[.37,.94,.38,.79,.83],
 [.68,1,.38,.89,.83],[1.05,1.02,.38,.92,.81],[1.36,.96,.38,.85,.79],
 [1.56,.84,.36,.74,.77],[1.70,.70,.34,.64,.67],
] as const;
export function localRoadsterBodyProfiles():BodyRing[]{
 const zSet=new Set<number>(profiles.map(p=>p[0]));
 for(const axle of axleZ)for(let i=0;i<=18;i++)zSet.add(Number((axle+archRadius*Math.cos(Math.PI*i/18)).toFixed(5)));
 return [...zSet].sort((a,b)=>a-b).map(z=>{
  let i=0;while(i<profiles.length-2&&profiles[i+1][0]<z)i++;
  const a=profiles[i],b=profiles[i+1],t=(z-a[0])/(b[0]-a[0]),lerp=(j:1|2|3|4)=>a[j]+(b[j]-a[j])*t;
  const width=lerp(1),floor=lerp(2),shoulder=lerp(3),crown=lerp(4);
  const dz=Math.min(...axleZ.map(a=>Math.abs(a-z)));
  const arch=dz<archRadius?Math.max(floor+.055,axleY+Math.sqrt(archRadius*archRadius-dz*dz)):floor+.055;
  return {z,width,floor,shoulder,crown,arch,inner:innerWell};
 });
}
/** Sample the authored body profile for lights that sit just above the hood. */
function hoodY(x:number,z:number){
 const rings=localRoadsterBodyProfiles(),k=Math.max(1,rings.findIndex(r=>r.z>=z));
 const a=rings[k-1],b=rings[k],t=(z-a.z)/(b.z-a.z);
 const sample=(r:BodyRing)=>{const v=Math.min(1,Math.abs(x)/r.width),edge=r.shoulder*.72+r.crown*.28+.018;return v<.78?r.crown+(edge-r.crown)*v/.78:edge+(r.shoulder-edge)*(v-.78)/.22;};
 return sample(a)+(sample(b)-sample(a))*t;
}
export function createLocalRoadsterFrontLamp(side:number,material:T.Material){
 const g=new T.BufferGeometry(),pos:number[]=[];
 // A slim angled lens follows the tapered nose instead of projecting through it.
 for(const [x,z] of [[.32,-1.718],[.70,-1.62],[.77,-1.49],[.40,-1.64]])pos.push(side*x,hoodY(x,z)+.018,z);
 g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(side>0?[0,2,1,0,3,2]:[0,1,2,0,2,3]);g.computeVertexNormals();
 return new T.Mesh(g,material);
}
type Point=[number,number,number];
function makeMesh(parent:T.Group,positions:number[],indices:number[],material:T.Material,name:string){
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new T.Mesh(g,material);m.name=name;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
export function createCityLocalRoadsterShell(paint:T.Material,glass:T.Material,trim:T.Material){
 const parent=new T.Group();parent.name="AMK original local touring coupe";
 const pos:number[]=[],idx:number[]=[];
 const rings=localRoadsterBodyProfiles();
 // Concave ring: the bottom is inboard of each axle; the open arch rises over the tyre.
 // This avoids the old solid elliptical body passing through the wheel envelope.
 const section=(r:BodyRing):Point[]=>[
  [0,r.floor,r.z],[r.inner,r.floor,r.z],[r.inner,r.arch,r.z],[r.width*.975,r.arch,r.z],
  [r.width,r.shoulder,r.z],[r.width*.78,r.shoulder*.72+r.crown*.28+.018,r.z],[0,r.crown,r.z],
  [-r.width*.78,r.shoulder*.72+r.crown*.28+.018,r.z],[-r.width,r.shoulder,r.z],[-r.width*.975,r.arch,r.z],
  [-r.inner,r.arch,r.z],[-r.inner,r.floor,r.z],
 ];
 const n=12;for(const r of rings)for(const p of section(r))pos.push(...p);
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<n;i++){
  const a=r*n+i,b=r*n+(i+1)%n,c=(r+1)*n+i,d=(r+1)*n+(i+1)%n;idx.push(a,b,c,b,d,c);
 }
 for(const [r,reverse] of [[0,true],[rings.length-1,false]] as const){
  const contour=section(rings[r]).map(p=>new T.Vector2(p[0],p[1]));
  for(const triangle of T.ShapeUtils.triangulateShape(contour,[])){const [a,b,c]=triangle.map(i=>r*n+i);idx.push(...(reverse?[a,c,b]:[a,b,c]));}
 }
 makeMesh(parent,pos,idx,paint,"Sculpted wheel-arch body");
 // A separate cabin with visible painted posts and inset real glazing surfaces.
 const a:Point=[-.54,.825,-.80],b:Point=[.54,.825,-.80];
 const c:Point=[.49,1.23,-.34],d:Point=[-.49,1.23,-.34];
 const e:Point=[-.48,1.25,.27],f:Point=[.48,1.25,.27];
 const g:Point=[.55,.96,.92],h:Point=[-.55,.96,.92];
 const ml:Point=[-.65,.89,.06],mr:Point=[.65,.89,.06],tl:Point=[-.485,1.245,-.03],tr:Point=[.485,1.245,-.03];
 const sl:Point=[-.62,.74,.06],sr:Point=[.62,.74,.06];
 const ppos:number[]=[],pidx:number[]=[],gpos:number[]=[],gidx:number[]=[];
 const quad=(points:Point[],p:number[],i:number[])=>{const o=p.length/3;for(const v of points)p.push(...v);i.push(o,o+1,o+2,o,o+2,o+3)};
 const window=(points:Point[],border=.09)=>{
  const center=points.reduce((sum,v)=>sum.map((x,i)=>x+v[i]/4) as Point,[0,0,0] as Point);
  const inside=points.map(p=>p.map((x,i)=>x+(center[i]-x)*border) as Point);
  for(let j=0;j<4;j++)quad([points[j],points[(j+1)%4],inside[(j+1)%4],inside[j]],ppos,pidx);
  quad(inside,gpos,gidx);
 };
 window([a,b,c,d],.10);window([e,f,g,h],.13);
 window([a,d,tl,ml],.12);window([ml,tl,e,h],.13);
 window([b,mr,tr,c],.12);window([mr,g,f,tr],.13);
 // Seal the painted sill and the tapered roof between the glazing panels.
 quad([d,c,tr,tl],ppos,pidx);quad([tl,tr,f,e],ppos,pidx);
 quad([a,ml,sl,[-.54,.74,-.80]],ppos,pidx);quad([ml,h,[-.55,.80,.92],sl],ppos,pidx);
 quad([b,[.54,.74,-.80],sr,mr],ppos,pidx);quad([mr,sr,[.55,.80,.92],g],ppos,pidx);
 makeMesh(parent,ppos,pidx,paint,"Painted cabin pillars and roof");
 makeMesh(parent,gpos,gidx,glass,"Separate windshield, side and rear glass");
 // Compact lower grille/side intake surfaces; no extra texture loads.
 const tpos:number[]=[],tidx:number[]=[];
 quad([[-.46,.43,-1.784],[.46,.43,-1.784],[.45,.49,-1.784],[-.45,.49,-1.784]],tpos,tidx);
 for(const s of [-1,1])quad([[s*.892,.53,-.32],[s*.892,.53,.28],[s*.92,.62,.39],[s*.902,.61,-.32]],tpos,tidx);
 makeMesh(parent,tpos,tidx,trim,"Compact grille and side intakes");
 return parent;
}
