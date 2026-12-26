import * as T from "three";
import {heightAt} from "@/lib/city";
import {addStreetTree,makeStreetTreeMaterials} from "./cityStreetTree";
import {physicsCubeStarts,physicsPracticeStarts,practiceTilt,type PushBody,type PracticeProp} from "@/lib/cityPlayPhysics";
/** Original visible game-physics props inside a fictional training yard. */
export function addPracticeProps(scene:T.Scene){
 const cubes=new Map<string,T.Group>(),practice=new Map<string,T.Group>();const treeMaterials=makeStreetTreeMaterials();const textures=treeMaterials.texture?[treeMaterials.texture]:[];
 const cubeGeo=new T.BoxGeometry(1,1,1),edgeGeo=new T.EdgesGeometry(cubeGeo);
 const cubeMat=new T.MeshStandardMaterial({color:"#246f78",roughness:.63,metalness:.15});const cornerMat=new T.MeshStandardMaterial({color:"#c0a270",roughness:.45,metalness:.35});const braceGeo=new T.BoxGeometry(.10,.10,.10);
 const edgeMat=new T.LineBasicMaterial({color:"#a4ddd1"});
 for(const p of physicsCubeStarts){const group=new T.Group();const cube=new T.Mesh(cubeGeo,cubeMat);cube.castShadow=true;cube.receiveShadow=true;cube.position.y=.5;group.add(cube);const edges=new T.LineSegments(edgeGeo,edgeMat);edges.position.y=.5;group.add(edges);for(const x of [-.45,.45])for(const z of [-.45,.45])for(const y of [.07,.93]){const corner=new T.Mesh(braceGeo,cornerMat);corner.position.set(x,y,z);group.add(corner)}group.position.set(p.x,heightAt(p.x,p.z)+.13,p.z);scene.add(group);cubes.set(p.id,group)}
 for(const p of physicsPracticeStarts){
  const group=new T.Group();group.position.set(p.x,heightAt(p.x,p.z)+.14,p.z);scene.add(group);practice.set(p.id,group);
  if(p.kind==="tip"){
   // Deliberately stylized non-destructive practice dummy, not a heritage tree.
   const base=new T.Mesh(new T.CylinderGeometry(.52,.65,.15,16),new T.MeshStandardMaterial({color:"#537e76",roughness:.78}));base.position.y=.075;group.add(base);
   const pivot=new T.Group();pivot.name="training-tip-pivot";pivot.position.y=.15;group.add(pivot);
   // Same original procedural olive foliage/trunk geometry as the city, in
   // a clearly distinct training base. The whole visual pivots when nudged.
   const model=addStreetTree(pivot,0,0,true,treeMaterials);model.foliage.trunk.dispose();
   pivot.scale.setScalar(1.24);
  }else{
   const ring=new T.Mesh(new T.RingGeometry(.55,.88,32),new T.MeshBasicMaterial({color:"#e2bf75",transparent:true,opacity:.88,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;group.add(ring);
   const gem=new T.Mesh(new T.OctahedronGeometry(.32),new T.MeshStandardMaterial({color:"#65d3c5",emissive:"#429b9a",emissiveIntensity:.7,roughness:.38}));gem.name="digital-node";gem.position.y=.62;group.add(gem);
  }
 }
 function update(bodies:readonly PushBody[],props:readonly PracticeProp[],time:number,reduced:boolean){
  for(const b of bodies)cubes.get(b.id)?.position.set(b.x,heightAt(b.x,b.z)+.13,b.z);
  for(const p of props){const g=practice.get(p.id);if(!g)continue;
   if(p.kind==="tip"){const pivot=g.getObjectByName("training-tip-pivot");if(pivot){pivot.rotation.z=-Math.cos(p.angle)*practiceTilt(p,time,reduced);pivot.rotation.x=Math.sin(p.angle)*practiceTilt(p,time,reduced)}}
   else{const gem=g.getObjectByName("digital-node");if(gem){gem.visible=p.activatedAt===null;if(!reduced){gem.rotation.y=time*.9;gem.position.y=.62+Math.sin(time*2)*.08}}}
  }
 }
 return {update,textures};
}
