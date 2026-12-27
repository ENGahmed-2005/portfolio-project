import * as T from "three";
import {hills,heightAt,bounds} from "@/lib/city";
import {hillLandscapeEdge,hillSurfaceOffset,hillPlants} from "@/lib/cityHillLandscape";
import {createHillSoilPixels,hillOliveSprays,HILL_LEAF_CARDS_PER_TREE} from "@/lib/cityHillDetail";

/** Authored landscape with rounded terrain blending, soil grain, and instanced olive-like vegetation. */
export function addCityHillLandscape(scene:T.Object3D,leafAtlas:T.Texture|null=null){
 const positions:number[]=[],colors:number[]=[],uv:number[]=[],idx:number[]=[];
 const green=new T.Color("#87976a"),dry=new T.Color("#b6a47e"),edge=new T.Color("#c5bca9"),clay=new T.Color("#a69872");
 const segments=72,rings=22;
 for(const hill of hills){
  const base=positions.length/3;
  for(let j=0;j<=rings;j++)for(let i=0;i<=segments;i++){
   const r=j/rings,a=i/segments*Math.PI*2,edgeR=hillLandscapeEdge(hill,a);
   // Keep the full analytic height footprint, with a subtly wandering flat fringe.
   const radial=r*(1+(edgeR-1)*Math.pow(r,6));
   const x=Math.max(bounds.minX,Math.min(bounds.maxX,hill.x+Math.cos(a)*hill.rx*radial)),z=Math.max(bounds.minZ,Math.min(bounds.maxZ,hill.z+Math.sin(a)*hill.rz*radial));
   const h=heightAt(x,z),fade=T.MathUtils.smoothstep(r,.67,1),mottle=.5+.5*Math.sin(x*.69+Math.cos(z*.43)*2.4)*Math.cos(z*.81+Math.sin(x*.32));
   positions.push(x,h+hillSurfaceOffset(r),z);uv.push(x/2.3,z/2.3);
   const c=green.clone().lerp(dry,.18+mottle*.42).lerp(clay,.15*Math.sin(x*.25+z*.38)**2).lerp(edge,fade);colors.push(c.r,c.g,c.b);
   if(j<rings&&i<segments){const k=base+j*(segments+1)+i,n=k+segments+1;idx.push(k,k+1,n,k+1,n+1,n)}
  }
 }
 const terrain=new T.BufferGeometry();terrain.setAttribute("position",new T.Float32BufferAttribute(positions,3));terrain.setAttribute("color",new T.Float32BufferAttribute(colors,3));terrain.setAttribute("uv",new T.Float32BufferAttribute(uv,2));terrain.setIndex(idx);terrain.computeVertexNormals();
 const canvas=document.createElement("canvas");canvas.width=128;canvas.height=128;const ctx=canvas.getContext("2d")!;ctx.fillStyle="#eae9e7";ctx.fillRect(0,0,128,128);let seed=101;
 for(let i=0;i<2800;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=(seed>>>16)%128;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=(seed>>>16)%128;ctx.fillStyle=i%3?"#63665018":"#ffffff55";ctx.fillRect(x,y,1+(i%7===0?1:0),1)}
 const grain=new T.CanvasTexture(canvas);grain.colorSpace=T.SRGBColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;
 const pixels=createHillSoilPixels();
 const makeMap=(data:Uint8Array<ArrayBuffer>,name:string,colorSpace:T.ColorSpace)=>{const map=new T.DataTexture(data,pixels.size,pixels.size);map.name=name;map.colorSpace=colorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.needsUpdate=true;return map};
 const soil=makeMap(pixels.albedo,"Original hill packed soil",T.SRGBColorSpace),soilNormal=makeMap(pixels.normal,"Original hill microrelief",T.NoColorSpace);
 const material=new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.98});material.normalScale.set(.43,.43);
 const ground=new T.Mesh(terrain,material);ground.name="Rounded hill landscape";ground.receiveShadow=true;scene.add(ground);
 const plots=hills.map(hillPlants),trees=plots.flatMap(p=>p.trees),shrubs=plots.flatMap(p=>p.shrubs);
 const bark=new T.CylinderGeometry(.065,.13,1,7),leaf=new T.IcosahedronGeometry(1,1),scrub=new T.IcosahedronGeometry(1,0);
 const trunk=new T.InstancedMesh(bark,new T.MeshStandardMaterial({color:"#786957",roughness:1}),trees.length*4);
 const crowns=new T.InstancedMesh(leaf,new T.MeshStandardMaterial({color:"#fff",roughness:.95}),trees.length*9);
 const brush=new T.InstancedMesh(scrub,new T.MeshStandardMaterial({color:"#fff",roughness:1}),shrubs.length*3);
 // HD replaces rather than stacks the old broad geometric olive crowns.
 // Shared geometry/instancing, alpha cutout reuses the existing original
 // street-leaf texture; no new model or image download.
 const core=new T.InstancedMesh(leaf,new T.MeshStandardMaterial({color:"#fff",roughness:.95}),trees.length*5);
 const sprayGeo=new T.PlaneGeometry(1,1);const uvAttr=sprayGeo.getAttribute("uv");
 for(let i=0;i<uvAttr.count;i++)uvAttr.setXY(i,(3+uvAttr.getX(i)*122)/256,(3+uvAttr.getY(i)*122)/128);
 const sprays=new T.InstancedMesh(sprayGeo,new T.MeshStandardMaterial({map:leafAtlas,alphaTest:.28,side:T.DoubleSide,roughness:.88}),trees.length*HILL_LEAF_CARDS_PER_TREE);

 const dummy=new T.Object3D();const tint=new T.Color();
 function matrix(batch:T.InstancedMesh,i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx=0,ry=0,rz=0){
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);
 }
 trees.forEach((t,i)=>{
  const s=t.scale;matrix(trunk,i*4,t.x,t.y+.94*s,t.z,s,1.9*s,s,0,t.turn,.08);
  for(let k=0;k<3;k++){const a=t.turn+k*Math.PI*2/3;matrix(trunk,i*4+1+k,t.x+Math.cos(a)*.31*s,t.y+1.44*s,t.z+Math.sin(a)*.31*s,.60*s,.96*s,.6*s,Math.sin(a)*.54,0,-Math.cos(a)*.54)}
  for(let k=0;k<9;k++){const a=t.turn+k*2.4,r=k===8?0:.53*s;matrix(crowns,i*9+k,t.x+Math.cos(a)*r,t.y+(1.94+(k%3)*.18)*s,t.z+Math.sin(a)*r,(.53+(k%3)*.06)*s,(.44+(k%2)*.14)*s,.53*s,.15,a,.13);crowns.setColorAt(i*9+k,tint.set(["#6e8055","#8c9b6e","#a1ad82"][k%3]))}
  for(let k=0;k<5;k++){const a=t.turn+k*2.399,r=k===4?0:.28*s;matrix(core,i*5+k,t.x+Math.cos(a)*r,t.y+(2.02+(k%2)*.12)*s,t.z+Math.sin(a)*r,.27*s,.24*s,.28*s,.28,a,.25);core.setColorAt(i*5+k,tint.set(["#445b3b","#526543","#60704a","#495d40","#596e48"][k]))}
  hillOliveSprays(s,t.turn).forEach((v,k)=>{const index=i*HILL_LEAF_CARDS_PER_TREE+k;matrix(sprays,index,t.x+v.x,t.y+v.y,t.z+v.z,v.width,v.height,1,v.rx,v.ry,v.rz);sprays.setColorAt(index,tint.set(v.tint))});

 });
 shrubs.forEach((t,i)=>{for(let k=0;k<3;k++){const a=t.turn+k*2.09,s=t.scale;matrix(brush,i*3+k,t.x+Math.cos(a)*s*.31,t.y+s*.24,t.z+Math.sin(a)*s*.31,s*.56,s*.35,s*.52,.1,a,.15);brush.setColorAt(i*3+k,tint.set(["#9d9d6b","#7c8a59","#b1aa77"][k]))}});
 for(const [mesh,name] of [[trunk,"Hill olive trunks"],[crowns,"Hill olive foliage"],[brush,"Hill scrub"] ] as const){mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=mesh!==brush;mesh.computeBoundingSphere();scene.add(mesh)}
 core.name="Hill olive HD crown cores";core.castShadow=true;core.receiveShadow=true;core.computeBoundingSphere();scene.add(core);
 sprays.name="Hill olive HD leaf sprays";sprays.castShadow=false;sprays.receiveShadow=true;sprays.computeBoundingSphere();scene.add(sprays);
 for(const mesh of [core,sprays]){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
 function setQuality(high:boolean){
  const detail=high&&Boolean(leafAtlas),map=high?soil:grain,normal=high?soilNormal:null;
  crowns.visible=!detail;core.visible=detail;sprays.visible=detail;
  if(material.map!==map||material.normalMap!==normal){material.map=map;material.normalMap=normal;material.needsUpdate=true}
 }
 setQuality(false);
 return {setQuality,hasLeafDetail:Boolean(leafAtlas),detailCards:leafAtlas?trees.length*HILL_LEAF_CARDS_PER_TREE:0,detailCoreFaces:trees.length*5*((leaf.index?.count??leaf.attributes.position.count)/3),textures:[grain,soil,soilNormal],triangles:idx.length/3+trees.length*4*((bark.index?.count||0)/3)+trees.length*9*(leaf.attributes.position.count/3)+shrubs.length*3*(scrub.attributes.position.count/3),trees:trees.length,shrubs:shrubs.length};
}
