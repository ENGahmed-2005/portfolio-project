"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {CityAudioField,TrafficAudioField,WaterTravel} from "@/lib/citySpatialAudio";
import type {CityFootSurface} from "@/lib/cityFootSurface";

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

type SoundGraphModule = typeof import("./citySoundGraph");
type SoundGraph=ReturnType<SoundGraphModule["createCitySoundGraph"]>;
let preparedGraph:Promise<SoundGraphModule>|null=null;
function loadGraph(){
  if(preparedGraph)return preparedGraph;
  const request=import("./citySoundGraph");
  preparedGraph=request;
  void request.catch(()=>{if(preparedGraph===request)preparedGraph=null});
  return request;
}

export function useCitySound(options: CitySoundOptions) {
  const settings = useRef(options);
  settings.current = options;
  const ctx = useRef<AudioContext | null>(null);
  const graph = useRef<SoundGraph | null>(null);
  const pendingGraph=useRef<AudioContext|null>(null);
  const optedIn = useRef(false);
  const mount = useRef(false);
  const frame = useRef<number | undefined>(undefined);
  const defer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const [supported, setSupported] = useState(false);
  const [ready, setReady] = useState(false);
  const [error,setError]=useState(false);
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
    if (!graph.current) return;
    if (c.state !== "running") void c.resume().then(()=>{if(mount.current&&ctx.current===c&&optedIn.current&&settings.current.enabled&&settings.current.active&&!document.hidden&&graph.current&&c.state==="running")setReady(true)}).catch(() => {});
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

  const prepare = useCallback((c:AudioContext)=>{
    if(graph.current||pendingGraph.current||!optedIn.current||!mount.current)return;
    if(!navigator.onLine){setError(true);return}
    pendingGraph.current=c;
    setError(false);
    void loadGraph().then(({createCitySoundGraph})=>{
      if(pendingGraph.current!==c)return;
      pendingGraph.current=null;
      if(!mount.current||!optedIn.current||ctx.current!==c||c.state==="closed")return;
      try{
        graph.current=createCitySoundGraph(c);
        setDirectional(graph.current.directional);
        sync();
      }catch{
        optedIn.current=false;ctx.current=null;setSupported(false);setDirectional(false);
        void c.close().catch(()=>{});
      }
    },()=>{
      if(pendingGraph.current!==c)return;
      pendingGraph.current=null;
      if(mount.current&&optedIn.current&&ctx.current===c)setError(true);
    });
  },[sync]);

  const start = useCallback(() => {
    // Keep the browser's user-activation window for context creation/resume.
    // Download and construct the existing graph only after the first paint.
    try {
      const C=contextType();
      if(!C)return;
      const c=ctx.current??new C();
      ctx.current=c;
      optedIn.current=true;
      void c.resume().then(()=>{if(graph.current)sync()}).catch(()=>{});
      if(graph.current||pendingGraph.current)return;
      if(frame.current!==undefined)cancelAnimationFrame(frame.current);
      clearTimeout(defer.current);
      frame.current=requestAnimationFrame(()=>{
        defer.current=setTimeout(()=>{
          if(mount.current&&optedIn.current&&ctx.current===c&&c.state!=="closed")prepare(c);
        },0);
      });
    }catch{setSupported(false)}
  },[prepare,sync]);

  const stop=useCallback(()=>{
    optedIn.current=false;
    setError(false);
    sync();
  },[sync]);

  useEffect(()=>{
    mount.current=true;
    setSupported(Boolean(contextType()));
    const onOnline=()=>{
      const c=ctx.current;
      if(c&&optedIn.current&&settings.current.enabled&&!graph.current&&!pendingGraph.current)prepare(c);
    };
    document.addEventListener("visibilitychange",sync);
    window.addEventListener("online",onOnline);
    return ()=>{
      mount.current=false;
      optedIn.current=false;
      pendingGraph.current=null;
      if(frame.current!==undefined)cancelAnimationFrame(frame.current);
      clearTimeout(defer.current);
      stopTick();
      document.removeEventListener("visibilitychange",sync);
      window.removeEventListener("online",onOnline);
      const c=ctx.current;
      ctx.current=null;
      graph.current=null;
      if(c&&c.state!=="closed")void c.close().catch(()=>{});
    };
  },[prepare,stopTick,sync]);

  const { enabled, active, field, speed, walking, waterTravel, music, nature, effects, morning, rain, indoors,footSurface,airborne } = options;
  useEffect(sync, [sync, enabled, active, field.waterLevel, field.waterPan, field.typingLevel, field.typingPan, field.typingSource, speed, walking, waterTravel, music, nature, effects, morning, rain, indoors,footSurface,airborne]);
  const cue=useCallback((kind:CityCue)=>{
    if(!optedIn.current||!settings.current.enabled||settings.current.effects===false)return;
    setTimeout(()=>{if(mount.current&&!document.hidden&&optedIn.current&&settings.current.enabled&&settings.current.effects!==false&&ctx.current?.state==="running")graph.current?.cue(kind)},0);
  },[]);
  return { start, stop, supported, ready, directional, cue, error };
}
