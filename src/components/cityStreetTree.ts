import * as T from "three";
import {streetTreeRandom} from "../lib/cityStreetTree";
import {buildStreetTreeGeometry} from "./cityStreetTreeGeometry";

/** Original stylised lanceolate leaf sprays. Alpha cutout (rather than
 * transparent sorting) keeps distinct silhouettes at close/mid range.
 * Created only when 3D starts; no external assets or network. */
function leafAtlas(){
 if(typeof document==="undefined")return null;
 const canvas=document.createElement("canvas");canvas.width=256;canvas.height=128;
 const context=canvas.getContext("2d");if(!context)return null;const c:CanvasRenderingContext2D=context;
 const colors=["#71875b","#91a073","#98a97b","#b0b98b","#667c57","#a7b18d"];
 function leaf(cx:number,cy:number,len:number,width:number,angle:number,col:string){
  c.save();c.translate(cx,cy);c.rotate(angle);c.fillStyle=col;c.beginPath();c.moveTo(-len*.51,0);c.bezierCurveTo(-len*.15,-width*.67,len*.25,-width*.40,len*.51,0);c.bezierCurveTo(len*.18,width*.50,-len*.19,width*.61,-len*.51,0);c.fill();
  c.strokeStyle="#c2c6a04d";c.lineWidth=.6;c.beginPath();c.moveTo(-len*.40,0);c.lineTo(len*.38,0);c.stroke();c.restore();
 }
 for(let tile=0;tile<2;tile++){
  const rand=streetTreeRandom(7001+tile*141);c.save();c.translate(tile*128,0);c.beginPath();c.rect(3,3,122,122);c.clip();
  // Layered slender lateral shoots and paired leaves; leave small gaps
  // around the perimeter instead of putting a solid rectangle into alpha.
  for(let j=0;j<7;j++){
   const angle=-Math.PI/2+(j-3)*.46+(rand()-.5)*.17;
   const rootX=64+(rand()-.5)*10,rootY=79+(rand()-.5)*8,len=37+rand()*21;
   const tipX=rootX+Math.cos(angle)*len,tipY=rootY+Math.sin(angle)*len;
   c.strokeStyle=j%2?"#726f4f":"#927d54";c.lineWidth=1.65;c.beginPath();c.moveTo(rootX,rootY);c.quadraticCurveTo((rootX+tipX)/2+2,(rootY+tipY)/2,tipX,tipY);c.stroke();
   for(let k=0;k<5;k++){
    const t=.19+k*.16,px=rootX+(tipX-rootX)*t,py=rootY+(tipY-rootY)*t;
    for(const side of [-1,1]){
     const a=angle+side*(.68+rand()*.43),l=12+rand()*7,w=6+rand()*3;
     leaf(px+Math.cos(a)*l*.40,py+Math.sin(a)*l*.40,l,w,a,colors[Math.floor(rand()*colors.length)]);
    }
   }
   leaf(tipX,tipY,14,6,angle,colors[j%colors.length]);
  }
  // Lower sprays make the same tile useful when tilted in 3D.
  for(let j=0;j<4;j++){
   const angle=.42+j*.77,rootX=62,rootY=73,len=26+rand()*14;
   for(let k=1;k<4;k++){
    const t=k/4,px=rootX+Math.cos(angle)*len*t,py=rootY+Math.sin(angle)*len*t;
    for(const side of [-1,1]){const a=angle+side*.72;leaf(px+Math.cos(a)*5,py+Math.sin(a)*5,13+rand()*5,7,a,colors[Math.floor(rand()*colors.length)])}
   }
  }
  c.restore();
 }
 const texture=new T.CanvasTexture(canvas);texture.name="AMK original olive leaf sprays";texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=true;return texture;
}
export function makeStreetTreeMaterials(){
 const texture=leafAtlas();
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
 const leaves=texture?new T.MeshStandardMaterial({vertexColors:true,map:texture,alphaTest:.28,side:T.DoubleSide,roughness:.88,metalness:0}):null;
 return {solid,leaves,texture};
}
export function addStreetTree(scene:T.Object3D,x:number,z:number,quality:boolean,materials:ReturnType<typeof makeStreetTreeMaterials>){
 const geometry=buildStreetTreeGeometry(x,z,quality);
 const solid=new T.Mesh(geometry.solid,materials.solid);solid.position.set(x,0,z);solid.castShadow=true;solid.receiveShadow=true;solid.userData.ownedStreetTreeGeometry=true;scene.add(solid);
 let leafMesh:T.Mesh|undefined;
 if(materials.leaves){const leaves=new T.Mesh(geometry.leaves,materials.leaves);leaves.position.set(x,0,z);leaves.castShadow=false;leaves.receiveShadow=true;leaves.userData.ownedStreetTreeGeometry=true;scene.add(leaves);leafMesh=leaves}
 else geometry.leaves.dispose();
 const b=geometry.canopy.translate(new T.Vector3(x,0,z));
 const foliage={node:solid,leafMesh,full:geometry.solid,trunk:geometry.trunk,bounds:{min:{x:b.min.x,y:b.min.y,z:b.min.z},max:{x:b.max.x,y:b.max.y,z:b.max.z}},hidden:false};
 return {foliage,scale:geometry.scale,licensedSlot:geometry.licensedSlot,cards:materials.leaves?geometry.cards:0,triangles:materials.leaves?geometry.triangles:geometry.triangles-geometry.cards*2};
}
