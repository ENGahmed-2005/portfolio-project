import * as T from "three";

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
  setSky: (sky: T.Texture | null) => void;
  setSunDirection: (dir: T.Vector3) => void;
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
      uniform float uTime, uQuality, uNight, uFoam;
      uniform float uSeaShore, uShoreX, uCanal, uChannelZ, uChannelHalf;
      uniform vec3 uDeep, uShallow, uSky, uSun, uFoamColor, uSunDir;
      uniform sampler2D uSkyMap;
      uniform float uUseSkyMap;
      #include <fog_pars_fragment>
      void main() {
        vec2 p = vWorld.xz;
        vec3 V = normalize(cameraPosition - vWorld);
        float horizontalDistance = length(cameraPosition.xz - p);
        // Separate wide swells and shorter capillary ripples. Analytic
        // derivatives make the normals smooth and stable at any plane size.
        vec2 d1 = vec2(0.96, 0.28);
        vec2 d2 = vec2(-0.42, 0.91);
        vec2 d3 = vec2(0.62, -0.78);
        float t = uTime;
        vec2 warp=vec2(sin(p.y*.088+t*.12)+sin(p.x*.13-p.y*.17)*.4,sin(p.x*.072-t*.09)+sin(p.y*.18+p.x*.09)*.35)*1.1;
        vec2 waveP=p+warp;
        float a = dot(waveP,d1)*0.69 - t*1.25;
        float b = dot(waveP,d2)*1.37 - t*1.91 + 1.2;
        float c = dot(waveP,d3)*2.71 - t*2.52;
        float farFade = 1.0 - smoothstep(28.0,125.0,horizontalDistance);
        float swell = sin(a)*0.55 + sin(b)*0.29 + sin(c)*0.16;
        vec2 slope = cos(a)*d1*0.074 + cos(b)*d2*0.050;
        slope += cos(c)*d3*0.034*farFade;
        if (uQuality > 0.5) {
          vec2 d4 = vec2(-0.87,-0.49);
          vec2 d5 = vec2(0.21,0.98);
          slope += (cos(dot(p,d4)*5.8+t*3.1)*d4*0.027
                 + cos(dot(p,d5)*8.1-t*3.7)*d5*0.017) * farFade;
        }

        // More local wave detail on canals; the coast has pale shallow
        // water fringes. Distances are in world units, not UV stretches.
        float shoreLine=uShoreX+1.7*sin(p.y*.041)+.65*sin(p.y*.109+1.2);
        float shoreDistance = max(0.0, shoreLine - p.x);
        if (uCanal > 0.5) shoreDistance = max(0.0, uChannelHalf - abs(p.y-uChannelZ));
        float shallowness = uCanal > 0.5
          ? 1.0 - smoothstep(0.12,max(0.75,uChannelHalf),shoreDistance)
          : uSeaShore*(1.0-smoothstep(0.10,18.0,shoreDistance));

        vec3 N = normalize(vec3(-slope.x,1.0,-slope.y));
        float rim = pow(1.0-max(0.0,dot(N,V)),3.15);
        float diffuse = 0.94 + 0.07*swell + .035*sin(p.x*.14+p.y*.11+t*.21);
        vec3 water = mix(uDeep,uShallow,shallowness*0.84+0.08) * diffuse;
        // Fresnel sky reflection increases naturally near the horizon.
        float reflection = 0.12 + rim*0.64;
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
        water *= mix(1.0,0.33,uNight);
        water = mix(water,sky,reflection);
        vec3 L = normalize(mix(uSunDir,vec3(-0.40,0.66,-0.55),uNight));
        vec3 H = normalize(L+V);
        float highlight = max(0.0,dot(N,H));
        float glint = pow(highlight,mix(35.0,65.0,uQuality)) * (0.32 + 0.24*farFade);
        float lobe = pow(highlight,9.0)*0.042;
        water += mix(uSun,vec3(0.26,0.48,0.74),uNight) * (glint+lobe)*mix(1.0,0.44,uNight);

        // Broken foam arcs move shoreward with the swells. A second narrow
        // shore mask helps thin canal banks without washing out deep water.
        float edgeExtent = uCanal > 0.5 ? 0.65 : 4.7;
        float waveEdge = shoreDistance + sin(p.y*0.41+t*0.66)*0.30;
        float foamBand = 1.0-smoothstep(0.05,edgeExtent,shoreDistance);
        float stripe = sin(waveEdge*4.0 + sin(p.y*0.63)*0.78 + t*1.28);
        float crests = smoothstep(0.67,0.96,stripe)*foamBand;
        if (uCanal > 0.5) {
          crests = smoothstep(0.41,0.94,sin(p.x*1.1 + c + t*0.27))*foamBand*0.57;
        }
        float shoreMask = max(uSeaShore,uCanal)*uFoam;
        float foam = crests*shoreMask*(0.46+0.22*farFade);
        water = mix(water,uFoamColor*mix(1.0,0.22,uNight),foam);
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
    setSky(sky) { uniforms.uSkyMap.value=sky;uniforms.uUseSkyMap.value=sky?1:0; },
    setSunDirection(dir) { uniforms.uSunDir.value.copy(dir).normalize(); },
    setAtmosphere(sky,sun){uniforms.uSky.value.set(sky);uniforms.uSun.value.set(sun)},
    dispose() {
      material.dispose();
    },
  };
}
