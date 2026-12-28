import * as T from "three";
import {CANAL_REFLECTION_LIMIT,CANAL_REFLECTION_RANGE,type CanalReflectionBox} from "../lib/cityCanalReflection";

export type CityWaterOptions = {
  quality?: boolean;
  /** The shoreline lies to the east of the sea, parallel to world Z. */
  shoreX?: number;
  /** Optional river/canal parallel to world X. */
  channel?: { z: number; width: number };
  foam?: boolean;
  deepColor?: T.ColorRepresentation;
  shallowColor?: T.ColorRepresentation;
};

export type CityWater = {
  material: T.ShaderMaterial;
  update: (seconds: number) => void;
  setQuality: (high: boolean) => void;
  setNight: (night: boolean) => void;
  setRain: (rain: boolean) => void;
  setSky: (sky: T.Texture | null) => void;
  setSunDirection: (dir: T.Vector3) => void;
  setReflectors: (boxes:readonly CanalReflectionBox[])=>void;
  setAtmosphere: (sky:T.ColorRepresentation,sun:T.ColorRepresentation) => void;
  dispose: () => void;
};

/**
 * Lightweight water for a horizontal plane. Its lighting is analytic, not a
 * costly mirror camera, screen-space postprocess or downloaded texture.
 * The animated normal/foam are world-space so different canal sections align.
 */
