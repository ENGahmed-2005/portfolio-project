from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def state(cv):
 return cv.evaluate("(e)=>({id:e.dataset.hostMotionId,phase:+e.dataset.hostMotionPhase,y:+e.dataset.hostMotionY,yaw:+e.dataset.hostMotionYaw,visible:+e.dataset.hostVisible,animated:+e.dataset.hostAnimated,triangles:+e.dataset.hostTriangles,x:+e.dataset.playerX,z:+e.dataset.playerZ})")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 metrics={}
 for width,height,lang,reduced in [(1366,900,'ar','no-preference'),(390,844,'en','reduce')]:
  page=b.new_page(viewport={'width':width,'height':height},device_scale_factor=1,reduced_motion=reduced,has_touch=width<500,is_mobile=width<500)
  req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded')
  page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-host-count','6');expect(cv).to_have_attribute('data-host-motion-id','wave')
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.get_by_role('button',name='انتقال سريع إلى مدرسة خطوة' if lang=='ar' else 'Quick visit Khotwa school',exact=True).click();expect(cv).to_have_attribute('data-host-motion-id','nabta',timeout=90000);expect(cv).to_have_attribute('data-player-x','7.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','29.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  stage.scroll_into_view_if_needed();page.wait_for_timeout(300);a=state(cv);shot(page,f'{lang}-nabta-pose-a.png')
  samples=[a]
  for _ in range(7):page.wait_for_timeout(290);samples.append(state(cv))
  bb=samples[-1];shot(page,f'{lang}-nabta-pose-b.png')
  assert (a['x'],a['z'])==(bb['x'],bb['z'])==(7,29),(a,bb)
  if reduced=='no-preference':
   assert bb['phase']>a['phase'] and max(p['y'] for p in samples)-min(p['y'] for p in samples)>.045,samples
   assert abs(bb['yaw'])<abs(a['yaw']) or abs(bb['yaw'])<.15,(a,bb)
   assert bb['animated']>=1
  else:assert a['phase']==bb['phase']==0 and a['y']==bb['y']==0 and a['animated']==bb['animated']==0,(a,bb)
  # Native conversation genuinely pauses world and docent pose.
  if width>500:stage.focus();page.keyboard.press('t')
  else:page.locator('.host-talk').tap()
  expect(page.locator('.host-chat')).to_be_visible();expect(cv).to_have_attribute('data-simulation-paused','true')
  frozen=state(cv);page.wait_for_timeout(1100);assert state(cv)['phase']==frozen['phase'] and state(cv)['y']==frozen['y']
  page.keyboard.press('Escape');expect(cv).to_have_attribute('data-simulation-paused','false')
  if width>500:
   page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');page.wait_for_timeout(300)
   freeze=state(cv);page.wait_for_timeout(1100);assert state(cv)['phase']==freeze['phase']
   page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
  assert not any('/models/' in u or '/api/' in u for u in req);assert not err,err
  metrics[lang]={'a':a,'b':bb,'paused':frozen,'hoverRange':[min(p['y'] for p in samples),max(p['y'] for p in samples)]};print(width,lang,a,bb,'native paused pose unchanged',flush=True);page.close()
 (OUT/'host-motion.json').write_text(json.dumps(metrics,indent=2));b.close()
