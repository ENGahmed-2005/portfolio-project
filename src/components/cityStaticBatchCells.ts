import * as T from "three";
/**
 * Keep small/material-local static batches intact. The broad high-polygon
 * batches that previously spanned the whole city are split into loose world
 * cells instead. Mesh bounds remain conservative: no triangle is clipped,
 * and Three's ordinary camera AND light frusta can cull each batch.
 */
export const STATIC_BATCH_CELL=96;
export const STATIC_BATCH_MIN_TRIANGLES=12000;
export type StaticMeshCell={id:string;items:T.Mesh[]};
export function staticTriangleCount(mesh:T.Mesh){
 return (mesh.geometry.index?.count??mesh.geometry.getAttribute("position")?.count??0)/3;
}
export function partitionStaticBatch(items:readonly T.Mesh[]):StaticMeshCell[]{
 if(items.length<8||items.reduce((sum,m)=>sum+staticTriangleCount(m),0)<STATIC_BATCH_MIN_TRIANGLES)return [{id:"all",items:[...items]}];
 const total=new T.Box3(),box=new T.Box3(),center=new T.Vector3(),size=new T.Vector3();
 const points:{mesh:T.Mesh;x:number;z:number;wide:boolean}[]=[];
 for(const mesh of items){
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
  if(!mesh.geometry.boundingBox||mesh.geometry.boundingBox.isEmpty())return [{id:"all",items:[...items]}];
  box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
  if(![box.min.x,box.min.z,box.max.x,box.max.z].every(Number.isFinite))return [{id:"all",items:[...items]}];
  total.union(box);box.getCenter(center);box.getSize(size);
  points.push({mesh,x:center.x,z:center.z,wide:size.x>STATIC_BATCH_CELL||size.z>STATIC_BATCH_CELL});
 }
 total.getSize(size);
 if(Math.max(size.x,size.z)<STATIC_BATCH_CELL*1.25)return [{id:"all",items:[...items]}];
 const cells=new Map<string,T.Mesh[]>();
 for(let i=0;i<points.length;i++){
  const p=points[i],id=p.wide?"wide-"+i:Math.floor(p.x/STATIC_BATCH_CELL)+":"+Math.floor(p.z/STATIC_BATCH_CELL);
  const contained=cells.get(id);if(contained)contained.push(p.mesh);else cells.set(id,[p.mesh]);
 }
 if(cells.size<2||cells.size>32)return [{id:"all",items:[...items]}];
 return [...cells].map(([id,items])=>({id,items}));
}
