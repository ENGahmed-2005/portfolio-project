import * as T from "three";
import {bounds,canals,heightAt,type CityBuilding} from "../lib/city";
import {cityContactGround} from "../lib/cityGroundContact";

/** Local artistic ambient contact at intact ordinary building bases.
 * Three concentric octagonal outlines make two narrow feathered bands.
 * Never adds an obstacle, texture, light, shadow map or structure. */
const offsets=[.035,.29,.78] as const;
const alphas=[.30,.105,0] as const;
type Point={x:number;z:number};
const cellSize=72;
function loop(p:CityBuilding,o:number):Point[]{
 const l=p.x-p.w/2-o,r=p.x+p.w/2+o,b=p.z-p.d/2-o,t=p.z+p.d/2+o,c=o*.52;
 return [{x:l+c,z:b},{x:l,z:b+c},{x:l,z:t-c},{x:l+c,z:t},{x:r-c,z:t},{x:r,z:t-c},{x:r,z:b+c},{x:r-c,z:b}];
}
export function facadeContactEligible(p:CityBuilding){
 if(p.damaged||p.showcase||!Number.isFinite(p.x+p.z+p.w+p.d)||p.w<=0||p.d<=0)return false;
 const o=offsets[2],l=p.x-p.w/2-o,r=p.x+p.w/2+o,b=p.z-p.d/2-o,t=p.z+p.d/2+o;
 if(l<bounds.minX||r>bounds.maxX||b<bounds.minZ||t>bounds.maxZ||canals.some(c=>Math.abs(p.z-c.z)<p.d/2+o+c.width/2+.18))return false;
 // Do not project a level decal across a hill, water, or a graded road.
 return [l,p.x,r].every(x=>[b,p.z,t].every(z=>heightAt(x,z)<.012));
}
export function facadeContactBand(p:CityBuilding){
 const positions:number[]=[],colors:number[]=[],dark=new T.Color("#000000");
 const rings=offsets.map(o=>loop(p,o).map(a=>({...a,y:Math.max(.129,cityContactGround(a.x,a.z).y+.004)})));
 type SurfacePoint=Point&{y:number};
 function vertex(a:SurfacePoint,alpha:number){
  positions.push(a.x,a.y,a.z);
  colors.push(dark.r,dark.g,dark.b,alpha);
 }
 function tri(a:SurfacePoint,b:SurfacePoint,c:SurfacePoint,aa:number,ab:number,ac:number){
  if((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)<0){[b,c]=[c,b];[ab,ac]=[ac,ab]}
  vertex(a,aa);vertex(b,ab);vertex(c,ac);
 }
 for(let r=0;r<2;r++)for(let i=0;i<8;i++){
  const j=(i+1)%8,a=rings[r],b=rings[r+1],va=alphas[r],vb=alphas[r+1];
  tri(a[i],a[j],b[j],va,va,vb);tri(a[i],b[j],b[i],va,vb,vb);
 }
 return {positions,colors};
}
export function addCityFacadeContact(tiles:readonly T.Group[],buildings:readonly CityBuilding[]){
 const byKey=new Map(tiles.map(tile=>[tile.name.split(" / ")[1],tile]));
 const batches=new Map<string,{positions:number[];colors:number[]}>();
 let count=0,triangles=0;
 for(const p of buildings){
  const key=Math.floor(p.x/cellSize)+":"+Math.floor(p.z/cellSize);
  if(!byKey.has(key)||!facadeContactEligible(p))continue;
  const part=facadeContactBand(p);
  let batch=batches.get(key);if(!batch){batch={positions:[],colors:[]};batches.set(key,batch)}
  batch.positions.push(...part.positions);batch.colors.push(...part.colors);
  count++;triangles+=part.positions.length/9;
 }
 // Vertex alpha is built into Three's basic material path. No texture or
 // extra shader compile variant beyond ordinary RGBA geometry.
 const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const meshes:T.Mesh[]=[];
 for(const [key,b] of batches){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(b.positions,3));
  g.setAttribute("color",new T.Float32BufferAttribute(b.colors,4));
  g.computeBoundingSphere();g.computeBoundingBox();
  const mesh=new T.Mesh(g,material);mesh.name="Intact facade ground contact / "+key;
  mesh.castShadow=false;mesh.receiveShadow=false;byKey.get(key)!.add(mesh);meshes.push(mesh);
 }
 if(!meshes.length)material.dispose();
 return {count,triangles,cells:meshes.length,meshes,
  visibleCells(){return meshes.filter(m=>m.parent?.visible).length},
  setAppearance(high:boolean,night:boolean){material.opacity=(high?.80:1)*(night?.62:1);return material.opacity},
 };
}