export function createCityWater(options: CityWaterOptions = {}): CityWater {
  const channel = options.channel;
  const uniforms = T.UniformsUtils.merge([
    T.UniformsLib.fog,
    {
      uTime: { value: 0 },
      uQuality: { value: options.quality ? 1 : 0 },
      uNight: { value: 0 },
      uRain: { value: 0 },
      uFoam: { value: options.foam === false ? 0 : 1 },
      uSeaShore: { value: options.shoreX === undefined ? 0 : 1 },
      uShoreX: { value: options.shoreX ?? 0 },
      uCanal: { value: channel ? 1 : 0 },
      uChannelZ: { value: channel?.z ?? 0 },
      uChannelHalf: { value: Math.max(0.1, (channel?.width ?? 1) * 0.5) },
      uDeep: { value: new T.Color(options.deepColor ?? "#18576e") },
      uShallow: { value: new T.Color(options.shallowColor ?? "#50afa7") },
      uSky: { value: new T.Color("#a8c6d0") },
      uSkyMap: { value: null },
      uUseSkyMap: { value: 0 },
      uReflectCount:{value:0},
      uReflectMin:{value:Array.from({length:CANAL_REFLECTION_LIMIT},()=>new T.Vector3())},
      uReflectMax:{value:Array.from({length:CANAL_REFLECTION_LIMIT},()=>new T.Vector3())},
      uReflectTint:{value:Array.from({length:CANAL_REFLECTION_LIMIT},()=>new T.Color())},
      uSun: { value: new T.Color("#ffe9c0") },
      uSunDir: {value: new T.Vector3(.792,.198,.577).normalize()},
      uFoamColor: { value: new T.Color("#e4f3df") },
    },
  ]);

  const material = new T.ShaderMaterial({
    name: channel ? "AMK flowing canal" : "AMK coastal water",
    uniforms,
    fog: true,
    depthWrite: true,
    transparent: false,
    side: T.FrontSide,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      #include <fog_pars_vertex>
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      uniform float uTime, uQuality, uNight, uFoam, uRain;
      uniform float uSeaShore, uShoreX, uCanal, uChannelZ, uChannelHalf;
      uniform vec3 uDeep, uShallow, uSky, uSun, uFoamColor, uSunDir;
      uniform sampler2D uSkyMap;
      uniform float uUseSkyMap;
      uniform int uReflectCount;
      uniform vec3 uReflectMin[${CANAL_REFLECTION_LIMIT}],uReflectMax[${CANAL_REFLECTION_LIMIT}],uReflectTint[${CANAL_REFLECTION_LIMIT}];
      #include <fog_pars_fragment>
      // One bounded reflected ray against coarse scene-derived box silhouettes.
      // No second camera, shadow rays, screen-space pass or reflected characters.
      float reflectedBoxDistance(vec3 o,vec3 dir,vec3 low,vec3 high){
        vec3 signD=mix(vec3(-1.),vec3(1.),step(vec3(0.),dir));
        vec3 inv=1.0/(signD*max(abs(dir),vec3(.00001)));
        vec3 a=(low-o)*inv,b=(high-o)*inv;
        vec3 nearHit=min(a,b),farHit=max(a,b);
        float t0=max(.04,max(nearHit.x,max(nearHit.y,nearHit.z)));
        float t1=min(${CANAL_REFLECTION_RANGE.toFixed(1)},min(farHit.x,min(farHit.y,farHit.z)));
        return t0<=t1?t0:${(CANAL_REFLECTION_RANGE+1).toFixed(1)};
      }
      // Fade unresolved wave frequencies by their actual fragment footprint.
      // This preserves near-water detail without distant horizon moire.
      float waveAA(float phase){return 1.0-smoothstep(0.64,3.14159,fwidth(phase));}
      // One staggered, finite rain-ring per world-space cell. The center
      // and maximum radius stay within each cell; no seams, noise texture
      // or extra water geometry. Derivative fade avoids distant shimmer.
      float rainHash(vec2 cell) {
        return fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
      }
      vec2 rainRing(vec2 p,float t,float distanceToCamera) {
        vec2 uv=p*1.05,cell=floor(uv);
        vec2 center=.30+.40*vec2(rainHash(cell+vec2(8.3,1.7)),rainHash(cell+vec2(4.1,9.6)));
        float age=fract(t*.95+rainHash(cell));
        float radius=.018+.17*age;
        float d=length(fract(uv)-center),footprint=fwidth(d);
        float a=max(.004,footprint);
        float fade=smoothstep(.02,.15,age)*(1.0-smoothstep(.55,1.0,age))
          *(1.0-smoothstep(.012,.065,footprint))*(1.0-smoothstep(8.0,26.0,distanceToCamera))
          *smoothstep(.12,.38,rainHash(cell+vec2(11.6,3.8)));
        float crest=(1.0-smoothstep(.004+a,.010+a,abs(d-radius)))*fade;
        float trough=(1.0-smoothstep(.006+a,.014+a,abs(d-max(0.0,radius-.022))))*fade;
        return vec2(crest,trough);
      }
      void main() {
        vec2 p = vWorld.xz;
        vec3 V = normalize(cameraPosition - vWorld);
        float horizontalDistance = length(cameraPosition.xz - p);
        // Separate wide swells and shorter capillary ripples. Analytic
        // derivatives make the normals smooth and stable at any plane size.
        vec2 d1 = vec2(0.72, 0.69);
        vec2 d2 = vec2(-0.91, 0.41);
        vec2 d3 = vec2(0.23, -0.97);
        float t = uTime;
        vec2 warp=vec2(sin(p.y*.088+t*.12)+sin(p.x*.13-p.y*.17)*.4,sin(p.x*.072-t*.09)+sin(p.y*.18+p.x*.09)*.35)*2.1;
        vec2 waveP=p+warp;
        float a = dot(waveP,d1)*0.69 - t*1.25;
        float b = dot(waveP,d2)*1.37 - t*1.91 + 1.2;
        float c = dot(waveP,d3)*2.71 - t*2.52;
        float farFade = 1.0 - smoothstep(28.0,125.0,horizontalDistance);
        float aWeight=waveAA(a), bWeight=waveAA(b), cWeight=waveAA(c);
        float swell = sin(a)*0.55*aWeight + sin(b)*0.29*bWeight + sin(c)*0.16*cWeight;
        vec2 slope = cos(a)*d1*0.074*aWeight + cos(b)*d2*0.050*bWeight;
        slope += cos(c)*d3*0.034*farFade*cWeight;
        if (uQuality > 0.5) {
          vec2 d4 = vec2(-0.87,-0.49);
          vec2 d5 = vec2(0.21,0.98);
          float q4=dot(p,d4)*5.8+t*3.1,q5=dot(p,d5)*8.1-t*3.7;
          slope += (cos(q4)*d4*0.027*waveAA(q4)
                 + cos(q5)*d5*0.017*waveAA(q5)) * farFade;
        }

        // A sheltered canal has a current along X, not the same open-sea
        // cross-swell. Longitudinal ripples travel downstream and break up
        // the broad sky sheen; derivative attenuation keeps them stable.
        float canalCurrent = 0.0;
        if (uCanal > 0.5) {
          float driftX = p.x - t*.42;
          float q = p.y*8.4 + 2.15*sin(driftX*.73+p.y*.55) + 1.35*sin(driftX*1.31-p.y*1.9);
          float r = p.y*14.7 + driftX*.45 - 1.65*sin(driftX*1.02+p.y*.66);
          float broken = .28+.72*smoothstep(-.55,.86,sin(driftX*1.1+p.y*1.35)+.5*sin(driftX*2.4));
          float qWeight = waveAA(q)*farFade*broken;
          float rWeight = waveAA(r)*farFade;
          canalCurrent = .7*sin(q)*qWeight + .3*sin(r)*rWeight;
          slope += vec2(.018,.048)*cos(q)*qWeight + vec2(-.009,.021)*cos(r)*rWeight;
        }

        // More local wave detail on canals; the coast has pale shallow
        // water fringes. Distances are in world units, not UV stretches.
        float shoreLine=uShoreX+1.7*sin(p.y*.041)+.65*sin(p.y*.109+1.2);
        float shoreDistance = max(0.0, shoreLine - p.x);
        if (uCanal > 0.5) shoreDistance = max(0.0, uChannelHalf - abs(p.y-uChannelZ));
        float shallowness = uCanal > 0.5
          ? 1.0 - smoothstep(0.12,max(0.75,uChannelHalf),shoreDistance)
          : uSeaShore*(1.0-smoothstep(0.10,18.0,shoreDistance));

        // A grazing view sees the averaged surface, so do not turn every
        // microscopic slope into a high-contrast stripe across the horizon.
        float grazing= .18+.82*smoothstep(.025,.22,V.y);
        vec3 N = normalize(vec3(-slope.x*grazing,1.0,-slope.y*grazing));
        float rim = pow(1.0-max(0.0,dot(N,V)),3.15);
        float broadPhase = p.x*.14+p.y*.11+t*.21;
        float patchA=p.x*.075+sin(p.y*.17+t*.11)*1.35;
        float patchB=p.y*.093+sin(p.x*.13-t*.08)*1.14;
        float patches=sin(patchA)*sin(patchB)*waveAA(patchA)*waveAA(patchB);
        float diffuse = .96 + .035*swell*grazing + .018*sin(broadPhase)*waveAA(broadPhase)+.062*patches;
        vec3 water = mix(uDeep,uShallow,shallowness*0.84+0.08) * diffuse;
        // Fresnel sky reflection increases naturally near the horizon.
        // In a narrow built canal the banks obstruct much of the sky.
        // This is an analytic enclosure approximation, not a mirror pass.
        float reflection = uCanal > .5 ? .09 + rim*.37 : .10 + rim*.60;
        vec3 sky = mix(uSky, vec3(0.022,0.047,0.095),uNight);
        if(uUseSkyMap>.5&&uNight<.5&&uQuality>.5){
          vec3 R=normalize(reflect(-V,N));
          vec2 skyUv=vec2(atan(R.z,R.x)*0.15915494+.5,asin(clamp(R.y,-1.0,1.0))*.31830989+.5);
          vec3 reflected=texture2D(uSkyMap,skyUv).rgb;
          // Clouds/sky from the real HDR environment, compressed in luminance
          // to keep the near-shore palette legible.
          reflected=reflected/(vec3(1.0)+reflected);
          sky=mix(sky,reflected,.83);
        }
        if(uQuality>.5&&uCanal>.5&&uReflectCount>0&&horizontalDistance<38.){
          vec3 R=normalize(reflect(-V,N));
          float nearest=${CANAL_REFLECTION_RANGE.toFixed(1)};vec3 tint=sky;
          vec3 o=vWorld+vec3(0.,.035,0.);
          for(int i=0;i<${CANAL_REFLECTION_LIMIT};i++){
            if(i>=uReflectCount)break;
            float hit=reflectedBoxDistance(o,R,uReflectMin[i],uReflectMax[i]);
            if(hit<nearest){nearest=hit;tint=uReflectTint[i];}
          }
          // Broad reflected silhouettes soften with distance and wave slope.
          // Near the horizon low contrast keeps the original water palette.
          float mask=(1.0-smoothstep(22.,${CANAL_REFLECTION_RANGE.toFixed(1)},nearest))*(1.0-smoothstep(24.,38.,horizontalDistance));
          vec3 facade=tint*mix(.65,.14,uNight)+sky*.18;
          sky=mix(sky,facade,.76*mask);
        }
        water *= mix(1.0,0.33,uNight);
        water = mix(water,sky,reflection);
        vec3 L = normalize(mix(uSunDir,vec3(-0.40,0.66,-0.55),uNight));
        vec3 H = normalize(L+V);
        float highlight = max(0.0,dot(N,H));
        float glint = pow(highlight,mix(35.0,65.0,uQuality)) * (.18 + .26*farFade)*(.63+.37*grazing);
        float lobe = pow(highlight,9.0)*0.042;
        water += mix(uSun,vec3(0.26,0.48,0.74),uNight) * (glint+lobe)*mix(1.0,0.44,uNight);

        if (uCanal > .5) {
          // Retaining-wall contact shade, plus the slightly smoother wet
          // strip against the bank. Keep the channel center readable and
          // limit fine contrast with the same distance/derivative fades.
          float bank = 1.0-smoothstep(.10,.94,shoreDistance);
          float wetEdge = 1.0-smoothstep(.04,.24,shoreDistance);
          water *= (1.0-.23*bank-.12*wetEdge) * (1.0+.075*canalCurrent*(1.0-.44*bank));
        }

        // Broken foam arcs move shoreward with the swells. A second narrow
        // shore mask helps thin canal banks without washing out deep water.
        float edgeExtent = uCanal > 0.5 ? 0.65 : 4.7;
        float waveEdge = shoreDistance + sin(p.y*0.41+t*0.66)*0.30;
        float foamBand = 1.0-smoothstep(0.05,edgeExtent,shoreDistance);
        float foamPhase=waveEdge*4.0+sin(p.y*.63)*.78+t*1.28;
        float stripe = sin(foamPhase);
        // Restore irregular broken crests at the actual coast rather than
        // identical unfiltered strips of foam at the distant horizon.
        float breakup=.42+.58*smoothstep(-.55,.72,sin(p.y*.39+t*.22)+.43*sin(p.y*1.29-waveEdge*.41));
        float crests = smoothstep(0.67,0.96,stripe)*foamBand*waveAA(foamPhase)*breakup;
        if (uCanal > 0.5) {
          float canalPhase=p.x*1.1+c+t*.27;
          crests = smoothstep(.41,.94,sin(canalPhase))*foamBand*.57*waveAA(canalPhase);
        }
        float shoreMask = max(uSeaShore,uCanal)*uFoam;
        float foam = crests*shoreMask*(0.46+0.22*farFade);
        if(uSeaShore>.5&&uCanal<.5){
          // The exposed Mediterranean shore has thin, irregular breakers.
          // A spatially varying lapping line and genuinely open gaps replace
          // the previous broad, nearly continuous parallel white bands.
          // Only the sea uses these terms: preserve canal/basin output.
          float lap=shoreDistance+.24*sin(p.y*.25+t*.35)+.11*sin(p.y*.82-t*.19);
          float seaPhase=lap*4.4+.68*sin(p.y*.54+t*.17)+t*1.35;
          float patch1=p.y*.57+t*.24,patch2=p.y*1.37-lap*.55;
          float broken=.90*sin(patch1)*waveAA(patch1)+.44*sin(patch2)*waveAA(patch2);
          float gaps=smoothstep(-.16,.53,broken);
          float crest=smoothstep(.86,.995,sin(seaPhase));
          float nearBank=1.0-smoothstep(.05,4.3,shoreDistance);
          foam=crest*nearBank*waveAA(seaPhase)*gaps*uFoam*(.36+.16*farFade);
          // A faint interrupted swash right where the water meets the wet sand.
          // Reuse the resolved breakup instead of another texture or wave.
          float swash=(1.0-smoothstep(.02,.39,shoreDistance))*smoothstep(.22,.78,broken);
          foam=max(foam,swash*uFoam*(.13+.10*farFade));
        }
        water = mix(water,uFoamColor*mix(1.0,0.22,uNight),foam);
        if(uRain>.5){
          vec2 ripple=rainRing(p,t,horizontalDistance);
          // Gentle contrast from changing micro-surface reflections. Use the
          // same water clock as waves, so pause/photo/reduced motion hold it.
          water *= 1.0-.075*ripple.y;
          water += mix(uSky,vec3(.08,.12,.20),uNight)*(.085*ripple.x);
        }
        gl_FragColor = vec4(water,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });

  return {
    material,
    update(seconds) {
      // Keep timers finite, monotonic and precise for extended sessions.
      if (Number.isFinite(seconds)) uniforms.uTime.value = seconds % 3600;
    },
    setQuality(high) {
      uniforms.uQuality.value = high ? 1 : 0;
    },
    setNight(night) {
      uniforms.uNight.value = night ? 1 : 0;
    },
    setRain(rain) { uniforms.uRain.value=rain?1:0; },
    setSky(sky) { uniforms.uSkyMap.value=sky;uniforms.uUseSkyMap.value=sky?1:0; },
    setSunDirection(dir) { uniforms.uSunDir.value.copy(dir).normalize(); },
    setReflectors(boxes){const n=channel?Math.min(boxes.length,CANAL_REFLECTION_LIMIT):0;uniforms.uReflectCount.value=n;for(let i=0;i<n;i++){uniforms.uReflectMin.value[i].fromArray(boxes[i].min);uniforms.uReflectMax.value[i].fromArray(boxes[i].max);uniforms.uReflectTint.value[i].set(boxes[i].color);}},
    setAtmosphere(sky,sun){uniforms.uSky.value.set(sky);uniforms.uSun.value.set(sun)},
    dispose() {
      material.dispose();
    },
  };
}
