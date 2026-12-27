import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import type {CityLightMode} from "@/lib/cityLighting";

type Span={minZ:number;maxZ:number};
type Ground={canals:readonly {z:number;width:number}[];heightAt:(x:number,z:number)=>number};
export const streetPoolLevel:Record<CityLightMode,number>={morning:0,sunset:.06,night:.28};
export function streetLampPools(positions:readonly {x:number;z:number}[],ground:Ground){
 const w=3.40,d=4.8;
 return positions.flatMap(p=>{const x=Math.sign(p.x)*4.05,z=p.z;if(ground.canals.some(c=>Math.abs(z-c.z)<c.width/2+d/2+.85))return [];if(![-1,0,1].every(i=>[-1,0,1].every(j=>Math.abs(ground.heightAt(x+i*w/2,z+j*d/2))<.01)))return [];return [{x,z,w,d}]});
}
export function streetLampPositions(bounds:Span){
 const rows:{x:number;z:number}[]=[];
 for(let z=bounds.minZ+7;z<bounds.maxZ-7;z+=14)for(const x of [-6,6])rows.push({x,z});
 return rows;
}
export const streetLampIntensity:Record<CityLightMode,number>={morning:0,sunset:.38,night:1.60};

/** Original post-top luminaires, one body and one lens geometry reused for
 * the existing 60 fixtures. No new ground obstacles, bulbs/point lights,
 * asset downloads or real point lights. Soft local projected light is
 * a stylized surface overlay confined to checked flat roadway sections. */
export function addCityStreetLamps(parent:T.Object3D,bounds:Span,ground:Ground){
 const positions=streetLampPositions(bounds),group=new T.Group();group.name="AMK / primary avenue luminaires";parent.add(group);
 const bodies:T.BufferGeometry[]=[],lenses:T.BufferGeometry[]=[];
 function piece(list:T.BufferGeometry[],top:number,bottom:number,y:number,w:number,h:number,d:number,segments:number,color:string){
  const raw=new T.CylinderGeometry(top,bottom,1,segments,1,false);const g=raw.toNonIndexed();raw.dispose();g.rotateY(Math.PI/segments);g.scale(w,h,d);g.translate(0,y,0);
  const c=new T.Color(color),col=new Float32Array(g.getAttribute("position").count*3);
  for(let i=0;i<col.length;i+=3){col[i]=c.r;col[i+1]=c.g;col[i+2]=c.b}
  g.setAttribute("color",new T.BufferAttribute(col,3));list.push(g);
 }
 // A broad beveled foot, two subtle join bands and tapering painted steel.
 piece(bodies,.82,1,.155,.16,.11,.16,8,"#626b62");
 piece(bodies,.73,1,.275,.113,.14,.113,8,"#758074");
 piece(bodies,.61,1,1.70,.087,2.87,.087,8,"#65746b");
 piece(bodies,1,1,.385,.101,.075,.101,6,"#535f57");
 piece(bodies,1,1,2.81,.070,.075,.070,6,"#56645a");
 // Low octagonal, elliptical housing and thin visible diffuser. The top
 // remains within the original camera-only pole envelope, including signs.
 piece(bodies,1,.70,3.04,.119,.12,.119,8,"#566059");
 piece(bodies,.88,1,3.173,.302,.164,.145,8,"#515e57");
 piece(bodies,.80,.96,3.266,.284,.068,.134,8,"#87907d");
 piece(bodies,1,.86,3.096,.254,.045,.122,8,"#849284");
 piece(lenses,1,.79,3.045,.284,.115,.137,8,"#eee4cd");
 const bodyGeometry=mergeGeometries(bodies,false)!,lensGeometry=mergeGeometries(lenses,false)!;bodies.forEach(g=>g.dispose());lenses.forEach(g=>g.dispose());
 const bodyMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.14});
 const lensMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:0,emissive:"#ffd68f",emissiveIntensity:0});
 const body=new T.InstancedMesh(bodyGeometry,bodyMaterial,positions.length),lens=new T.InstancedMesh(lensGeometry,lensMaterial,positions.length);body.name="street luminaires / body";lens.name="street luminaires / diffuser";body.castShadow=true;body.receiveShadow=true;lens.receiveShadow=true;
 const matrix=new T.Matrix4();positions.forEach((p,i)=>{matrix.makeTranslation(p.x,0,p.z);body.setMatrixAt(i,matrix);lens.setMatrixAt(i,matrix)});body.instanceMatrix.needsUpdate=true;lens.instanceMatrix.needsUpdate=true;body.computeBoundingSphere();lens.computeBoundingSphere();group.add(body,lens);
 // The street is not lit with dozens of shadow-casting lights. A small,
 // deterministic radial texture is only drawn at checked flat road sites.
 const pools=streetLampPools(positions,ground),size=32,bytes=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const r=Math.hypot((x+.5-size/2)/(size/2),(y+.5-size/2)/(size/2)),a=Math.max(0,1-r*r);const i=(y*size+x)*4;bytes.set([255,255,255,Math.round(255*a*a*a*.84)],i)}
 const map=new T.DataTexture(bytes,size,size,T.RGBAFormat);map.needsUpdate=true;map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;
 const poolMaterial=new T.MeshBasicMaterial({map,color:"#ffd799",transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const poolGeometry=new T.PlaneGeometry(1,1),pool=new T.InstancedMesh(poolGeometry,poolMaterial,pools.length);pool.name="street luminaires / soft road glow";pool.renderOrder=1;pool.visible=false;
 const dummy=new T.Object3D();pools.forEach((p,i)=>{dummy.position.set(p.x,.178,p.z);dummy.rotation.x=-Math.PI/2;dummy.scale.set(p.w,p.d,1);dummy.updateMatrix();pool.setMatrixAt(i,dummy.matrix)});pool.instanceMatrix.needsUpdate=true;pool.computeBoundingSphere();group.add(pool);
 const triangles=(bodyGeometry.getAttribute("position").count+lensGeometry.getAttribute("position").count)*positions.length/3+pools.length*2;
 return {group,positions,pools,triangles,batches:3 as const,lensMaterial,poolMaterial,textures:[map],setLightMode(mode:CityLightMode){lensMaterial.emissiveIntensity=streetLampIntensity[mode];poolMaterial.opacity=streetPoolLevel[mode];pool.visible=poolMaterial.opacity>0;return lensMaterial.emissiveIntensity}};
}
