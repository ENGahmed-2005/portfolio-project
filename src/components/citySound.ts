"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {cityMovementAudio,neutralTrafficAudio,type CityAudioField,type TrafficAudioField,type WaterTravel} from "@/lib/citySpatialAudio";
import {footstepProfile,type CityFootSurface} from "@/lib/cityFootSurface";

export type CitySoundOptions = {
  enabled: boolean;
  field: CityAudioField;
  traffic?:()=>TrafficAudioField;
  speed: number;
  active: boolean;
  walking?: boolean;
  waterTravel?:WaterTravel;
  music?: boolean;
  nature?: boolean;
  effects?: boolean;
  morning?: boolean;
  rain?: boolean;
  indoors?: boolean;
  footSurface?:CityFootSurface;
  airborne?:boolean;
};

export type CityCue = "collect" | "open" | "wrong" | "correct" | "stage" | "burst" | "door-enter" | "door-exit" | "light-switch";

const contextType = () =>
  window.AudioContext ??
  (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

function setup(ctx: AudioContext) {
  // Avoid continually re-scheduling unchanged gains during simulation updates.
  const targets=new WeakMap<AudioParam,number>();
  const blend=(param:AudioParam,value:number,now:number,speed=.075)=>{
    if(targets.get(param)===value)return;
    targets.set(param,value);param.cancelScheduledValues(now);param.setTargetAtTime(value,now,speed);
  };
  const spatial=(dest:AudioNode)=>{
    if(typeof ctx.createStereoPanner==="function"){
      try{const node=ctx.createStereoPanner();node.pan.value=0;node.connect(dest);return {dest:node,pan:node.pan}}catch{/* centered fallback */}
    }
    return {dest,pan:null};
  };
  const makeGain = (dest: AudioNode, volume = 0) => {
    const gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(dest);
    return gain;
  };
  const filter = (type: BiquadFilterType, hz: number, dest: AudioNode, q = 0.707) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz;
    node.Q.value = q;
    node.connect(dest);
    return node;
  };
  const master = makeGain(ctx.destination);
  const music = makeGain(master);
  // Interior acoustics: retain the exterior ambience softly behind the walls.
  const natureLowpass=filter("lowpass",18000,master,.62);
  const nature = makeGain(natureLowpass);
  const keyboardSpace=spatial(master);
  const keyboard = makeGain(keyboardSpace.dest);
  const engine = makeGain(master);
  const cues = makeGain(master,0.5);
  const footsteps = makeGain(master);
  const noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 2), ctx.sampleRate);
  const data = noise.getChannelData(0);
  // Seeded white noise, filtered into three distinct textures below.
  let seed = 7927;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }
  const air = ctx.createBufferSource();
  air.buffer = noise;
  air.loop = true;
  const waterSpace=spatial(nature);
  // A separate normalized distance gain preserves the existing surf LFO
  // without allowing it to leak into silence at distant locations.
  const surfDistance=makeGain(waterSpace.dest);
  const surfLevel = makeGain(surfDistance, 0.28);
  const breezeLevel = makeGain(nature, 0.055);
  air.connect(filter("lowpass", 460, surfLevel));
  air.connect(filter("bandpass", 820, breezeLevel, 0.42));
  air.start();

  function oscillator(type: OscillatorType, pitch: number, destination: AudioNode) {
    const source = ctx.createOscillator();
    source.type = type;
    source.frequency.value = pitch;
    source.connect(destination);
    return source;
  }
  function modulate(pitch: number, depth: number, target: AudioParam) {
    const amount = ctx.createGain();
    amount.gain.value = depth;
    amount.connect(target);
    oscillator("sine", pitch, amount).start();
  }
  modulate(0.145, 0.035, surfLevel.gain);
  modulate(0.237, 0.035, breezeLevel.gain);

  const engineLevel = makeGain(engine);
  const motorLow = oscillator("sine", 49, engineLevel);
  const motorHigh = oscillator("triangle", 98, makeGain(engineLevel, 0.2));
  const motorWhine = oscillator("sine", 224, makeGain(engineLevel, 0.12));
  motorLow.start();
  motorHigh.start();
  motorWhine.start();

  function tone(dest: AudioNode, type: OscillatorType, freq: number, at: number, life: number, level: number, sweep?: number) {
    const env = makeGain(dest, 0);
    const voice = oscillator(type, freq, env);
    if (sweep) voice.frequency.exponentialRampToValueAtTime(sweep, at + life * 0.77);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + life * 0.19);
    env.gain.exponentialRampToValueAtTime(0.0001, at + life * 0.96);
    voice.onended = () => { voice.disconnect(); env.disconnect(); };
    voice.start(at);
    voice.stop(at + life);
  }

  const keyFilter = filter("bandpass", 1900, keyboard, 0.84);
  function key(at: number, variation: number) {
    const strike = ctx.createBufferSource();
    strike.buffer = noise;
    const env = makeGain(keyFilter, 0);
    strike.connect(env);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(0.085, at + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, at + 0.043);
    strike.onended = () => { strike.disconnect(); env.disconnect(); };
    strike.start(at, variation * 1.8, 0.047);
    tone(keyboard, "sine", 273 + variation * 95, at, 0.035, 0.017);
  }

  const footFilter = filter("lowpass", 590, footsteps);
  function foot(at:number,pace:number,surface:CityFootSurface|undefined) {
    const p=footstepProfile(surface),scuff=ctx.createBufferSource();
    scuff.buffer=noise;
    const env=makeGain(footFilter),grain=filter("bandpass",p.grain,env,p.q);
    scuff.connect(grain);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(p.peak*(.88+pace*.24),at+p.attack);
    env.gain.exponentialRampToValueAtTime(.0001,at+p.life);
    scuff.onended=()=>{scuff.disconnect();grain.disconnect();env.disconnect()};
    scuff.start(at,Math.random()*1.70,p.life+.008);
    // A short, nonmelodic impact resonance distinguish wood/tile/road.
    if(p.bodyGain>0)tone(footFilter,"sine",p.body,at+.003,p.life*.70,p.bodyGain*(.8+pace*.35),p.body*.72);
  }

  // Original short latch/switch textures; no downloaded recordings or music.
  const latchFilter=filter("bandpass",1730,cues,.88);
  function latch(at:number,life:number,level:number){
    const src=ctx.createBufferSource();src.buffer=noise;
    const env=makeGain(latchFilter);src.connect(env);
    env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(level,at+.003);
    env.gain.exponentialRampToValueAtTime(.0001,at+life*.94);
    src.onended=()=>{src.disconnect();env.disconnect()};
    src.start(at,.46,life);
  }
  // Rain is original filtered noise, mixed into the existing nature channel.
  const rainLevel=makeGain(nature);
  air.connect(filter("bandpass",3650,rainLevel,.52));
  // Filtered original noise for moving water; no sampled audio or music.
  const waterMotion=makeGain(master);
  const splashFilter=filter("bandpass",1250,waterMotion,.78);
  function splash(at:number,pace:number,kind:WaterTravel){
    const src=ctx.createBufferSource();src.buffer=noise;
    const env=makeGain(splashFilter),duration=kind==="boat"?.29:.21;
    src.connect(env);env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(.10+pace*.07,at+.026);
    env.gain.exponentialRampToValueAtTime(.0001,at+duration);
    src.onended=()=>{src.disconnect();env.disconnect()};
    src.start(at,Math.random()*1.6,duration+.01);
  }


  // Reuse the original noise buffer: one soft directional rolling-road
  // wash and a restrained low motor partial. No files or music samples.
  const trafficSpace=spatial(master),trafficBus=makeGain(trafficSpace.dest);
  const trafficFilter=filter("bandpass",540,trafficBus,.72);
  air.connect(trafficFilter);
  const trafficMotor=oscillator("sine",67,makeGain(trafficBus,.12));
  trafficMotor.start();
  function updateTraffic(o:CitySoundOptions,audible=true){
    const f=audible&&o.effects!==false?(o.traffic?.()??neutralTrafficAudio):neutralTrafficAudio;
    const now=ctx.currentTime;
    blend(trafficBus.gain,f.level*.18,now,.16);
    if(trafficSpace.pan)blend(trafficSpace.pan,f.pan,now,.16);
    blend(trafficFilter.frequency,310+390*f.pace,now,.19);
    blend(trafficMotor.frequency,52+40*f.pace,now,.19);
  }

  // A sparse, non-metric original progression: soft partials rather than a lead or hook.
  const pads = [
    [130.81, 196, 293.66],
    [116.54, 174.61, 261.63],
    [146.83, 220, 311.13],
    [123.47, 185, 277.18],
  ];
  let harmonicStep = 0;
  let nextPad = 0;
  let nextBird = 0;
  let nextKey = 0;
  let nextFoot = 0;
  let nextSplash=0;
  let lastNear: CityAudioField["typingSource"] = null;

  function setLevels(o: CitySoundOptions, audible: boolean) {
    const now = ctx.currentTime;
    updateTraffic(o,audible);
    blend(master.gain, audible ? 0.52 : 0, now);
    blend(music.gain, o.music !== false ? 0.61 : 0, now);
    blend(nature.gain,o.nature!==false?(o.indoors?.14:.51):0,now,.12);
    blend(natureLowpass.frequency,o.indoors?780:18000,now,.18);
    blend(footFilter.frequency,o.indoors?970:590,now,.12);
    blend(surfDistance.gain,o.nature!==false?o.field.waterLevel:0,now,.24);
    if(waterSpace.pan)blend(waterSpace.pan,o.field.waterPan,now,.18);
    if(keyboardSpace.pan)blend(keyboardSpace.pan,o.field.typingPan,now,.15);
    blend(breezeLevel.gain,o.morning===false?0.035:0.065,now,0.22);
    blend(rainLevel.gain,o.rain&&o.nature!==false?.21:0,now,.26);
    blend(keyboard.gain, o.effects !== false ? .66*o.field.typingLevel : 0, now,.15);
    const motion=cityMovementAudio(o.speed,o.walking,o.waterTravel,o.effects);
    blend(engine.gain,motion.carGain,now,.05);
    blend(cues.gain,o.effects!==false?0.5:0,now);
    blend(footsteps.gain,o.airborne?0:motion.footGain,now,.035);
    blend(waterMotion.gain,motion.waterGain,now,.06);
    blend(splashFilter.frequency,o.waterTravel==="boat"?820:1250,now,.1);
    const speed=motion.carPace;
    blend(engineLevel.gain, speed > 0.028 ? 0.012 + speed * 0.102 : 0, now);
    blend(motorLow.frequency, 49 + 61 * speed, now);
    blend(motorHigh.frequency, 98 + 122 * speed, now);
    blend(motorWhine.frequency, 224 + 313 * speed, now);
  }

  function schedule(o: CitySoundOptions) {
    // Use the existing audio tick and live engine snapshot without new UI renders.
    updateTraffic(o);
    const now = ctx.currentTime;
    const at = now + 0.025;
    if (o.music !== false && now >= nextPad) {
      const pad = pads[harmonicStep++ % pads.length];
      pad.forEach((pitch, i) => {
        const entry = at + i * 0.17;
        tone(music, "sine", pitch, entry, 9 + i * 0.6, i === 0 ? 0.066 : 0.044);
        tone(music, "sine", pitch * 2.003, entry, 5 + i * 0.56, 0.008);
      });
      nextPad = now + 7.8;
    }
    if (o.nature !== false && o.morning!==false && !o.rain && !o.indoors && now >= nextBird) {
      const shift = Math.random() * 350;
      tone(nature, "sine", 1920 + shift, at, 0.18, 0.023, 2740 + shift);
      tone(nature, "sine", 2580 + shift, at + 0.22, 0.14, 0.017, 2160 + shift);
      nextBird = now + 5.0 + Math.random() * 7.5;
    }
    const motion=cityMovementAudio(o.speed,o.walking,o.waterTravel,o.effects),pace=o.airborne?0:motion.footPace;
    if(o.waterTravel&&motion.waterPace>.045&&now>=nextSplash){
      splash(at,motion.waterPace,o.waterTravel);
      nextSplash=now+(o.waterTravel==="swim"?.78-.35*motion.waterPace:.96-.40*motion.waterPace);
    }else if(motion.waterPace<=.045)nextSplash=now;
    if (pace > 0.06 && now >= nextFoot) {
      foot(at,pace,o.footSurface);
      nextFoot = now + 0.62 - 0.24 * pace;
    } else if (pace <= 0.06) nextFoot = now;
    if (o.field.typingSource !== lastNear) {
      lastNear = o.field.typingSource;
      nextKey = now + 0.31;
    }
    if (o.effects !== false && o.field.typingSource && o.field.typingLevel>.035 && now >= nextKey) {
      key(at, Math.random());
      if (Math.random() > 0.27) key(at + 0.108, Math.random());
      if (Math.random() > 0.51) key(at + 0.235, Math.random());
      nextKey = now + 0.65 + Math.random() * 0.74;
    }
  }
  function cue(kind:CityCue){
    const at=ctx.currentTime+.016;
    if(kind==="door-enter"||kind==="door-exit"){
      const entering=kind==="door-enter";
      latch(at,.064,.13);latch(at+.09,.11,.09);
      // A restrained, damped wood-like resonance, not a melody.
      tone(cues,"sine",entering?128:112,at+.09,.12,.035,90);return;
    }
    if(kind==="light-switch"){latch(at,.038,.095);return;}
    // Stylized digital particles: icy glass-like tones, not a firearm or explosion.
    if(kind==="burst"){
      tone(cues,"sine",840,at,.12,.045,1320);
      tone(cues,"sine",1480,at+.035,.18,.025,1810);
      tone(cues,"sine",2060,at+.071,.16,.018,1710);
      return;
    }
    if(kind==="wrong"){tone(cues,"triangle",290,at,.14,.04,180);return}
    const pitch=kind==="collect"?670:kind==="open"?420:kind==="stage"?390:540;
    tone(cues,"sine",pitch,at,.15,.065,pitch*1.3);
    if(kind==="stage"||kind==="collect"||kind==="correct")tone(cues,"sine",pitch*1.5,at+.09,.15,.045);
  }
  return { setLevels, schedule, cue, directional:Boolean(waterSpace.pan&&keyboardSpace.pan) };
}

