import * as T from "three";
import {cityExhibits,type CityExhibitId} from "@/lib/cityExhibits";
/** Real small fold-up project guide on an existing desk. No ground obstacle. */
export function addCityExhibit(desk:T.Group,id:CityExhibitId,side:number){
 const data=cityExhibits[id],pivot=new T.Group();pivot.name="Interactive project field guide: "+id;
 pivot.position.set(side*.84,1.045,0);desk.add(pivot);
 const base=new T.Mesh(new T.BoxGeometry(.66,.045,1.24),new T.MeshStandardMaterial({color:"#a68f65",roughness:.82}));
 base.position.set(-side*.34,.02,0);pivot.add(base);
 const c=document.createElement("canvas");c.width=768;c.height=512;const g=c.getContext("2d")!;
 g.fillStyle="#223f35";g.fillRect(0,0,768,512);g.fillStyle=data.color;g.fillRect(0,0,768,116);
 g.textBaseline="middle";g.textAlign="center";g.fillStyle="#fff0d4";g.font="bold 53px Arial";g.fillText(data.name,384,58,710);
 g.font="bold 34px Arial";g.fillText(data.en,384,157,700);g.direction="rtl";g.font="bold 40px Arial";g.fillText(data.ar,384,208,708);g.direction="ltr";
 for(let i=0;i<3;i++){const x=32+i*242;g.fillStyle="#e6d9b7";g.fillRect(x,270,220,150);g.fillStyle="#355547";g.font="bold 35px Arial";g.fillText(String(i+1).padStart(2,"0"),x+110,309,205);g.font="bold 26px Arial";g.fillText(data.steps[i],x+110,372,208)}
 g.fillStyle="#d9c99d";g.font="bold 26px Arial";g.fillText("E · OPEN THE INTERACTIVE LAB",384,473,710);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
 // Plane width along Z and height along X. Rotate the panel around its near edge.
 // The local orientation is flipped for east-facing desks so text stays upright.
 const face=new T.Mesh(new T.PlaneGeometry(1.19,.625),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
 face.rotation.set(-Math.PI/2,0,side*Math.PI/2);face.position.set(-side*.34,.046,0);pivot.add(face);
 let fraction=0;
 function step(open:boolean,reduced:boolean){const target=open?1:0;const next=reduced?target:fraction+(target-fraction)*.24;fraction=Math.abs(next-target)<.015?target:next;pivot.rotation.z=-side*fraction*(Math.PI*.48);return fraction}
 return {id,side,pivot,texture:tex,step,fraction:()=>fraction};
}
