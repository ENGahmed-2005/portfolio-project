import * as T from "three";
import type {BoatPose} from "@/lib/cityBoating";
/** Original decorative water disturbance, not a swimming/physical model. */
export function addSwimWake(scene:T.Scene){
 const surface=new T.Group();surface.visible=false;scene.add(surface);
 const ripple=new T.Group();surface.add(ripple);
 const arcs=[] as T.Mesh<T.RingGeometry,T.MeshBasicMaterial>[];
 for(let i=0;i<3;i++){
  const m=new T.MeshBasicMaterial({color:"#d6eeee",side:T.DoubleSide,transparent:true,opacity:.3,depthWrite:false});const g=new T.RingGeometry(.48,.53,48,1,(i%2)*Math.PI*.22,Math.PI*1.48);const arc=new T.Mesh(g,m);arc.rotation.x=-Math.PI/2;arc.position.y=.002+i*.001;ripple.add(arc);arcs.push(arc);
 }
 const wake=new T.Group();surface.add(wake);
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute([-.12,0,.18,-.36,0,.18,-.86,0,2.3,-1.08,0,2.3,.12,0,.18,.36,0,.18,.86,0,2.3,1.08,0,2.3],3));g.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,0,1,1,1,0,0,1,0,0,1,1,1],2));g.setIndex([0,1,2,1,3,2,4,6,5,5,6,7]);g.computeVertexNormals();
 const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{strength:{value:0},clock:{value:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`varying vec2 vUv;uniform float strength,clock;void main(){float feather=smoothstep(0.,.30,vUv.x)*(1.-smoothstep(.68,1.,vUv.x));float taper=smoothstep(0.,.15,vUv.y)*(1.-smoothstep(.5,1.,vUv.y));float phase=sin(vUv.y*28.-clock*3.5+vUv.x*5.);float foam=.55+.45*smoothstep(-.25,.8,phase);gl_FragColor=vec4(.80,.94,.94,feather*taper*foam*strength);}`});
 wake.add(new T.Mesh(g,m));
 function update(p:BoatPose|null,seconds:number,reduced:boolean){surface.visible=Boolean(p);if(!p)return 0;surface.position.set(p.x,-.086,p.z);surface.rotation.y=p.yaw+(p.speed<0?Math.PI:0);const strength=Math.min(1,Math.abs(p.speed)/2.15);for(let i=0;i<arcs.length;i++){const arc=arcs[i],phase=reduced?(i+1)/4:((seconds*.68+i/3)%1);const k=.8+phase*.72+strength*.16;arc.scale.set(k,k*(1+.22*strength),1);arc.material.opacity=(1-phase)*(.18+.12*strength);arc.visible=arc.material.opacity>.035}wake.visible=strength>.04;m.uniforms.strength.value=strength*.48;m.uniforms.clock.value=reduced?0:seconds%3600;return strength;}
 return {update};
}
