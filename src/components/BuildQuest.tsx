"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { copy, pagePath, projects, type Language } from "@/lib/portfolio";
import { COLS, ROWS, deltas, equal, initialState, levels, move, readyForPuzzle, restore, score, type Direction, type Point, type QuestState } from "@/lib/quest";
import { QuestWorld } from "./QuestWorld";
import { Quest3D } from "./Quest3D";
import { useQuestAudio } from "./questAudio";

const storageKey="ak-build-quest:v1";
const text={
 en:{
   stage:"Stage",modules:"Modules",power:"Power",puzzle:"Terminal",points:"Score",steps:"Moves",errors:"Retries",objective:"Mission objective",help:"Move with Arrow keys / WASD or the touch pad. Tap a neighboring square. Collect gold modules, stand on switches and press E / Interact. Solve the terminal and unlock the exit.",focus:"Focus game",interact:"Interact · E",next:"Next stage",reset:"Restart game",confirm:"Reset the saved adventure?",yes:"Yes, reset",no:"Keep progress",finish:"Product launched!",finishNote:"You completed all three missions. This is a portfolio challenge, not a professional certification.",exit:"Reach the open exit and press Interact.",terminal:"Reach the terminal and press Interact to solve its challenge.",collect:"Collect every gold module.",switch:"Activate the remaining switches to open the gates.",completed:"Complete",locked:"Locked",available:"Ready",order:"Select the steps in the correct order.",check:"Check sequence",clear:"Clear sequence",undo:"Undo last",wrong:"Not quite. Read the hint and try again.",correct:"Correct! The exit is now unlocked.",need:"Collect the modules and activate the switches first.",gate:"That route is blocked. Find the switch or a different path.",onSwitch:"Stand on the switch and interact",switchOn:"Switch powered. Gate unlocked.",token:"Module collected!",idle:"Explore the studio. Collect gold modules, activate switches, and find the terminal.",near:"Stand on a switch, terminal or exit to interact.",blockedExit:"The exit is locked. Solve the terminal first.",resetDone:"New adventure started.",saved:"Progress is saved on this device.",savedError:"Progress is only available during this visit.",puzzleTitle:"Terminal challenge",tip:"Hint",legend:"Legend",gold:"Module",control:"Switch",door:"Gate",screen:"Terminal",launch:"Exit",skip:"Explore projects directly",visit:"View project",stageCleared:"Stage complete! Next environment loaded.",tap:"Tap an adjacent tile or use the controls.",finishScore:"Final score",restart:"Play again",moveUp:"Move up",moveDown:"Move down",moveLeft:"Move left",moveRight:"Move right",
 },
 ar:{
   stage:"المرحلة",modules:"الوحدات",power:"المفاتيح",puzzle:"المحطة",points:"النقاط",steps:"الحركات",errors:"المحاولات الخاطئة",objective:"هدف المهمة",help:"تحرّك بالأسهم أو WASD أو أزرار اللمس. اضغط مربّعًا مجاورًا. اجمع الوحدات الذهبية، قف على المفتاح واضغط E أو تفاعل. حل لغز المحطة وافتح المخرج.",focus:"ابدأ التحكم",interact:"تفاعل · E",next:"المرحلة التالية",reset:"إعادة اللعبة",confirm:"هل تريد حذف تقدم هذه اللعبة؟",yes:"نعم، أعد البداية",no:"احتفظ بالتقدم",finish:"أطلقت المنتج!",finishNote:"أنهيت المهام الثلاث. هذه لعبة تفاعلية في معرض الأعمال وليست شهادة مهنية.",exit:"اذهب إلى المخرج المفتوح واضغط تفاعل.",terminal:"اذهب إلى المحطة واضغط تفاعل لحل اللغز.",collect:"اجمع الوحدات الذهبية كلها.",switch:"فعّل المفاتيح المتبقية لفتح البوابات.",completed:"مكتمل",locked:"مغلق",available:"جاهز",order:"اختر الخطوات بالترتيب الصحيح.",check:"تحقق من الترتيب",clear:"مسح الترتيب",undo:"تراجع",wrong:"الترتيب غير صحيح. اقرأ التلميح وحاول مجددًا.",correct:"أحسنت! أصبح المخرج مفتوحًا.",need:"اجمع الوحدات وفعّل المفاتيح أولًا.",gate:"الطريق مغلق. ابحث عن المفتاح أو ممر آخر.",onSwitch:"قف على المفتاح واضغط تفاعل",switchOn:"تم تفعيل المفتاح وفتح البوابة.",token:"تم جمع وحدة!",idle:"استكشف العالم، اجمع الوحدات الذهبية، فعّل المفاتيح وابحث عن المحطة.",near:"قف على مربع المفتاح أو المحطة أو المخرج للتفاعل.",blockedExit:"المخرج مغلق. حل لغز المحطة أولًا.",resetDone:"بدأت مغامرة جديدة.",saved:"يُحفظ تقدمك على هذا الجهاز.",savedError:"تقدمك متاح خلال هذه الزيارة فقط.",puzzleTitle:"تحدي المحطة",tip:"تلميح",legend:"دليل الرموز",gold:"وحدة",control:"مفتاح",door:"بوابة",screen:"محطة",launch:"مخرج",skip:"استكشف المشاريع مباشرةً",visit:"عرض المشروع",stageCleared:"اكتملت المرحلة! انتقلت إلى العالم التالي.",tap:"اضغط مربّعًا مجاورًا أو استخدم أزرار الحركة.",finishScore:"النقاط النهائية",restart:"العب مجددًا",moveUp:"تحرّك للأعلى",moveDown:"تحرّك للأسفل",moveLeft:"تحرّك لليسار",moveRight:"تحرّك لليمين",
 }
};
const directionMap:Record<string,Direction>={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",KeyW:"up",KeyS:"down",KeyA:"left",KeyD:"right"};

export function BuildQuest({lang}:{lang:Language}){
  const t=text[lang];
  const [state,setState]=useState<QuestState>(initialState);
  const [ready,setReady]=useState(false);
  const [storageOK,setStorageOK]=useState(true);
  const [puzzleOpen,setPuzzleOpen]=useState(false);
  const [sequence,setSequence]=useState<number[]>([]);
  const [message,setMessage]=useState(t.idle);
  const [confirmReset,setConfirmReset]=useState(false);
  const [view3d,setView3d]=useState(true);
  const [webglUnavailable,setWebglUnavailable]=useState(false);
  const audio=useQuestAudio();
  const board=useRef<HTMLDivElement>(null);
  const puzzleHeading=useRef<HTMLHeadingElement>(null);
  const current=useRef<QuestState>(state);
  const lv=levels[state.stage];
  const info=lv.text[lang];

  useEffect(()=>{
    try{const saved=restore(window.localStorage.getItem(storageKey));if(saved){current.current=saved;setState(saved)}}catch{setStorageOK(false)}
    setReady(true);
  },[]);
  const savePending=useRef(false);
  useEffect(()=>{
    if(!ready)return;
    savePending.current=true;
    // Coalesce movement saves; never synchronously write storage during keydown.
    const timer=setTimeout(()=>{
      if(!savePending.current)return;
      savePending.current=false;
      try{window.localStorage.setItem(storageKey,JSON.stringify(current.current))}catch{setStorageOK(false)}
    },240);
    return()=>clearTimeout(timer);
  },[state,ready]);
  useEffect(()=>{
    if(!ready)return;
    const flush=()=>{
      if(!savePending.current)return;
      savePending.current=false;
      try{window.localStorage.setItem(storageKey,JSON.stringify(current.current))}catch{}
    };
    const onVisibility=()=>{if(document.hidden)flush()};
    window.addEventListener("pagehide",flush);
    document.addEventListener("visibilitychange",onVisibility);
    return()=>{window.removeEventListener("pagehide",flush);document.removeEventListener("visibilitychange",onVisibility);flush()};
  },[ready]);
  useEffect(()=>{if(puzzleOpen)puzzleHeading.current?.focus()},[puzzleOpen]);

  const commit=(next:QuestState)=>{current.current=next;savePending.current=true;setState(next)};
  function step(direction:Direction){
    const s=current.current;
    if(puzzleOpen||s.finished||!ready)return;
    const next=move(s,direction);
    if(next===s){audio.play("blocked");setMessage(t.gate);return}
    commit(next);
    audio.play(next.collected.length>s.collected.length?"collect":"move");
    setMessage(next.collected.length>s.collected.length?t.token:equal(next.pos,levels[next.stage].terminal)?(readyForPuzzle(next)?t.terminal:t.need):equal(next.pos,levels[next.stage].exit)?(next.solved?t.exit:t.blockedExit):levels[next.stage].switches.some(p=>equal(p,next.pos))?t.onSwitch:t.idle);
  }
  function interact(){
    const s=current.current,L=levels[s.stage];
    if(s.finished||!ready||puzzleOpen)return;
    const sw=L.switches.findIndex(p=>equal(p,s.pos));
    if(sw>=0){if(!s.powered.includes(sw)){commit({...s,powered:[...s.powered,sw]});audio.play("switch")}else audio.play("click");setMessage(t.switchOn);return}
    if(equal(s.pos,L.terminal)){
      if(s.solved){audio.play("click");setMessage(t.exit);return}
      if(!readyForPuzzle(s)){audio.play("blocked");setMessage(t.need);return}
      audio.play("open");setSequence([]);setPuzzleOpen(true);setMessage(t.order);return
    }
    if(equal(s.pos,L.exit)){
      if(!s.solved){audio.play("blocked");setMessage(t.blockedExit);return}
      if(s.stage===levels.length-1){audio.play("win");commit({...s,finished:true});setMessage(t.finish);return}
      audio.play("stage");const n=s.stage+1;
      commit({...s,stage:n,pos:levels[n].start,collected:[],powered:[],solved:false});setMessage(t.stageCleared);return
    }
    audio.play("click");setMessage(t.near);
  }
  function checkPuzzle(){
    const s=current.current;
    if(sequence.length!==lv.order.length||!puzzleOpen||!readyForPuzzle(s)||!equal(s.pos,lv.terminal)||s.solved)return;
    if(sequence.every((v,i)=>v===lv.order[i])){
      audio.play("correct");commit({...s,solved:true});setPuzzleOpen(false);setSequence([]);setMessage(t.correct);board.current?.focus();
    }else{
      audio.play("wrong");commit({...s,mistakes:s.mistakes+1});setMessage(t.wrong);setSequence([]);
    }
  }
  function restart(){
    audio.play("click");commit(initialState());setPuzzleOpen(false);setSequence([]);setConfirmReset(false);setMessage(t.resetDone);board.current?.focus({preventScroll:true});
  }
  function onKey(e:KeyboardEvent<HTMLDivElement>){
    if(puzzleOpen||e.altKey||e.ctrlKey||e.metaKey)return;
    const d=directionMap[e.code]??directionMap[e.key];
    if(d){e.preventDefault();step(d)}
    else if(e.key.toLowerCase()==="e"||e.key==="Enter"&&e.target===board.current){e.preventDefault();interact()}
  }
  function onTile(x:number,y:number){
    if(puzzleOpen||state.finished)return;
    const s=current.current;const diff:Point=[x-s.pos[0],y-s.pos[1]];
    board.current?.focus({preventScroll:true});
    if(diff[0]===0&&diff[1]===0){interact();return}
    const d=(Object.keys(deltas) as Direction[]).find(k=>equal(deltas[k],diff));
    if(d)step(d);else setMessage(t.tap);
  }
  function onTap(e:MouseEvent<SVGSVGElement>){const b=e.currentTarget.getBoundingClientRect();onTile(Math.min(COLS-1,Math.max(0,Math.floor((e.clientX-b.left)/b.width*COLS))),Math.min(ROWS-1,Math.max(0,Math.floor((e.clientY-b.top)/b.height*ROWS))))}
  const task=state.collected.length<lv.tokens.length?t.collect:state.powered.length<lv.switches.length?t.switch:!state.solved?t.terminal:t.exit;
  return <section className="build-quest" aria-label={lang==="ar"?"لعبة بناء المنتج":"Build Quest game"}>
    <div className="quest-statusbar" aria-label={t.stage}>
      <div className="quest-stage-count"><span className="quest-hud-kicker">{t.stage}</span><bdi>{String(state.stage+1).padStart(2,"0")} / 03</bdi><strong>{info.name}</strong></div>
      <div><span className="quest-hud-kicker">{t.modules}</span><bdi>{state.collected.length} / {lv.tokens.length}</bdi><span className="quest-mini-bar"><i style={{width:100*state.collected.length/lv.tokens.length+"%"}}/></span></div>
      <div><span className="quest-hud-kicker">{t.power}</span><bdi>{state.powered.length} / {lv.switches.length}</bdi><span className="quest-mini-bar"><i style={{width:100*state.powered.length/lv.switches.length+"%"}}/></span></div>
      <div><span className="quest-hud-kicker">{t.points}</span><bdi data-quest-score>{score(state)}</bdi><span className="quest-small">{t.steps}: <bdi data-quest-moves>{state.moves}</bdi></span></div>
    </div>
    <p className="quest-quick-help"><span><bdi>WASD / ↑ ↓ ← →</bdi> {lang==="ar"?"للحركة":"to move"}</span><span><bdi>E</bdi> {lang==="ar"?"للتفاعل":"to interact"}</span><span>{lang==="ar"?"اجمع · فعّل · حل · انطلق":"Collect · Power · Solve · Exit"}</span></p>
    <div className="quest-layout">
      <div className="quest-play-panel" onKeyDown={onKey}>
        <div className="quest-board-header"><div><img className="quest-amk-logo" src="/icon.svg" alt="AMK" width="32" height="32"/><bdi>BUILD QUEST</bdi></div><div className="quest-toolbar"><button className="quest-focus quest-sound" type="button" data-audio-ready={audio.ready} aria-pressed={audio.enabled} onClick={audio.toggle}>{audio.enabled?"♪":"×"} {lang==="ar"?(audio.enabled?"الصوت":"صامت"):(audio.enabled?"Sound":"Muted")}</button><button type="button" className="quest-focus" data-view-toggle="" aria-pressed={view3d} disabled={webglUnavailable} onClick={()=>{audio.play("click");setView3d(v=>!v)}}>{view3d?"2D":"3D"}</button><button className="quest-focus" onClick={()=>{audio.play("click");board.current?.focus()}}>{t.focus}</button></div></div>
        <div className="quest-board" data-quest-board="" tabIndex={0} ref={board} role="group" aria-label={info.name} aria-describedby="quest-instructions" data-position={state.pos.join(",")} data-stage={state.stage+1} data-finished={state.finished}>
          <div className="quest-world-wrap" onClick={e=>e.stopPropagation()}>
            {view3d?<Quest3D state={state} lang={lang} onTile={onTile} onUnavailable={()=>{setWebglUnavailable(true);setView3d(false)}}/>:<div className="quest-svg-click"><QuestWorld state={state}/><svg viewBox={`0 0 ${COLS} ${ROWS}`} className="quest-touch-layer" aria-hidden="true" onClick={onTap}><rect width={COLS} height={ROWS} fill="transparent" pointerEvents="all"/></svg></div>}
            {webglUnavailable&&<p className="quest-fallback-note">{lang==="ar"?"تعذّر تشغيل العرض ثلاثي الأبعاد أو توقّف عن الاستجابة؛ يمكنك إكمال اللعبة بالإصدار ثنائي الأبعاد.":"The 3D renderer is unavailable or stopped responding; continue playing in the 2D view."}</p>}
          </div>
          {state.finished&&<div className="quest-victory" dir={lang==="ar"?"rtl":"ltr"}><p className="overline">AMK / QUEST COMPLETE</p><h2>{t.finish}</h2><p>{t.finishNote}</p><strong><bdi>{score(state)}</bdi> {t.points}</strong><button onClick={restart}>{t.restart}</button></div>}
        </div>
        <div className="quest-controls"><div className="quest-dpad" dir="ltr" role="group" aria-label={lang==="ar"?"أزرار الحركة":"Movement controls"}>
            {([["up","↑",t.moveUp],["left","←",t.moveLeft],["down","↓",t.moveDown],["right","→",t.moveRight]] as const).map(([dir,d,label])=><button type="button" key={dir} data-direction={dir} className={"dir-"+dir} aria-label={label} onClick={()=>step(dir)} disabled={puzzleOpen||state.finished||!ready}>{d}</button>)}
          </div><div className="quest-action"><button className="quest-interact" data-quest-interact="" type="button" onClick={interact} disabled={puzzleOpen||state.finished||!ready}>{t.interact}</button><p>{t.tap}</p></div>
        </div>
        <div className="quest-legend" aria-label={t.legend}><span><i className="legend-module"/>{t.gold}</span><span><i className="legend-switch"/>{t.control}</span><span><i className="legend-gate"/>{t.door}</span><span><i className="legend-terminal"/>{t.screen}</span><span><i className="legend-exit"/>{t.launch}</span></div>
      </div>
      <aside className="quest-mission-panel" aria-label={t.objective}>
        <div className="quest-level-index">
          {levels.map((l,i)=><div className={i===state.stage?"active":i<state.stage?"done":"unreached"} key={l.id}><span>{i<state.stage||state.finished?"✓":String(i+1).padStart(2,"0")}</span><strong>{l.text[lang].name}</strong></div>)}
        </div>
        <p className="overline quest-mission-kicker">{t.objective}</p>
        <h2>{state.finished?t.finish:info.name}</h2>
        <p className="quest-mission-description">{state.finished?t.finishNote:info.mission}</p>
        <div className="quest-task" role="status"><b>{state.finished?t.completed:task}</b><p data-quest-message>{message}</p></div>
        {puzzleOpen&&<div className="quest-puzzle">
          <h3 ref={puzzleHeading} tabIndex={-1}>{t.puzzleTitle}</h3><p>{info.question}</p>
          <ol className="quest-sequence" aria-label={t.order}>{sequence.map((v,i)=><li key={v}><bdi>{i+1}</bdi>{info.steps[v]}</li>)}</ol>
          <div className="quest-puzzle-options">{info.steps.map((value,i)=><button key={i} data-puzzle-option={i} disabled={sequence.includes(i)} onClick={()=>{audio.play("click");setSequence(a=>[...a,i])}}>{value}</button>)}</div>
          <p className="quest-hint">{t.tip}: {info.hint}</p>
          <div className="quest-puzzle-actions"><button onClick={()=>setSequence(a=>a.slice(0,-1))} disabled={!sequence.length}>{t.undo}</button><button onClick={()=>setSequence([])} disabled={!sequence.length}>{t.clear}</button><button className="quest-check" data-puzzle-check="" onClick={checkPuzzle} disabled={sequence.length!==info.steps.length}>{t.check}</button></div>
        </div>}
        <div className="quest-checklist">
          <div><span>{t.modules}</span><strong>{state.collected.length===lv.tokens.length?t.completed:`${state.collected.length}/${lv.tokens.length}`}</strong></div>
          <div><span>{t.power}</span><strong>{state.powered.length===lv.switches.length?t.completed:`${state.powered.length}/${lv.switches.length}`}</strong></div>
          <div><span>{t.puzzle}</span><strong>{state.solved?t.completed:readyForPuzzle(state)?t.available:t.locked}</strong></div>
          <div><span>{t.errors}</span><bdi>{state.mistakes}</bdi></div>
        </div>
        <a className="quest-project-link" href={pagePath(lang,lv.id)}>{info.link}<span aria-hidden="true">{lang==="ar"?"←":"→"}</span></a>
      </aside>
    </div>
    <div className="quest-under"><p id="quest-instructions">{t.help} <span>{storageOK?t.saved:t.savedError}</span></p>{confirmReset?<div className="quest-reset"><span>{t.confirm}</span><button onClick={restart}>{t.yes}</button><button onClick={()=>setConfirmReset(false)}>{t.no}</button></div>:<button className="quest-reset-button" onClick={()=>setConfirmReset(true)}>{t.reset}</button>}</div>
    <div className="quest-projects"><h2>{t.skip}</h2><p>{lang==="ar"?"لا تحتاج إنهاء اللعبة لزيارة أعمالي؛ جرّب المشاريع أو اقرأ عن الخبرة وطريقة العمل.":"You never have to finish the game to browse my work. Open any project, my experience, or the interface lab directly."}</p><div>
      {levels.map(l=><a href={pagePath(lang,l.id)} key={l.id}><strong>{projects[l.id][lang].name}</strong><span>{t.visit} {lang==="ar"?"←":"→"}</span></a>)}
      <a href={pagePath(lang,"experience")}><strong>{lang==="ar"?"الخبرة والدراسة":"Experience & education"}</strong><span>{lang==="ar"?"اقرأ المزيد ←":"Read more →"}</span></a>
      <a href={pagePath(lang,"process")}><strong>{lang==="ar"?"مختبر الواجهات":"Interface lab"}</strong><span>{lang==="ar"?"جرّب الواجهة ←":"Try the interface →"}</span></a>
    </div></div>
  </section>
}
