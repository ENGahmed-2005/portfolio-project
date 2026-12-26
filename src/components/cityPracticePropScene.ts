import * as T from "three";
import {heightAt} from "@/lib/city";
import {physicsCubeStarts,physicsPracticeStarts,practiceTilt,type PushBody,type PracticeProp} from "@/lib/cityPlayPhysics";
/** Original visible game-physics props inside a fictional training yard. */
export function addPracticeProps(scene:T.Scene){
 const cubes=new Map<string,T.Group>(),practice=new Map<string,T.Group>();
 const cubeGeo=new T.BoxGeometry(1,1,1),edgeGeo=new T.EdgesGeometry(cubeGeo);
 const cubeMat=new T.MeshStandardMaterial({color:"#246f78",roughness:.63,metalness:.15});
 const edgeMat=new T.LineBasicMaterial({color:"#a4ddd1"});
 for(const p of physicsCubeStarts){const group=new T.Group();const cube=new T.Mesh(cubeGeo,cubeMat);cube.castShadow=true;cube.receiveShadow=true;cube.position.y=.5;group.add(cube);const edges=new T.LineSegments(edgeGeo,edgeMat);edges.position.y=.5;group.add(edges);group.position.set(p.x,heightAt(p.x,p.z)+.13,p.z);scene.add(group);cubes.set(p.id,group)}
 const treeTrunk=new T.MeshStandardMaterial({color:"#83664b",roughness:.91}),treeLeaves=new T.MeshStandardMaterial({color:"#7fba9a",roughness:.85});
 for(const p of physicsPracticeStarts){
  const group=new T.Group();group.position.set(p.x,heightAt(p.x,p.z)+.14,p.z);scene.add(group);practice.set(p.id,group);
  if(p.kind==="tip"){
   // Deliberately stylized non-destructive practice dummy, not a heritage tree.
   const base=new T.Mesh(new T.CylinderGeometry(.52,.65,.15,16),new T.MeshStandardMaterial({color:"#537e76",roughness:.78}));base.position.y=.075;group.add(base);
   const pivot=new T.Group();pivot.name="training-tip-pivot";pivot.position.y=.15;group.add(pivot);
   const trunk=new T.Mesh(new T.CylinderGeometry(.12,.21,2.55,12),treeTrunk);trunk.position.y=1.275;trunk.castShadow=true;pivot.add(trunk);
   for(const [x,y,z,r] of [[0,2.55,0,.75],[-.45,2.2,.12,.60],[.45,2.32,-.08,.61],[0,2.98,0,.53]]){const leaf=new T.Mesh(new T.IcosahedronGeometry(r,1),treeLeaves);leaf.position.set(x,y,z);leaf.castShadow=true;pivot.add(leaf)}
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
 return {update};
}
