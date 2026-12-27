import {interiorObstacles} from "./cityInterior";
/** Original low-detail room furnishing. Every object is confined to the
 * existing furniture obstacle, so decorative additions never block movement. */
export type RoomPropTheme="bookcase"|"learning"|"workbench";
export type RoomPropBox={obstacle:number;x:number;y:number;z:number;w:number;h:number;d:number;color:string};
export type RoomPropFace={obstacle:number;side:1|-1;x:number;y:number;z:number;width:number;height:number;tile:number};
export type RoomPropTile={title:string;subtitle:string;color:string};
export type RoomPropPlan={theme:RoomPropTheme;boxes:RoomPropBox[];faces:RoomPropFace[];tiles:RoomPropTile[];items:number;chairs:number};
const books:RoomPropTile[]=[
 {title:"READ",subtitle:"01",color:"#365b60"},{title:"FOCUS",subtitle:"02",color:"#94654f"},
 {title:"PLAN",subtitle:"03",color:"#71825d"},{title:"NOTES",subtitle:"04",color:"#b59864"},
 {title:"TIME",subtitle:"05",color:"#586b83"},{title:"REVIEW",subtitle:"06",color:"#7a4840"},
 {title:"STUDY",subtitle:"07",color:"#4f6451"},{title:"TASKS",subtitle:"08",color:"#897354"}
];
const school:RoomPropTile[]=[
 {title:"أ",subtitle:"READ",color:"#e7d9a8"},{title:"ب",subtitle:"MATCH",color:"#c5d8b3"},{title:"ت",subtitle:"PRACTICE",color:"#c6dbdb"}
];
const workbench:RoomPropTile[]=[
 {title:"REACT UI",subtitle:"LOCAL LAB",color:"#213e36"},{title:"REST API",subtitle:"GET /products",color:"#213e36"},{title:"POSTGRESQL",subtitle:"DATA MODEL",color:"#213e36"}
];
const studio:RoomPropTile[]=[
 {title:"LAYOUT",subtitle:"WIREFRAME",color:"#304149"},{title:"DESIGN",subtitle:"PROTOTYPE",color:"#304149"},{title:"BUILD",subtitle:"LOCAL DEMO",color:"#304149"}
];
export function roomPropPlan(layout:string):RoomPropPlan|null{
 const theme:RoomPropTheme|null=layout==="library"?"bookcase":layout==="school"?"learning":layout==="workshop"||layout==="studio"?"workbench":null;
 if(!theme)return null;
 const tiles=theme==="bookcase"?books:theme==="learning"?school:layout==="studio"?studio:workbench;
 const boxes:RoomPropBox[]=[],faces:RoomPropFace[]=[];let items=0,chairs=0;
 function add(obstacle:number,color:string,x:number,y:number,z:number,w:number,h:number,d:number){boxes.push({obstacle,x,y,z,w,h,d,color})}
 function face(obstacle:number,side:1|-1,x:number,y:number,z:number,width:number,height:number,tile:number){faces.push({obstacle,side,x,y,z,width,height,tile})}
 for(let i=1;i<interiorObstacles.length;i++){
  const o=interiorObstacles[i],side:1|-1=o.x>0?1:-1;
  if(theme==="bookcase"){
   for(let row=0;row<3;row++)for(let j=0;j<8;j++){
    const tile=(i+j+row*3)%tiles.length,c=tiles[tile].color;
    const x=o.x-side*.16,z=o.z+(j-3.5)*o.d*.104;
    const h=.29+.037*((i*5+j*3+row*2)%5),d=o.d*(.084+.003*((i+j)%4)),y=.845+row*.58+h/2;
    // Paper edges and hardback covers, plus inward-facing printed spine.
    add(i,"#e3d9bf",x+side*.016,y,z,.322,h*.94,d*.77);
    add(i,c,x-side*.167,y,z,.046,h,d);
    for(const edge of [-1,1])add(i,c,x,y,z+edge*d*.445,.36,h,.026);
    face(i,side,x-side*.193,y,z,d*.94,h*.94,tile);items++;
   }
  }else{
   // One tucked chair, entirely inside existing table footprint.
   const cx=o.x-side*.43,cz=o.z;
   add(i,"#435759",cx,.44,cz,.46,.076,.47);
   for(const dx of [-.17,.17])for(const dz of [-.17,.17])add(i,"#435759",cx+dx,.207,cz+dz,.046,.414,.046);
   add(i,"#435759",cx-side*.19,.655,cz,.055,.38,.48);
   add(i,"#bda17a",cx-side*.224,.70,cz,.025,.25,.37);
   chairs++;
   if(theme==="learning"){
    for(let j=0;j<3;j++){
     const z=o.z+(j-1)*o.d*.255,x=o.x+side*.23,tile=(j+i)%tiles.length;
     add(i,"#a17c59",x,1.06,z,.24,.06,.46);
     add(i,"#d2c49e",x,1.235,z,.048,.30,.42);
     face(i,side,x-side*.027,1.235,z,.395,.273,tile);items++;
     // Small notebook, pages and pencil on the open front edge.
     const bx=o.x-side*.23;
     add(i,"#e8dec5",bx,1.061,z,.34,.047,.29);
     add(i,j%2?"#6c8470":"#af8761",bx,1.09,z,.35,.012,.30);
     add(i,"#ad844b",bx+.035,1.109,z+.10,.21,.016,.019);
    }
   }else{
    for(let j=0;j<2;j++){
     const z=o.z+(j-.5)*o.d*.40,x=o.x-side*.045,tile=(j+i)%tiles.length;
     add(i,"#343c3b",x,1.063,z,.54,.061,.66);
     add(i,"#777f7c",x-side*.015,1.10,z,.33,.013,.58);
     add(i,"#343c3b",x-side*.18,1.113,z,.10,.009,.24);
     add(i,"#313d3b",x+side*.235,1.285,z,.054,.41,.66);
     face(i,side,x+side*.204,1.285,z,.59,.34,tile);items++;
    }
   }
  }
 }
 return {theme,boxes,faces,tiles,items,chairs};
}