export function useCitySound(options: CitySoundOptions) {
  const settings = useRef(options);
  settings.current = options;
  const ctx = useRef<AudioContext | null>(null);
  const graph = useRef<ReturnType<typeof setup> | null>(null);
  const optedIn = useRef(false);
  const mount = useRef(false);
  const frame = useRef<number | undefined>(undefined);
  const defer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const [supported, setSupported] = useState(false);
  const [ready, setReady] = useState(false);
  const [directional,setDirectional]=useState(false);
  const stopTick = useCallback(() => {
    clearInterval(timer.current);
    timer.current = undefined;
  }, []);

  const sync = useCallback(() => {
    const c = ctx.current;
    if (!c || c.state === "closed") return;
    const o = settings.current;
    if (!optedIn.current || !o.enabled || !o.active || document.hidden) {
      graph.current?.setLevels(o, false);
      stopTick();
      setReady(false);
      if (c.state !== "suspended") void c.suspend().catch(() => {});
      return;
    }
    if (c.state !== "running") void c.resume().then(()=>{if(mount.current&&ctx.current===c&&optedIn.current&&settings.current.enabled&&settings.current.active&&!document.hidden&&graph.current&&c.state==="running")setReady(true)}).catch(() => {});
    if (!graph.current) return;
    graph.current.setLevels(o, true);
    if(c.state==="running")setReady(true);
    if (!timer.current) {
      const tick = () => {
        if (!document.hidden && c.state === "running") graph.current?.schedule(settings.current);
      };
      tick();
      timer.current = setInterval(tick, 144);
    }
  }, [stopTick]);

  const start = useCallback(() => {
    // Called synchronously by an explicit game-entry or sound-control gesture. Initial context resume
    // is requested inside the gesture for mobile Safari; graph setup waits for paint.
    if (optedIn.current && ctx.current) {
      const c=ctx.current;
      if(c.state!=="running")void c.resume().then(sync).catch(()=>{});
      return;
    }
    try {
      const C = contextType();
      if (!C) return;
      const c = ctx.current ?? new C();
      ctx.current = c;
      optedIn.current = true;
      void c.resume().catch(() => {});
      if (graph.current) return;
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
      clearTimeout(defer.current);
      frame.current = requestAnimationFrame(() => {
        defer.current = setTimeout(() => {
          if (!mount.current || !optedIn.current || ctx.current !== c || c.state === "closed") return;
          try {
            graph.current = setup(c);
            setDirectional(graph.current.directional);
            sync();
          } catch {
            optedIn.current = false;
            ctx.current = null;
            setSupported(false);setDirectional(false);
            void c.close().catch(() => {});
          }
        }, 0);
      });
    } catch {
      setSupported(false);
    }
  }, [sync]);

  const stop = useCallback(() => {
    optedIn.current = false;
    sync();
  }, [sync]);

  useEffect(() => {
    mount.current = true;
    setSupported(Boolean(contextType()));
    document.addEventListener("visibilitychange", sync);
    return () => {
      mount.current = false;
      optedIn.current = false;
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
      clearTimeout(defer.current);
      stopTick();
      document.removeEventListener("visibilitychange", sync);
      const c = ctx.current;
      ctx.current = null;
      graph.current = null;
      if (c && c.state !== "closed") void c.close().catch(() => {});
    };
  }, [stopTick, sync]);

  const { enabled, active, field, speed, walking, waterTravel, music, nature, effects, morning, rain, indoors,footSurface,airborne } = options;
  useEffect(sync, [sync, enabled, active, field.waterLevel, field.waterPan, field.typingLevel, field.typingPan, field.typingSource, speed, walking, waterTravel, music, nature, effects, morning, rain, indoors,footSurface,airborne]);
  const cue=useCallback((kind:CityCue)=>{
    if(!optedIn.current||!settings.current.enabled||settings.current.effects===false)return;
    setTimeout(()=>{if(mount.current&&!document.hidden&&optedIn.current&&settings.current.enabled&&settings.current.effects!==false&&ctx.current?.state==="running")graph.current?.cue(kind)},0);
  },[]);
  return { start, stop, supported, ready, directional, cue };
}
