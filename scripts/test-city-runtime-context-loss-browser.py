"""One disposable browser context; simulate actual runtime GPU context loss."""
from playwright.sync_api import sync_playwright,expect,TimeoutError
from pathlib import Path
import ast,os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
src=Path('scripts/test-city-spatial-audio-browser.py').read_text()
PROBE=next(ast.literal_eval(n.value) for n in ast.parse(src).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='PROBE' for t in n.targets))
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def audio(page):return page.evaluate("window.__citySoundProbe.read()")
def scene_progress(page):return page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}')")
def checkpoint(page):return page.evaluate("localStorage.getItem('amk-city-checkpoint-v1')")
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1000,'height':900},device_scale_factor=1,reduced_motion='reduce')
 page.add_init_script(PROBE);errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=90000)
 stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]')
 expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
 page.wait_for_function("()=>{const a=window.__citySoundProbe.read();return a.contexts===1&&a.states[0]==='running'&&a.targets.g0===.52}",timeout=90000)
 # Actually earn a fresh fictional chip and then open the current station.
 stage.focus();page.keyboard.down('w')
 try:page.wait_for_function("()=>JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').collected?.includes('f13')",timeout=90000)
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=60000)
 page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot').click(timeout=90000)
 expect(cv).to_have_attribute('data-player-x','8.00',timeout=60000);stage.focus();page.keyboard.press('e')
 expect(page.locator('.city-detail')).to_be_visible(timeout=60000)
 page.wait_for_function("()=>localStorage.getItem('amk-city-checkpoint-v1')==='menupilot'&&JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').visited?.includes('menupilot')",timeout=60000)
 page.get_by_role('button',name='أغلق المحطة').click(timeout=90000)
 expect(page.locator('.city-detail')).to_have_count(0,timeout=60000)
 saved=scene_progress(page);station=checkpoint(page);assert 'f13' in saved['collected'] and station=='menupilot'
 # While genuinely walking, lose context rather than merely hiding canvas.
 stage.focus();page.keyboard.down('d')
 try:
  page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerSpeed>1&&window.__citySoundProbe.read().targets.g6>.4",timeout=60000)
  initial_audio=audio(page)
  # Keep the exact last committed progress if the short physical walk picked another item.
  saved=scene_progress(page)
  before=cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.playerSpeed]")
  supported=cv.evaluate("""c=>{const gl=c.getContext('webgl2')||c.getContext('webgl');const e=gl?.getExtension('WEBGL_lose_context');if(!e)return false;window.__forcedLoss=0;c.addEventListener('webglcontextlost',()=>window.__forcedLoss++);e.loseContext();return true;}""")
  if not supported:
   print('SKIP WebGL context loss extension unavailable in this browser',flush=True);b.close();raise SystemExit(2)
  page.wait_for_function("()=>window.__forcedLoss===1",timeout=60000)
  expect(stage).to_have_attribute('data-city-mode','map',timeout=90000);expect(cv).to_have_count(0,timeout=60000)
 finally:page.keyboard.up('d')
 assert scene_progress(page)==saved and checkpoint(page)==station
 # Observe stale movement/ambient audio after map. A suspended context or
 # zero master is inaudible, but persistent nonzero movement targets are noted.
 page.wait_for_timeout(900)
 a=audio(page);clean=all(a['targets'].get(k,0)==0 for k in ['g4','g6','g16'])
 muted_or_suspended=a['targets'].get('g0')==0 or a['states'][0]!='running'
 focus=page.evaluate("()=>({tag:document.activeElement?.tagName,cls:document.activeElement?.className||'',inside:!!document.activeElement?.closest('.city-fallback')})")
 tabs=[]
 for _ in range(20):
  page.keyboard.press('Tab')
  item=page.evaluate("()=>({tag:document.activeElement?.tagName,txt:document.activeElement?.textContent?.trim().slice(0,80),inside:!!document.activeElement?.closest('.city-fallback')})")
  tabs.append(item)
  if item['inside']:break
 fallback=page.locator('.city-fallback');expect(fallback).to_be_visible()
 assert clean,(a,initial_audio)
 assert focus['inside'] and focus['tag']=='H2',focus
 assert any(t['inside'] for t in tabs),tabs
 assert 'توقّف العرض ثلاثي الأبعاد أثناء الاستكشاف' in fallback.inner_text(),fallback.inner_text()
 assert not errors,errors
 direct=fallback.get_by_role('link',name='تصفّح الأعمال');assert 'profile/#work' in (direct.get_attribute('href') or '')
 shot(page,'context-loss-map')
 print('ACTUAL context loss',{'positionBefore':before,'audioBefore':initial_audio['targets'],'audioAfter':a['targets'],'audioState':a['states'],'movementTargetsClean':clean,'mutedOrSuspended':muted_or_suspended,'initialFocus':focus,'tabReachable':any(t['inside'] for t in tabs)},flush=True)
 # Deliberately re-enter at the saved station; not an exact position restore.
 retry=page.locator('[data-city-retry-3d]');retry.focus();page.keyboard.press('Enter')
 expect(stage).to_have_attribute('data-city-mode','ready',timeout=60000)
 resume=page.locator('[data-city-resume-checkpoint]');expect(resume).to_be_visible(timeout=60000);resume.check(timeout=90000)
 offset=len(req)
 page.locator('[data-city-start="lite"]').click(timeout=90000);expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
 cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-quality-tier','lite',timeout=60000)
 expect(cv).to_have_attribute('data-player-x','8.00',timeout=60000);expect(cv).to_have_attribute('data-player-z','0.00',timeout=60000)
 assert scene_progress(page)==saved and checkpoint(page)==station
 assert not errors,errors
 assert not any('/models/' in u for u in req[offset:]),req[offset:]
 shot(page,'explicit-lite-resume')
 result={'preserved':saved,'checkpoint':station,'positionBeforeLoss':before,'audioAfter':a,'movementClean':clean,'mutedOrSuspended':muted_or_suspended,'focus':focus,'tabReachable':any(t['inside'] for t in tabs),'tabs':tabs,'jsErrors':errors,'restoredLiteStation':['8.00','0.00']}
 print('PASS actual progress and explicit Lite station resume, no new model downloads',flush=True)
 # Second local interruption while the photo controls are open. No photo is
 # asserted saved unless a real capture succeeded; this only checks cleanup.
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 supported_photo=cv.evaluate("""c=>{const gl=c.getContext('webgl2')||c.getContext('webgl');const e=gl?.getExtension('WEBGL_lose_context');if(!e)return false;window.__forcedPhotoLoss=0;c.addEventListener('webglcontextlost',()=>window.__forcedPhotoLoss++);e.loseContext();return true;}""")
 if supported_photo:
  page.wait_for_function("()=>window.__forcedPhotoLoss===1",timeout=60000)
  expect(stage).to_have_attribute('data-city-mode','map',timeout=90000);expect(cv).to_have_count(0,timeout=60000)
  expect(stage).to_have_attribute('data-city-photo','no',timeout=60000)
  expect(page.locator('[data-photo-capture]')).to_have_count(0,timeout=60000)
  assert scene_progress(page)==saved and checkpoint(page)==station and not errors,errors
  result['photoInterruptionClosed']=True;shot(page,'photo-context-loss-map')
  print('PASS actual photo-open context loss clears camera controls and keeps saved progress',flush=True)
 else:result['photoInterruptionClosed']='extension unavailable'
 (OUT/'context-loss.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));b.close()
