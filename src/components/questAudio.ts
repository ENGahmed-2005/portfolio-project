"use client";
import { useEffect, useRef, useState } from "react";

export type QuestEffect="move"|"collect"|"switch"|"blocked"|"open"|"correct"|"wrong"|"stage"|"win"|"click";
const presets:Record<QuestEffect,{type:OscillatorType;f:number;end:number;delay:number;duration:number;volume:number}[]> = {
 move:[{type:"triangle",f:115,end:55,delay:0,duration:.065,volume:.065}],
 collect:[{type:"sine",f:750,end:1050,delay:0,duration:.12,volume:.13},{type:"triangle",f:1250,end:1550,delay:.08,duration:.16,volume:.08}],
 switch:[{type:"square",f:190,end:340,delay:0,duration:.075,volume:.035},{type:"sine",f:340,end:740,delay:.065,duration:.19,volume:.10}],
 blocked:[{type:"triangle",f:170,end:90,delay:0,duration:.12,volume:.075}],
 open:[{type:"sine",f:420,end:660,delay:0,duration:.14,volume:.10}],
 correct:[{type:"triangle",f:500,end:850,delay:0,duration:.14,volume:.09},{type:"sine",f:1050,end:1450,delay:.11,duration:.22,volume:.08}],
 wrong:[{type:"triangle",f:270,end:120,delay:0,duration:.17,volume:.09}],
 stage:[{type:"sine",f:210,end:750,delay:0,duration:.26,volume:.095},{type:"triangle",f:950,end:1230,delay:.2,duration:.17,volume:.08}],
 win:[{type:"sine",f:420,end:790,delay:0,duration:.2,volume:.10},{type:"triangle",f:660,end:1100,delay:.15,duration:.24,volume:.09},{type:"sine",f:1200,end:1650,delay:.34,duration:.34,volume:.085}],
 click:[{type:"triangle",f:410,end:280,delay:0,duration:.05,volume:.055}],
};
export function useQuestAudio(){
 const [enabled,setEnabled]=useState(true);
 const [ready,setReady]=useState(false);
 const ctx=useRef<AudioContext|null>(null);
 const gain=useRef<GainNode|null>(null);
 const sound=useRef(true);
 const lastMove=useRef(0);
 const pending=useRef<QuestEffect[]>([]);
 const rafId=useRef(0);
 const timerId=useRef<ReturnType<typeof setTimeout>|null>(null);
 const queued=useRef(false);
 const mounted=useRef(true);
 const readyRef=useRef(false);
 useEffect(()=>{
  mounted.current=true;
  try{const saved=localStorage.getItem("amk-quest-sound");if(saved==="off"){sound.current=false;setEnabled(false)}}catch{}
  return()=>{
   mounted.current=false;cancelAnimationFrame(rafId.current);if(timerId.current!==null)clearTimeout(timerId.current);
   queued.current=false;pending.current.length=0;
   void ctx.current?.close().catch(()=>{});ctx.current=null;gain.current=null;
  }
 },[]);
 function reportReady(){
  if(mounted.current&&!readyRef.current){readyRef.current=true;setReady(true)}
 }
 function init(){
  try{
   if(!ctx.current){
    const C=window.AudioContext||(window as typeof window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
    if(!C)return null;
    const c=new C();const g=c.createGain();g.gain.value=.36;g.connect(c.destination);ctx.current=c;gain.current=g;
   }
   const c=ctx.current;
   if(c.state==="suspended"){void c.resume().then(()=>{if(c.state==="running")reportReady()}).catch(()=>{})}else if(c.state==="running")reportReady();
   return c;
  }catch{return null}
 }
 function emit(effect:QuestEffect,c:AudioContext,out:GainNode,offset=0){
  try{
   const now=c.currentTime+offset;
   for(const p of presets[effect]){
    const osc=c.createOscillator(),env=c.createGain();osc.type=p.type;
    const start=now+p.delay,stop=start+p.duration;
    osc.frequency.setValueAtTime(p.f,start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25,p.end),stop);
    env.gain.setValueAtTime(.0001,start);env.gain.linearRampToValueAtTime(p.volume,start+.009);
    env.gain.exponentialRampToValueAtTime(.0001,stop);
    osc.connect(env);env.connect(out);osc.start(start);osc.stop(stop+.01);
    osc.onended=()=>{osc.disconnect();env.disconnect()};
   }
  }catch{}
 }
 function drain(){
  queued.current=false;timerId.current=null;
  const events=pending.current.splice(0);
  if(!mounted.current||!sound.current||!events.length)return;
  const c=init(),out=gain.current;
  if(!c||!out)return;
  events.forEach((effect,index)=>emit(effect,c,out,index*.025));
 }
 function schedule(){
  if(queued.current)return;
  queued.current=true;
  // Paint the score/movement first, then create the audio graph in a new task.
  // AudioContext construction can block for tens or hundreds of milliseconds.
  if(document.hidden){timerId.current=setTimeout(drain,0);return}
  rafId.current=requestAnimationFrame(()=>{
   if(!ctx.current){
    // Give the initial cold AudioContext setup an additional paint opportunity.
    rafId.current=requestAnimationFrame(()=>{timerId.current=setTimeout(drain,0)});
   }else timerId.current=setTimeout(drain,0);
  });
 }
 function play(effect:QuestEffect){
  if(!sound.current)return;
  const now=performance.now();
  if(effect==="move"&&now-lastMove.current<78)return;
  if(effect==="move")lastMove.current=now;
  // A suspended, existing context can be resumed under a genuine user gesture
  // on browsers with a stricter autoplay policy. Never construct it in keydown.
  if(ctx.current?.state==="suspended"&&navigator.userActivation?.isActive){
   void ctx.current.resume().then(()=>reportReady()).catch(()=>{});
  }
  if(effect==="move"||effect==="blocked"){
   if(pending.current.includes(effect))return;
  }
  if(pending.current.length>=6)pending.current.shift();
  pending.current.push(effect);schedule();
 }
 function toggle(){
  const next=!sound.current;sound.current=next;setEnabled(next);
  try{localStorage.setItem("amk-quest-sound",next?"on":"off")}catch{}
  if(gain.current&&ctx.current)gain.current.gain.setTargetAtTime(next ? .36 : 0,ctx.current.currentTime,.025);
  if(!next){pending.current.length=0;return}
  play("click");
 }
 return {enabled,ready,play,toggle};
}
