import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {canalCopingSegments,canalCopingPixels,COPING_TEXTURE_WIDTH,COPING_TEXTURE_HEIGHT} from "../lib/cityCanalCoping";

/** Same .12m bank volume as the old continuous curb, now with genuine
 * breaks at each deck and one shared original stone finish. */
export function addCityCanalCoping(scene:T.Object3D,canals:readonly {z:number;width:number}[],bounds:{minX:number;maxX:number},bridges:readonly number[],coastX:(z:number)=>number){
 const map=new T.DataTexture(canalCopingPixels(),COPING_TEXTURE_WIDTH,COPING_TEXTURE_HEIGHT,T.RGBAFormat);
 map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.wrapT=T.ClampToEdgeWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.needsUpdate=true;map.name="Original canal limestone, damp bank";
 const material=new T.MeshStandardMaterial({map,roughness:.96});
 let segments=0,triangles=0,batches=0;
 for(const channel of canals){
  const pieces:T.BufferGeometry[]=[];
  for(const edge of [-1,1] as const)for(const {x0,x1} of canalCopingSegments(channel,bounds,bridges,coastX,edge)){
   const z=channel.z+edge*channel.width/2,L=x1-x0,g=new T.BoxGeometry(L,.12,.23);
   g.translate((x0+x1)/2,.18,z);
   const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
   for(let i=0;i<p.count;i++){
    const y=p.getY(i),nz=n.getZ(i),ny=n.getY(i),zt=(p.getZ(i)-z)/.23+.5;
    // Dry cap and outer side; darker lower strip on the water-facing side.
    const v=ny>.5?.58+zt*.32:ny<-.5?.43:nz*edge<-.5?.06+(y-.12)/.12*.39:.60+(y-.12)/.12*.30;
    uv.setXY(i,Math.abs(n.getX(i))>.5?zt*.15:p.getX(i)/1.6,v);
   }
   pieces.push(g);segments++;triangles+=12;
  }
  if(pieces.length){
   const geo=mergeGeometries(pieces);pieces.forEach(g=>g.dispose());
   const mesh=new T.Mesh(geo,material);mesh.name="Segmented original canal coping "+channel.z;mesh.receiveShadow=true;scene.add(mesh);batches++;
  }
 }
 return {textures:[map],segments,triangles,batches};
}
