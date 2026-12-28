from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,math,base64,statistics
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
INIT="""(()=>{
 window.__audit={active:false,pending:new Map(),dispatch:[],events:[],long:[],writesDuringKey:0,audioDuringKey:0};
 const a=window.__audit;
 addEventListener('keydown',e=>{if(!a.active||!e.isTrusted)return; a.pending.set(e,{ts:performance.now(),key:e.key,target:e.target?.matches?.('.quest-board')?'quest-board':e.target?.matches?.('.city-stage')?'city-stage':'other'});},true);
 addEventListener('keydown',e=>{const old=a.pending.get(e);if(!old)return;a.dispatch.push({...old,ms:performance.now()-old.ts});a.pending.delete(e);});
 try{new PerformanceObserver(l=>{if(a.active)for(const e of l.getEntries())if(e.name==='keydown')a.events.push({duration:e.duration,input:e.processingStart-e.startTime,processing:e.processingEnd-e.processingStart,key:e.target?.matches?.('.quest-board')?'quest-board':e.target?.matches?.('.city-stage')?'city-stage':'other'})}).observe({type:'event',durationThreshold:16,buffered:false})}catch{}
 try{new PerformanceObserver(l=>{if(a.active)for(const e of l.getEntries())a.long.push({start:e.startTime,duration:e.duration})}).observe({type:'longtask',buffered:false})}catch{}
 const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(a.active&&a.pending.size)a.writesDuringKey++;return set.call(this,k,v)};
 if(window.AudioContext){const Old=window.AudioContext;window.AudioContext=new Proxy(Old,{construct(t,args,newt){if(a.active&&a.pending.size)a.audioDuringKey++;return Reflect.construct(t,args,newt)}})}
})()"""
def stats(v):
 v=sorted(v);return {'n':len(v),'p50':v[round((len(v)-1)*.5)] if v else None,'p95':v[round((len(v)-1)*.95)] if v else None,'max':max(v) if v else None}
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def run_keys(page,board,keys):
 board.focus();page.evaluate("window.__audit.active=true")
 for k in keys:page.keyboard.press(k);page.wait_for_timeout(65)
 page.wait_for_timeout(1500)
 a=page.evaluate("()=>{const {dispatch,events,long,writesDuringKey,audioDuringKey}=window.__audit;window.__audit.active=false;return {dispatch,events,long,writesDuringKey,audioDuringKey}}")
 assert len(a['dispatch'])==len(keys),(len(a['dispatch']),len(keys))
 assert a['writesDuringKey']==0 and a['audioDuringKey']==0,a
 assert max(x['ms'] for x in a['dispatch'])<200,a['dispatch']
 assert all(x['processing']<200 for x in a['events']),a['events']
 a['summary']={'actualKeyCount':len(keys),'dispatch':stats([x['ms'] for x in a['dispatch']]),'eventTimingThreshold16':len(a['events']),'eventProcessing':stats([x['processing'] for x in a['events']]),'eventDuration':stats([x['duration'] for x in a['events']]),'eventInputDelay':stats([x['input'] for x in a['events']]),'eventPresentation':stats([x['duration']-x['input']-x['processing'] for x in a['events']]),'longTasks':stats([x['duration'] for x in a['long']]),'writesDuringKey':a['writesDuringKey'],'audioDuringKey':a['audioDuringKey']}
 return a
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for view in ['3d','2d']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');page.add_init_script(INIT);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/quest/',wait_until='domcontentloaded');board=page.locator('[data-quest-board]');expect(board).to_have_attribute('aria-label','Design studio');expect(page.locator('.quest-3d')).to_have_attribute('data-3d-ready','true',timeout=90000);expect(page.locator('[data-direction="up"]')).to_be_enabled(timeout=90000)
  viewport=page.locator('.quest-3d-viewport')
  ready=viewport.evaluate('e=>({...e.dataset})')
  assert ready.get('questFrameState')=='ready'
  assert int(ready.get('questSubmittedFrames',0))>=1
  if ready.get('questGpuGuard')!='none':assert int(ready.get('questConfirmedFrames',0))>=1
  if view=='2d':page.locator('[data-view-toggle]').click(timeout=90000)
  initial=board.get_attribute('data-position');keys=['w','s','d','a']*10
  a=run_keys(page,board,keys);expect(board).to_have_attribute('data-position',initial);expect(page.locator('[data-quest-moves]')).to_have_text(str(len(keys)))
  assert not errors,errors;a['summary']['target']=board.get_attribute('aria-label');a['summary']['ready']=ready
  if view=='3d':
   final=viewport.evaluate('e=>({...e.dataset})');a['summary']['finalGpu']=final
   if final.get('questGpuGuard')=='software':
    assert int(final['questSubmittedFrames'])-int(final['questConfirmedFrames']) in [0,1]
    assert int(final['questConfirmedFrames'])>int(ready['questConfirmedFrames'])
  report['quest-'+view]=a;print('quest',view,a['summary'],flush=True);shot(page,'quest-'+view+'.png');page.close()
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');page.add_init_script(INIT);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(BASE+'/explore/',wait_until='domcontentloaded');assert page.locator('[data-quest-board]').count()==0
  board=page.locator('.city-stage');cv=board.locator('canvas[data-city-canvas]');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':
   expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
   if page.locator('[data-city-quality-advice-keep]').is_visible():page.locator('[data-city-quality-advice-keep]').click()
  page.locator('.city-destination:has([data-city-guide="process"]) > button:first-child').click(timeout=90000)
  expect(cv).to_have_attribute('data-player-x','-8.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-33.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(board).to_be_focused(timeout=90000)
  # Wait to avoid benchmark timing including asynchronous fast travel.
  page.wait_for_timeout(750);before=cv.evaluate('c=>({x:c.dataset.playerX,z:c.dataset.playerZ,epoch:c.dataset.travelEpoch})')
  keys=['w','s','a','d','q','r']*6;a=run_keys(page,board,keys);after=cv.evaluate('c=>({x:c.dataset.playerX,z:c.dataset.playerZ,epoch:c.dataset.travelEpoch})');assert after['epoch']==before['epoch']
  assert not errors,errors;a['summary']['before']=before;a['summary']['after']=after;report['city-'+tier]=a;print('explore',tier,a['summary'],flush=True);shot(page,'explore-'+tier+'.png');page.close()
 b.close()
(OUT/'interaction-audit.json').write_text(json.dumps(report,indent=2))
