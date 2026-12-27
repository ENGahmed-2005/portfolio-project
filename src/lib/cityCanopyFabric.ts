/** Original harbour courtyard fabric profile. The shade cloth stays on its
 * existing supports; these seams are a visual pass, not collision geometry. */
type Point=readonly [number,number,number];
export type SailSpec={x0:number;x1:number;z0:number;z1:number;phase:number;color:string;hem:string;stitch:string};
export const sailGrid={n:12,m:6} as const;
export const harbourSails:readonly SailSpec[]=[
 {x0:-100.02,x1:-96.15,z0:54.28,z1:56.5,phase:.1,color:"#dbc69f",hem:"#b7a17b",stitch:"#cfb991"},
 {x0:-96.15,x1:-92.15,z0:54.28,z1:56.5,phase:1.4,color:"#bcae88",hem:"#9f906d",stitch:"#ac9e79"},
 {x0:-92.15,x1:-88.28,z0:54.35,z1:56.48,phase:2.4,color:"#809990",hem:"#617c72",stitch:"#708880"},
];
/** Exact V224 sail surface, evaluated at grid points for the base mesh. */
export function sailPoint(s:SailSpec,u:number,t:number):Point{
 return [s.x0+(s.x1-s.x0)*u+.09*Math.sin(t*Math.PI),
  3.02+(3.64-3.02)*t-.29*Math.sin(Math.PI*u)*Math.sin(Math.PI*t)+.065*Math.sin(Math.PI*2*u+s.phase)*Math.sin(Math.PI*t),
  s.z0+(s.z1-s.z0)*t+.12*Math.sin(Math.PI*u+t)];
}
/** Piecewise planar interpolation on exactly the two rendered grid triangles.
 * Overlay ribbons are placed 7 mm on each side to avoid z-fighting. */
export function sailSurface(s:SailSpec,u:number,t:number):Point{
 const {n,m}=sailGrid,a=Math.min(n-1,Math.max(0,Math.floor(u*n))),b=Math.min(m-1,Math.max(0,Math.floor(t*m)));
 const x=u*n-a,y=t*m-b,A=sailPoint(s,a/n,b/m),B=sailPoint(s,(a+1)/n,b/m),C=sailPoint(s,(a+1)/n,(b+1)/m),D=sailPoint(s,a/n,(b+1)/m);
 const w=x>=y?[1-x,x-y,y,0]:[1-y,0,x,y-x];
 return [0,1,2].map(k=>A[k]*w[0]+B[k]*w[1]+C[k]*w[2]+D[k]*w[3]) as unknown as Point;
}
export type FabricRibbon={color:string;positions:number[];uv:number[];triangles:number;kind:"hem"|"seam"|"fold"};
export function buildSailRibbons(s:SailSpec):FabricRibbon[]{
 const {n,m}=sailGrid,ribbons:FabricRibbon[]=[];
 // Each strip is subdivided at the cloth grid. We also split the narrow
 // face at its original diagonal crossing, for exact interpolated height.
 function band(horizontal:boolean,lo:number,hi:number,color:string,kind:"hem"|"seam"){
  const positions:number[]=[],uv:number[]=[];
  type Param=readonly [number,number];
  const push=(q:Param,side:number)=>{
   const p=sailSurface(s,...q);positions.push(p[0],p[1]+side*.009,p[2]);uv.push(p[0]*2,p[2]*2);
  };
  // Intersect a strip with each existing grid cell, then clip the resulting
  // rectangle along that cell's diagonal. Every emitted triangle lies on
  // exactly one original cloth facet, offset vertically by 9 mm.
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const u0=Math.max(i/n,horizontal?0:lo),u1=Math.min((i+1)/n,horizontal?1:hi);
   const t0=Math.max(j/m,horizontal?lo:0),t1=Math.min((j+1)/m,horizontal?hi:1);
   if(u1-u0<1e-8||t1-t0<1e-8)continue;
   const rect:Param[]=[[u0,t0],[u1,t0],[u1,t1],[u0,t1]];
   for(const half of [-1,1]){
    const val=(q:Param)=>half*(q[0]*n-i-(q[1]*m-j));
    const poly:Param[]=[];
    for(let k=0;k<rect.length;k++){
     const a=rect[k],b=rect[(k+1)%rect.length],fa=val(a),fb=val(b);
     if(fa>=-1e-10)poly.push(a);
     if(fa*fb< -1e-18){const t=fa/(fa-fb);poly.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
    }
    for(let k=1;k<poly.length-1;k++){
     const [a,b,c]=[poly[0],poly[k],poly[k+1]];
     const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
     if(Math.abs(area)<1e-11)continue;
     for(const side of [1,-1]){push(a,side);push(b,side);push(c,side);}
    }
   }
  }
  ribbons.push({color,positions,uv,triangles:positions.length/9,kind});
 }
 // 4–6 cm reinforced binding, two narrow sewn panel joints. The exposed
 // lower edge has an original folded valance, not just a painted strip.
 band(true,0,.024,s.hem,"hem");band(true,.977,1,s.hem,"hem");
 band(false,0,.014,s.hem,"hem");band(false,.986,1,s.hem,"hem");
 band(false,.327,.333,s.stitch,"seam");band(false,.660,.666,s.stitch,"seam");
 const positions:number[]=[],uv:number[]=[];
 const push=(u:number,drop:number)=>{
  const p=sailSurface(s,u,0);positions.push(p[0],p[1]-drop,p[2]-.007);uv.push(p[0]*2,(p[1]-drop)*2);
 };
 for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;push(a,.008);push(b,.008);push(b,.085);push(a,.008);push(b,.085);push(a,.085)}
 ribbons.push({color:s.hem,positions,uv,triangles:positions.length/9,kind:"fold"});
 return ribbons;
}
