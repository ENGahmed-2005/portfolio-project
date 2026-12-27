import * as T from "three";

/** Original low-data date-palm meshes. Separate foliage for the existing wind shader,
 * but only one continuous bark mesh rather than a stem plus eight tiny ring meshes. */
export function createDatePalm(x:number,z:number,s:number,trunkMaterial:T.MeshStandardMaterial,frondMaterial:T.MeshStandardMaterial){
 const seed=Math.abs(Math.floor(z*17))%37;
 const barkPos:number[]=[],barkColors:number[]=[],barkIndices:number[]=[];
 const radial=10,rows=24,height=4.3;
 const barkDark=new T.Color("#796348"),barkLight=new T.Color("#bc9f79"),scar=new T.Color("#71604a");
 for(let j=0;j<=rows;j++){
  const t=j/rows;
  for(let k=0;k<radial;k++){
   const a=k*2*Math.PI/radial+(j%2)*Math.PI/radial;
   const radius=(.115+.112*(1-t)+.026*Math.exp(-t*14))*(j%2?.94:1.06)*(1+.04*Math.sin(k*3.1+j*2.4+seed));
   const bend=Math.sin(t*Math.PI)*.075;
   const y=height*t+(j===0||j===rows?0:.045*Math.sin(k*2.3+seed+j*.9));
   barkPos.push(x+(bend+radius*Math.cos(a))*s,y*s,z+radius*Math.sin(a)*s);
   const c=barkDark.clone().lerp(barkLight,.42+.22*Math.sin(k*2.1+j*.47+seed));
   if(j%2)c.lerp(scar,.42);
   barkColors.push(c.r,c.g,c.b);
   if(j<rows){const a=j*radial+k,b=j*radial+(k+1)%radial,c=a+radial,d=b+radial;barkIndices.push(a,c,b,b,c,d)}
  }
 }
 const cap=(j:number,y:number,top:boolean)=>{
  const n=barkPos.length/3;barkPos.push(x,y*s,z);barkColors.push(scar.r,scar.g,scar.b);
  for(let k=0;k<radial;k++){const a=j*radial+k,b=j*radial+(k+1)%radial;barkIndices.push(n,top?b:a,top?a:b)}
 };
 cap(0,0,false);cap(rows,height,true);
 const barkGeo=new T.BufferGeometry();barkGeo.setAttribute("position",new T.Float32BufferAttribute(barkPos,3));barkGeo.setAttribute("color",new T.Float32BufferAttribute(barkColors,3));barkGeo.setIndex(barkIndices);barkGeo.computeVertexNormals();
 const trunk=new T.Mesh(barkGeo,trunkMaterial);trunk.castShadow=true;trunk.receiveShadow=true;
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[],windWeights:number[]=[];
 const deep=new T.Color("#3e5c32"),green=new T.Color("#728d46"),stem=new T.Color("#9d9760");
 function vertex(v:T.Vector3,c:T.Color){vertices.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);windWeights.push(Math.min(1,Math.hypot(v.x-x,v.z-z)/(1.5*s)));return vertices.length/3-1}
 for(let k=0;k<12;k++){
  const a=k*Math.PI*2/12+(seed%9)*.045+.08*Math.sin(k*3+seed),dir=new T.Vector3(Math.cos(a),0,Math.sin(a)),side=new T.Vector3(-Math.sin(a),0,Math.cos(a));
  const upper=k%3===0,length=((upper?1.56:2.12)+.24*Math.sin(k*4.1+seed))*s,drop=(upper?.10:.63)+.18*Math.sin(k+seed),lift=(upper?1.08:.69)+.23*Math.cos(k*2+seed);
  const point=(t:number)=>new T.Vector3(x+dir.x*length*t,(4.14+lift*Math.sin(t*Math.PI)-drop*t)*s,z+dir.z*length*t);
  for(let j=0;j<8;j++){
   const t=j/8,q=(j+1)/8,p0=point(t),p1=point(q),w0=.028*s*(1-t),w1=.028*s*(1-q);
   const i=vertex(p0.clone().addScaledVector(side,-w0),stem);vertex(p0.clone().addScaledVector(side,w0),stem);vertex(p1.clone().addScaledVector(side,-w1),stem);vertex(p1.clone().addScaledVector(side,w1),stem);indices.push(i,i+1,i+2,i+1,i+3,i+2);
  }
  for(let j=1;j<=11;j++)for(const flip of [-1,1]){
   const t=(j+.15*(flip+1))/13,root=point(t),len=(.68*Math.sin(Math.PI*t)+.10)*s*(.94+.11*Math.sin(seed+k*1.6+j*2.3+flip)),span=(.064*Math.sin(Math.PI*t)+.018)*s;
   const mid=root.clone().addScaledVector(side,flip*len*.48).addScaledVector(dir,.18*s);mid.y+=.03*s;
   const tip=root.clone().addScaledVector(side,flip*len).addScaledVector(dir,.32*s);tip.y-=.27*s*(.63+t);
   const c=deep.clone().lerp(green,.28+.48*Math.sin((k+j+seed)*1.46)**2);
   const edge=c.clone().multiplyScalar(.82),rib=c.clone().lerp(stem,.17);
   const i=vertex(root,c);vertex(mid.clone().addScaledVector(dir,-span),edge);const ridge=mid.clone();ridge.y+=.048*s;vertex(ridge,rib);vertex(mid.clone().addScaledVector(dir,span),c);vertex(tip,c.clone().multiplyScalar(.89));
   indices.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+4,i+3);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setAttribute("amkWindWeight",new T.Float32BufferAttribute(windWeights,1));geo.setIndex(indices);geo.computeVertexNormals();
 geo.computeBoundingSphere();if(geo.boundingSphere)geo.boundingSphere.radius+=.2;
 const leaf=new T.Mesh(geo,frondMaterial);leaf.castShadow=true;leaf.receiveShadow=true;
 return {trunk,leaf,frondTriangles:indices.length/3,barkTriangles:barkIndices.length/3};
}
