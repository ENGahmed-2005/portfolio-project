import * as T from "three";
import type {HarborBoat} from "@/lib/cityHarborBoatsData";

/** Original analytic hull contact and soft ripples for the fictional anchored
 * fishing boats. One instanced surface batch (two triangles per boat), stays
 * on the water plane rather than rocking with the hull. No new texture. */
export function createHarborContact(scene:T.Object3D,boats:readonly HarborBoat[]){
 const geometry=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 geometry.setAttribute("boatPhase",new T.InstancedBufferAttribute(new Float32Array(boats.map(b=>b.id*1.71)),1));
 const uniforms=T.UniformsUtils.merge([T.UniformsLib.fog,{uPhase:{value:0},uNight:{value:0}}]);
 const material=new T.ShaderMaterial({name:"Original harbour hull contact",uniforms,fog:true,transparent:true,depthWrite:false,side:T.FrontSide,
  vertexShader:`
   varying vec2 vUv; varying float vPhase; varying vec3 vWorld;
   attribute float boatPhase;
   #include <fog_pars_vertex>
   void main(){
    vUv=uv;vPhase=boatPhase;
    vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
    vWorld=world.xyz;vec4 mvPosition=viewMatrix*world;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   varying vec2 vUv;varying float vPhase;varying vec3 vWorld;
   uniform float uPhase,uNight;
   #include <fog_pars_fragment>
   void main(){
    vec2 q=vUv*2.-1.;
    // Bow tapers more than the transom. The footprint follows a rounded
    // hull rather than a perfect circle or a moving V-shaped wake.
    float taper=1.-.55*smoothstep(.10,.94,-q.y)-.20*smoothstep(.45,.93,q.y);
    float r=length(vec2(q.x/max(.3,.69*taper),q.y/.83));
    float aa=max(.012,fwidth(r));
    float shadow=(1.-smoothstep(.48,1.03+aa,r))*.22;
    float radial=.97+.024*sin(q.y*12.+vPhase+uPhase*1.1);
    float wave=(1.-smoothstep(.018+aa,.075+aa,abs(r-radial)))*.08;
    float outer=(1.-smoothstep(.025+aa,.11+aa,abs(r-1.15-.028*sin(uPhase*.95+vPhase))))*.024;
    float edges=1.-smoothstep(.82,1.,max(abs(q.x),abs(q.y)));
    float farFade=1.-smoothstep(32.,84.,length(cameraPosition.xz-vWorld.xz));
    float glint=(wave+outer)*(1.-.70*uNight);
    float a=(shadow+glint)*edges*farFade;
    vec3 dark=mix(vec3(.09,.19,.21),vec3(.01,.035,.055),uNight);
    vec3 bright=vec3(.58,.76,.75);
    vec3 c=mix(dark,bright,glint/max(.001,shadow+glint));
    gl_FragColor=vec4(c,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`});
 const mesh=new T.InstancedMesh(geometry,material,boats.length);mesh.name="Harbour hull water contact";mesh.visible=false;
 const matrix=new T.Matrix4(),q=new T.Quaternion(),axis=new T.Vector3(0,1,0);
 for(const [i,b] of boats.entries()){
  matrix.compose(new T.Vector3(b.x,-.104,b.z),q.setFromAxisAngle(axis,b.yaw),new T.Vector3(b.beam*1.58,1,b.length*1.28));
  mesh.setMatrixAt(i,matrix);
 }
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);
 return {triangles:boats.length*2,mesh,update(phase:number,visible:boolean,night:boolean){mesh.visible=visible;uniforms.uPhase.value=phase%3600;uniforms.uNight.value=night?1:0;return {visible,count:visible?boats.length:0,phase:uniforms.uPhase.value}}};
}
