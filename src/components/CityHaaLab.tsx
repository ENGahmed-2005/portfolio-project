"use client";
import {useEffect,useRef,useState} from "react";
import type {Language} from "@/lib/portfolio";
import {haaCategories,haaLength,haaTime,haaSource,haaOriginal,HAA_BEST_KEY,createHaa,answerHaa,nextHaa,tickHaa,normalizeHaaBest,type HaaLevel,type HaaState,type HaaCategory} from "@/lib/cityHaaLab";
import "./cityHaaLab.css";
export default function CityHaaLab({lang}:{lang:Language}){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const bestRef=useRef(normalizeHaaBest(null));
 const [level,setLevel]=useState<HaaLevel>(1),[timed,setTimed]=useState(false),[game,setGame]=useState<HaaState|null>(null),[best,setBest]=useState(()=>normalizeHaaBest(null)),[storage,setStorage]=useState(true);
 useEffect(()=>{try{const raw=localStorage.getItem(HAA_BEST_KEY);let value;try{value=JSON.parse(raw||"null")}catch{value=null}const next=normalizeHaaBest(value);bestRef.current=next;setBest(next)}catch{setStorage(false)}},[]);
 const active=Boolean(game&&!game.finished&&game.remaining!==null&&game.answer===null);
 useEffect(()=>{if(!active)return;const id=setInterval(()=>setGame(s=>s?tickHaa(s):s),1000);return()=>clearInterval(id)},[active]);
 useEffect(()=>{if(!game?.finished)return;const next={...bestRef.current,[game.level]:Math.max(bestRef.current[game.level],game.correct)};bestRef.current=next;setBest(next);try{localStorage.setItem(HAA_BEST_KEY,JSON.stringify(next))}catch{setStorage(false)}},[game?.finished,game?.correct,game?.level]);
 const begin=()=>setGame(createHaa(level,timed,Date.now()));
 const choose=(option:HaaCategory)=>setGame(s=>s?answerHaa(s,option):s);
 const advance=()=>setGame(s=>s?nextHaa(s):s);
 const question=game?.questions[game.index],count=game?game.correct+game.wrong:0;
 const correct=question?.category===game?.answer;
 return <section className="haa-lab" dir={ar?"rtl":"ltr"} data-haa-phase={!game?"setup":game.finished?"complete":game.answer===null?"question":"feedback"}>
  <header><div><small>AMK / {t("EARLIER WORK","أعمال سابقة")}</small><h3>{t("Super Haa Adventure","مغامرة الهاء الخارقة")}</h3></div><span className="haa-glyph" aria-hidden="true">هـ</span></header>
  <p className="haa-intro">{t("A small playable adaptation of Ahmed's earlier Arabic letter-position game. Identify where the letter ه appears in each word. Practice only, no learner diagnosis or real student record.","تجربة مصغرة قابلة للعب من لعبة أحمد السابقة عن موضع حرف الهاء. حدّد موضع الهاء في الكلمة. تدريب فقط، لا تشخيص ولا سجل طالب حقيقي.")}</p>
  {!game?<div className="haa-setup">
   <strong>{t("Choose a level","اختر المستوى")}</strong><div className="haa-levels" role="group" aria-label={t("Difficulty","الصعوبة")}>{([1,2,3] as const).map((id,i)=><button type="button" key={id} data-haa-level={id} aria-pressed={level===id} onClick={()=>setLevel(id)}><bdi>0{id}</bdi><strong>{ar?["مبتدئ","متوسط","متقدم"][i]:["Beginner","Intermediate","Advanced"][i]}</strong><small>{haaLength[id]} {t("words","كلمات")}</small></button>)}</div>
   <label className="haa-timed"><input type="checkbox" checked={timed} onChange={e=>setTimed(e.target.checked)}/>{t("Optional timed challenge","تحدّي مؤقت اختياري")} · <bdi>{haaTime[level]}s</bdi></label>
   <button type="button" className="haa-primary" data-haa-start onClick={begin}>{t("Start practice","ابدأ التدريب")}</button><p className="haa-small">{storage?t("Best practice score saved only on this device: ","أفضل نتيجة تدريب محفوظة على هذا الجهاز فقط: "):t("Session only. Local storage unavailable. ","نتيجة الجلسة فقط، الحفظ المحلي غير متاح. ")}<bdi>{best[level]}/{haaLength[level]}</bdi></p>
  </div>:game.finished?<div className="haa-result" role="status"><h4>{t("Practice complete","اكتمل التدريب")}</h4><strong><bdi>{game.correct}/{game.questions.length}</bdi></strong><p>{t("Correct answers · example exercise only","إجابات صحيحة · تمرين تجريبي فقط")}</p><div><span>{t("Correct","صحيح")} <bdi>{game.correct}</bdi></span><span>{t("Incorrect","غير صحيح")} <bdi>{game.wrong}</bdi></span><span>{t("Unanswered","غير مجاب")} <bdi>{game.questions.length-count}</bdi></span></div><button type="button" className="haa-primary" data-haa-replay onClick={()=>setGame(null)}>{t("Choose another round","ابدأ جولة أخرى")}</button></div>:<>
   <div className="haa-progress"><span>{t("Word","الكلمة")} <bdi>{game.index+1}/{game.questions.length}</bdi></span><span>{t("Correct","صحيح")} <bdi>{game.correct}</bdi></span>{game.remaining!==null&&<output data-haa-timer aria-label={t("Remaining seconds","الثواني المتبقية")}><bdi>{game.remaining}s</bdi></output>}</div>
   <progress value={count} max={game.questions.length} aria-label={t("Answered words","الكلمات المجاب عنها")}/>
   <div className="haa-word" lang="ar" dir="rtl" data-haa-word>{question?.word}</div>
   <h4>{t("Where is the letter ه?","أين حرف الهاء؟")}</h4><div className="haa-options" role="group" aria-label={t("Letter position","موضع الحرف")}>{haaCategories.map(option=><button key={option.id} data-haa-choice={option.id} disabled={game.answer!==null} aria-pressed={game.answer===option.id} data-correct={game.answer!==null&&question?.category===option.id?"yes":"no"} onClick={()=>choose(option.id)}><strong>{option[lang]}</strong>{!ar&&<small lang="ar" dir="rtl">{option.ar}</small>}</button>)}</div>
   {game.answer!==null&&<div className="haa-feedback" role="status"><p>{correct?t("Correct!","إجابة صحيحة!"):t("Not quite. The correct position is: ","ليست الإجابة الصحيحة. الموضع الصحيح: ")+haaCategories.find(c=>c.id===question?.category)?.[lang]}</p><button type="button" className="haa-primary" data-haa-next onClick={advance}>{game.index+1===game.questions.length?t("View result","اعرض النتيجة"):t("Next word","الكلمة التالية")}</button></div>}
  </>}
  <footer><a href={haaOriginal} target="_blank" rel="noreferrer">{t("Original published game","اللعبة الأصلية المنشورة")}</a><a href={haaSource} target="_blank" rel="noreferrer">{t("Original project source on GitHub","الكود المصدري للمشروع السابق على GitHub")}</a><span>{t("Independent practice · no Adventure XP","تدريب مستقل · دون نقاط خبرة المدينة")}</span></footer>
 </section>
}
