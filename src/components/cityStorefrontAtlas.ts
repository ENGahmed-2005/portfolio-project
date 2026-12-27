import * as T from "three";
import {STORE_DISPLAY_SIZE,STORE_TILE_SIZE,STORE_CATEGORY_COUNT,STORE_SHUTTER_COUNT,storeTileRect} from "../lib/cityStorefront";

const palette=["#d5ad6a","#a77851","#a9b3a1","#b76d50","#83936b","#d3c7a9"];
const shelf="#534639",dark="#303b35";
function rng(seed:number){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function rect(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number){c.fillStyle=col;c.fillRect(x,y,w,h)}
function oval(c:CanvasRenderingContext2D,col:string,x:number,y:number,rx:number,ry:number){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill()}
function ledge(c:CanvasRenderingContext2D,y:number){rect(c,"#201f1b",8,y+5,224,7);rect(c,shelf,8,y,224,7);rect(c,"#a28e6e",8,y,224,2)}
function carton(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number){rect(c,"#252d29",x+3,y+3,w,h);rect(c,col,x,y,w,h);rect(c,"#e5d7b7",x+2,y+h*.40,w-4,Math.max(3,h*.22));rect(c,"#ffffff22",x,y,2,h)}
function bottle(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h:number){rect(c,"#292c26",x+2,y+3,w,h);rect(c,col,x,y+6,w,h-6);rect(c,col,x+w*.27,y,w*.46,8);rect(c,"#c9bb97",x+w*.23,y-3,w*.54,4);rect(c,"#e2d3af",x+2,y+h*.54,w-4,h*.19);rect(c,"#ffffff26",x+1,y+8,2,h-10)}
function bread(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number){oval(c,"#27231c",x+2,y+2,w,h);oval(c,"#b88c50",x,y,w,h);oval(c,"#d0a36b",x-2,y-3,w*.92,h*.82);c.strokeStyle="#6d4e31";c.lineWidth=1.5;for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(x+i*w*.5-3,y-4);c.lineTo(x+i*w*.5+3,y+2);c.stroke()}}
function cup(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,col="#d4c6a6"){rect(c,"#171d1b",x+3,y+4,w,h);rect(c,col,x,y,w,h);oval(c,"#eee0b9",x+w/2,y,w/2,3);oval(c,"#705440",x+w/2,y,w*.38,2);c.strokeStyle=col;c.lineWidth=3;c.beginPath();c.arc(x+w,y+h*.4,5,-Math.PI/2,Math.PI/2);c.stroke()}
function bin(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,col:string,rand:()=>number){
 rect(c,"#1d231c",x,y,w,h);rect(c,"#857151",x,y+7,w,h-7);
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){const rx=x+7+i*(w-14)/4,ry=y+6+j*(h-15)/2;oval(c,"#403c28",rx,ry+2,6,5);oval(c,col,rx,ry,5+rand()*1.5,5);oval(c,"#d8cd8a66",rx-1,ry-1,2,1.5)}
 rect(c,"#ae9060",x,y+h-6,w,6);rect(c,"#5d4e34",x,y+h-2,w,2)
}
function display(c:CanvasRenderingContext2D,kind:number,variant:number){
 const rand=rng(kind*811+variant*109+37);
 const wash=c.createLinearGradient(0,0,0,240);wash.addColorStop(0,"#25312d");wash.addColorStop(.5,"#42463b");wash.addColorStop(1,"#635845");c.fillStyle=wash;c.fillRect(0,0,240,240);
 rect(c,"#121d1c",4,3,232,232);rect(c,"#514f40",9,10,222,216);
 // A recessed dark room with sidewall and ceiling, rather than flat green glass.
 let g=c.createLinearGradient(0,0,240,0);g.addColorStop(0,"#252f2b");g.addColorStop(.26,"#535044");g.addColorStop(.75,"#44493e");g.addColorStop(1,"#28332d");c.fillStyle=g;c.fillRect(12,12,216,199);
 rect(c,"#101a18",12,12,216,13);rect(c,"#7e765d",26,25,188,3);
 rect(c,"#d5b982",54,26,45,3);rect(c,"#d5b982",141,26,45,3);
 if(kind===0){ // grocery shelves: bottles, cartons, paper sacks
  for(let row=0;row<3;row++){const y=76+row*61;for(let i=0;i<9;i++){const x=20+i*23,h=26+rand()*13,col=palette[(i+row+variant)%palette.length];if((i+row+variant)%3===0)bottle(c,col,x,y-h,13,h);else carton(c,col,x,y-h,16,h)}ledge(c,y)}
 }else if(kind===1){ // bakery racks, bread silhouettes and sacks
  for(let row=0;row<2;row++){const y=90+row*58;for(let i=0;i<6;i++){bread(c,29+i*36,y-13,14+rand()*3,8+rand()*4)}ledge(c,y)}
  for(let i=0;i<4;i++){carton(c,["#927557","#b0a07c","#9c8768","#c3a46f"][(i+variant)%4],25+i*52,177,35,34)}ledge(c,211);
 }else if(kind===2){ // library / stationery
  for(let row=0;row<3;row++){const y=79+row*62;let x=21;while(x<213){const w=8+Math.floor(rand()*12),h=29+rand()*16;rect(c,"#242b25",x+1,y-h+1,w,h);rect(c,palette[(Math.floor(rand()*6)+variant)%6],x,y-h,w-2,h);rect(c,"#eee0b57a",x+1,y-h+7,Math.max(3,w-4),2);x+=w+1}ledge(c,y)}
 }else if(kind===3){ // cafe: cups and countertop, small menu board
  rect(c,"#242c26",72,36,96,46);rect(c,"#a79169",74,38,92,2);
  for(let i=0;i<3;i++){rect(c,"#cbbd98",82,47+i*10,40+i*9,2);rect(c,"#cbbd98",143,47+i*10,9,2)}
  for(let i=0;i<6;i++)cup(c,22+i*32,100,16,17,i%2?"#a88a65":"#d9ceb1");ledge(c,122);
  rect(c,"#75624a",18,139,204,12);rect(c,"#443a30",23,151,194,64);
  for(let i=0;i<3;i++)rect(c,"#8a7452",26+i*64,154,59,57);
  for(let i=0;i<4;i++)bread(c,49+i*45,135,12,5+rand()*2);
 }else if(kind===4){ // greengrocer: crates of produce
  const produce=["#9c6848","#81934f","#c49b52","#637e51"];
  for(let row=0;row<2;row++){const y=79+row*65;for(let i=0;i<3;i++)bin(c,20+i*68,y,62,43,produce[(i+row+variant)%4],rand);ledge(c,y+43)}
  rect(c,"#877453",16,194,208,19);
 }else{ // small repair shop: spools, boxes, pegboard and safe hand tools
  rect(c,"#8b826a",20,36,200,65);for(let i=0;i<17;i++)for(let j=0;j<5;j++)rect(c,"#534e3f",24+i*11,40+j*11,2,2);
  for(let i=0;i<5;i++){const x=35+i*37;rect(c,"#b4b8ad",x,47,4,25);rect(c,"#986e4b",x-3,71,10,13);oval(c,"#bab4a0",x+2,47,5,4)}
  ledge(c,106);for(let i=0;i<5;i++){carton(c,palette[(i+variant+2)%6],24+i*39,119,32,34)}
  ledge(c,154);for(let i=0;i<4;i++){oval(c,"#333b34",40+i*52,187,20,17);oval(c,"#8f8972",40+i*52,187,15,13);oval(c,"#3c453c",40+i*52,187,6,5)}ledge(c,207);
 }
 // Faint, broad glass crosstalk and sunny reflections, not an opaque neon overlay.
 c.save();c.beginPath();c.rect(9,9,222,222);c.clip();g=c.createLinearGradient(0,0,240,240);g.addColorStop(0,"#c1d0c719");g.addColorStop(.35,"#bdd6ce08");g.addColorStop(.55,"#1a302c20");g.addColorStop(1,"#d5d8bf13");c.fillStyle=g;c.fillRect(9,9,222,222);c.fillStyle="#dce9d916";c.beginPath();c.moveTo(34,10);c.lineTo(66,10);c.lineTo(166,231);c.lineTo(148,231);c.closePath();c.fill();c.restore();
 rect(c,"#819082",8,9,2,221);rect(c,"#23352f",230,9,2,221);
}
function shutter(c:CanvasRenderingContext2D,variant:number){
 const tint=["#87948c","#958c79","#778b8c"][variant];rect(c,"#3b4540",0,0,240,240);rect(c,tint,7,6,226,228);
 const rand=rng(922+variant*351);
 for(let j=0;j<18;j++){const y=8+j*12.4;rect(c,"#313e37",9,y+10,222,2);rect(c,"#d4c9ae36",9,y+1,222,2);rect(c,"#33413a1a",9,y+3,222,7);if(j%3===1)rect(c,"#5d514033",15+rand()*135,y+7,32+rand()*42,4)}
 rect(c,"#596459",8,216,224,15);rect(c,"#313d38",101,216,38,8);rect(c,"#b7ad92",114,215,12,5);rect(c,"#b2a992",7,6,4,228);rect(c,"#343e36",230,6,3,228);
}
export function makeStorefrontAtlas():T.CanvasTexture|null{
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=c.height=STORE_DISPLAY_SIZE;const ctx=c.getContext("2d");if(!ctx)return null;
 // Fully paint every tile, then stretch its edge pixels into the gutter.
 for(let i=0;i<STORE_CATEGORY_COUNT*2+STORE_SHUTTER_COUNT;i++){
  const r=storeTileRect(i),size=r.size;const tile=document.createElement("canvas");tile.width=tile.height=size;
  const t=tile.getContext("2d");if(!t)return null;
  if(i<STORE_CATEGORY_COUNT*2)display(t,Math.floor(i/2),i%2);else shutter(t,i-STORE_CATEGORY_COUNT*2);
  ctx.drawImage(tile,r.innerX,r.innerY);const pad=(STORE_TILE_SIZE-size)/2;
  ctx.drawImage(tile,0,0,1,size,r.x,r.innerY,pad,size);ctx.drawImage(tile,size-1,0,1,size,r.innerX+size,r.innerY,pad,size);
  ctx.drawImage(tile,0,0,size,1,r.innerX,r.y,size,pad);ctx.drawImage(tile,0,size-1,size,1,r.innerX,r.innerY+size,size,pad);
  for(const sx of [0,1])for(const sy of [0,1])ctx.drawImage(tile,sx*(size-1),sy*(size-1),1,1,r.x+sx*(pad+size),r.y+sy*(pad+size),pad,pad);
 }
 const texture=new T.CanvasTexture(c);texture.name="AMK original local shop windows";texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=true;return texture;
}
