from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
deferred=os.environ.get('CITY_EXPECT_DEFERRED','1')=='1'
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def capture(page,name):
 c=page.context.new_cdp_session(page);s=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(out/name).write_bytes(base64.b64decode(s['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  page.locator('[data-scenery="harborwalk"]').click();expect(stage).to_be_focused();page.keyboard.down('d')
  try:expect(cv).to_have_attribute('data-near-building-door','building-89',timeout=60000)
  finally:page.keyboard.up('d')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);before=[cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')")]
  page.evaluate("""()=>{const stage=document.querySelector('.city-stage'),canvas=stage.querySelector('canvas[data-city-canvas]');window.entryTrace=[];window.entryEvents=[];let start=0;
  window.addEventListener('keydown',e=>{if(e.code==='KeyB'){start=performance.now();window.entryTrace.push({name:'key_capture',time:start})}},true);
  window.addEventListener('keydown',e=>{if(e.code==='KeyB')window.entryTrace.push({name:'key_bubble',time:performance.now(),duration:performance.now()-start})});
  new MutationObserver(()=>{const loading=stage.dataset.cityInteriorLoading,room=canvas.dataset.interiorId;if(loading==='yes'&&!window.entryTrace.some(x=>x.name==='loading'))window.entryTrace.push({name:'loading',time:performance.now(),room,paused:canvas.dataset.simulationPaused});if(room==='building-89'&&!window.entryTrace.some(x=>x.name==='room'))window.entryTrace.push({name:'room',time:performance.now()})}).observe(stage,{attributes:true,subtree:true,childList:true});
  try{window.entryObserver=new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.name==='keydown')window.entryEvents.push({duration:e.duration,processing:e.processingEnd-e.processingStart})});window.entryObserver.observe({type:'event',buffered:false,durationThreshold:16})}catch{}
  }""")
  stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','building-89',timeout=30000)
  if deferred:expect(stage).to_have_attribute('data-city-interior-loading','no');expect(cv).to_have_attribute('data-simulation-paused','false')
  expect(cv).to_have_attribute('data-camera-mode','interior',timeout=30000)
  trace=page.evaluate('window.entryTrace');print(tier,trace,flush=True)
  names=[x['name'] for x in trace];assert 'room' in names and 'key_bubble' in names
  if deferred:
   assert 'loading' in names and names.index('loading')<names.index('room');assert next(x for x in trace if x['name']=='loading')['room']=='';assert next(x for x in trace if x['name']=='loading')['paused']=='true'
   assert next(x for x in trace if x['name']=='key_bubble')['duration']<200,trace
  page.wait_for_timeout(300);capture(page,tier+'-entered-room.png');stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');assert [cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')")]==before
  assert not errors,errors;report[tier]={'trace':trace,'eventTimings':page.evaluate('window.entryEvents')};page.close()
 b.close();(out/'interior-transition-timing.json').write_text(json.dumps(report,indent=2))
