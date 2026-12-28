import * as T from "three";
type Vec=[number,number,number];type Quad=readonly[number,number,number,number];
export type ControlMesh={vertices:Vec[];faces:Quad[]};
const avg=(v:readonly Vec[]):Vec=>[0,1,2].map(i=>v.reduce((s,p)=>s+p[i],0)/v.length) as Vec;
const key=(a:number,b:number)=>`${Math.min(a,b)}:${Math.max(a,b)}`;
/** Closed, shared control cage with support loops at a bounded world-space
 * distance from the outer edges. Not a rounded primitive or cosmetic normals. */
export function stoneControlCage(w:number,h:number,d:number,bevel=.07):ControlMesh{
 if(![w,h,d,bevel].every(n=>Number.isFinite(n)&&n>0))throw Error("Invalid stone cage size");
 const dims=[w,h,d],axes=dims.map(s=>{const e=Math.min(bevel,s*.25);return [-s/2,-s/2+e,s/2-e,s/2]});
 const vertices:Vec[]=[],faces:Quad[]=[],ids=new Map<string,number>();
 const vert=(a:number[])=>{const k=a.join(":");let v=ids.get(k);if(v===undefined){v=vertices.length;ids.set(k,v);vertices.push([axes[0][a[0]],axes[1][a[1]],axes[2][a[2]]])}return v};
 for(let axis=0;axis<3;axis++)for(const side of [0,3])for(let j=0;j<3;j++)for(let k=0;k<3;k++){
  const u=(axis+1)%3,v=(axis+2)%3;const points=[[j,k],[j+1,k],[j+1,k+1],[j,k+1]].map(([a,b])=>{const p=[0,0,0];p[axis]=side;p[u]=a;p[v]=b;return vert(p)}) as [number,number,number,number];
  faces.push(side===3?points:[points[3],points[2],points[1],points[0]]);
 }
 return {vertices,faces};
}
/** One explicit Catmull–Clark step on a closed quad manifold. Face, edge
 * and original vertex stencils are computed once, not during rendering. */
export function catmullClark(mesh:ControlMesh):ControlMesh{
 const {vertices,faces}=mesh,centers=faces.map(f=>avg(f.map(i=>vertices[i]))),vertexFaces=vertices.map(()=>[] as number[]),vertexEdges=vertices.map(()=>[] as string[]);
 const edges=new Map<string,{a:number;b:number;faces:number[];point?:Vec;index?:number}>();
 for(let f=0;f<faces.length;f++){const q=faces[f];for(let j=0;j<4;j++){const a=q[j],b=q[(j+1)%4],k=key(a,b);let e=edges.get(k);if(!e){e={a,b,faces:[]};edges.set(k,e);vertexEdges[a].push(k);vertexEdges[b].push(k)}e.faces.push(f);vertexFaces[a].push(f)}}
 for(const e of edges.values()){if(e.faces.length!==2)throw Error("Stone cage is not closed");e.point=avg([vertices[e.a],vertices[e.b],centers[e.faces[0]],centers[e.faces[1]]])}
 const out=vertices.map((p,i)=>{const n=vertexFaces[i].length,F=avg(vertexFaces[i].map(f=>centers[f])),R=avg(vertexEdges[i].map(k=>{const e=edges.get(k)!;return avg([vertices[e.a],vertices[e.b]])}));return [0,1,2].map(k=>(F[k]+2*R[k]+(n-3)*p[k])/n) as Vec});
 for(const e of edges.values()){e.index=out.length;out.push(e.point!)}const faceStart=out.length;out.push(...centers);
 const quads:Quad[]=[];for(let f=0;f<faces.length;f++){const q=faces[f];for(let j=0;j<4;j++)quads.push([q[j],edges.get(key(q[j],q[(j+1)%4]))!.index!,faceStart+f,edges.get(key(q[(j+3)%4],q[j]))!.index!])}
 return {vertices:out,faces:quads};
}
export function subdividedStoneGeometry(w:number,h:number,d:number,bevel=.07){
 const mesh=catmullClark(stoneControlCage(w,h,d,bevel));const max=[0,1,2].map(a=>Math.max(...mesh.vertices.map(v=>Math.abs(v[a]))));
 const positions=mesh.vertices.flatMap(v=>[v[0]*w/(2*max[0]),v[1]*h/(2*max[1]),v[2]*d/(2*max[2])]);const idx=mesh.faces.flatMap(q=>[q[0],q[1],q[2],q[0],q[2],q[3]]);
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.setIndex(idx);g.computeVertexNormals();
 // World orientation/UV is unused by the original untextured stone material,
 // but an exact attribute layout keeps it within the existing stone batch.
 const out=g.toNonIndexed();g.dispose();out.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(out.attributes.position.count*2),2));out.computeBoundingBox();out.computeBoundingSphere();return out;
}
