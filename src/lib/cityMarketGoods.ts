/** Original procedural textile and ceramic detail, for the fictional market.
 * All data is generated locally; no named brands or images of real goods. */
export const GOODS_TILE=64,GOODS_PAD=8,GOODS_COLS=4,GOODS_ROWS=2,GOODS_TILES=8;
export const GOODS_WIDTH=GOODS_TILE*GOODS_COLS,GOODS_HEIGHT=GOODS_TILE*GOODS_ROWS;
const inner=GOODS_TILE-2*GOODS_PAD;
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
export function goodsTileUv(tile:number,u:number,v:number):[number,number]{
 return [((tile%GOODS_COLS)*GOODS_TILE+GOODS_PAD+.5+u*(inner-1))/GOODS_WIDTH,(Math.floor(tile/GOODS_COLS)*GOODS_TILE+GOODS_PAD+.5+v*(inner-1))/GOODS_HEIGHT];
}
export function marketGoodsPixels(){
 const rgba=new Uint8Array(GOODS_WIDTH*GOODS_HEIGHT*4);
 for(let tile=0;tile<GOODS_TILES;tile++)for(let yy=0;yy<GOODS_TILE;yy++)for(let xx=0;xx<GOODS_TILE;xx++){
  const x=clamp(xx-GOODS_PAD,0,inner-1),y=clamp(yy-GOODS_PAD,0,inner-1),u=x/(inner-1),v=y/(inner-1);
  let r=255,g=255,b=255;
  if(tile>0&&tile<7){
   const weave=(x%2===0?7:-7)+(y%2===0?6:-6)+Math.sin(x*2.4+y*1.7)*3;
   let val=228+weave;
   if(tile===2)val-=Math.abs(u-.16)<.035||Math.abs(u-.84)<.035?55:0;
   if(tile===3)val-=Math.sin(u*22*Math.PI)>0.84?38:0;
   if(tile===4)val-=((Math.abs(v-.20)<.042)||(Math.abs(v-.80)<.042))?56:0;
   if(tile===5)val-=((Math.floor(u*8)+Math.floor(v*6))%2===0)?25:0;
   if(tile===6)val-=Math.abs((u+v)*8-Math.round((u+v)*8))<.09?38:0;
   if(u<.045||u>.955)val-=15;
   r=val;g=val;b=val;
  }else if(tile===7){
   // Fine concentric fold lines and a small darker cloth core.
   const dx=u-.5,dy=v-.5,rad=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
   const spiral=.5+.5*Math.sin(rad*99-angle);
   let val=226-spiral*32;if(rad<.076)val=113+spiral*24;else if(rad>.45)val-=14;
   r=val;g=val;b=val;
  }
  const i=(((Math.floor(tile/GOODS_COLS)*GOODS_TILE+yy)*GOODS_WIDTH)+(tile%GOODS_COLS)*GOODS_TILE+xx)*4;
  rgba[i]=Math.round(clamp(r,0,255));rgba[i+1]=Math.round(clamp(g,0,255));rgba[i+2]=Math.round(clamp(b,0,255));rgba[i+3]=255;
 }
 return {rgba,width:GOODS_WIDTH,height:GOODS_HEIGHT};
}
/** Chamfered folded cloth silhouette. 3 rings × 8 corners; 44 triangles with
 * a slightly tapered folded edge, reusable at all 21 display positions. */
export function foldedClothMesh(){
 const ring=[[-.50,-.29],[-.32,-.50],[.32,-.50],[.50,-.29],[.50,.29],[.32,.50],[-.32,.50],[-.50,.29]] as const; // z,y
 const position:number[]=[],uv:number[]=[];
 const profile=[{x:-.5,scale:.84},{x:-.39,scale:1},{x:.5,scale:.93}];
 const point=(a:number,i:number)=>{const p=profile[a],q=ring[i%8];return [p.x,q[1]*p.scale,q[0]*p.scale]};
 function vertex(a:number,i:number,cap=false){const p=point(a,i);position.push(...p);uv.push(...(cap?[p[2]+.5,p[1]+.5]:[p[0]+.5,i/8]))}
 for(let a=0;a<2;a++)for(let i=0;i<8;i++){
  // ring z/y orientation: viewed from +X, increasing i is counter-clockwise.
  vertex(a,i);vertex(a+1,i);vertex(a+1,i+1);
  vertex(a,i);vertex(a+1,i+1);vertex(a,i+1);
 }
 for(let i=1;i<7;i++){
  vertex(0,0,true);vertex(0,i,true);vertex(0,i+1,true);
  vertex(2,0,true);vertex(2,i+1,true);vertex(2,i,true);
 }
 return {position:new Float32Array(position),uv:new Float32Array(uv)};
}
export const textileColors=["#6f9993","#bc8067","#d9bd88","#b9c3a8","#8295b0","#caa88a"] as const;
export function textileFolds(x:number,z:number){
 const folds:{x:number;y:number;z:number;w:number;h:number;d:number;rotation:number;tile:number;color:string}[]=[];
 for(let i=0;i<7;i++){
  let bottom=1.043;
  for(let level=0;level<3;level++){
   const h=.077+(i+level)%3*.009,w=.76-(level*.047)+(i%2)*.035,d=.315-level*.016;
   folds.push({x:x+.27+((i*2+level)%3-1)*.023,y:bottom+h/2,z:z-1.19+i*.39+(level%2?.018:-.008),w,h,d,rotation:((i+2*level)%5-2)*.024,tile:1+(i*3+level*2)%6,color:textileColors[(i+level)%textileColors.length]});
   bottom+=h-.006;
  }
 }
 return folds;
}
export function textileRolls(back:number,z:number){
 return Array.from({length:4},(_,i)=>{const diameter=.25+(i%3)*.023;return {x:back+.23,y:1.516+diameter*.5,z:z-.94+i*.61,diameter,length:.48-i%2*.025,tile:2+i,color:["#7d9fa5","#b9755d","#d6ba91","#8ba69c"][i]}});
}
