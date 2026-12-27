from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=True
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):return cv.evaluate("e=>({x:e.dataset.playerX,z:e.dataset.playerZ,ground:e.dataset.groundY,travel:e.dataset.travelDistance,epoch:e.dataset.travelEpoch,triangles:e.dataset.triangles,calls:e.dataset.drawCalls,trees:e.dataset.hillTrees,cards:e.dataset.hillLeafCards,detail:e.dataset.hillDetail})")
def move(page,board,key,condition):
 board.focus();page.keyboard.down('Shift');page.keyboard.down(key)
 try:page.wait_for_function(condition,timeout=90000)
 finally:page.keyboard.up(key);page.keyboard.up('Shift')
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']));c.detach()
def photo(page,cv,name):
 before=int(cv.get_attribute('data-render-count') or 0);page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 for axis,value in [('yaw','-24'),('distance','14'),('height','5'),('fov','65')]:page.locator('[data-photo-axis="'+axis+'"]').fill(value,timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw','-24',timeout=60000);expect(cv).to_have_attribute('data-photo-fov','65',timeout=60000);expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=60000)
 page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=60000)
 page.wait_for_timeout(500);cv.scroll_into_view_if_needed(timeout=90000);shot(page,name)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=90000)
 board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=120000)
 expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
 if FINAL:
  expect(cv).to_have_attribute('data-skyline-buildings','138',timeout=90000)
  expect(cv).to_have_attribute('data-skyline-batches','1',timeout=90000)
  assert 138*12<=int(cv.get_attribute('data-skyline-triangles'))<=138*48
  expect(cv).to_have_attribute('data-hill-detail','soil-normal-leaf-sprays',timeout=90000)
 page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','50.00',timeout=90000)
 move(page,board,'ArrowDown',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)<=47.5")
 move(page,board,'ArrowLeft',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<=-104.4")
 move(page,board,'ArrowUp',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)>=62.8")
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=60000)
 hd=state(cv);assert 62.8<=float(hd['x'])<65.7 and -107.5<float(hd['z'])<-103 and float(hd['ground'])>3,hd
 progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");photo(page,cv,'hill-hd')
 report={'hd':hd}
 if FINAL:
  before=int(cv.get_attribute('data-render-count') or 0)
  page.locator('[data-city-quality-toggle="hd"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','lite',timeout=90000);expect(cv).to_have_attribute('data-hill-detail','flat-grain-clusters',timeout=90000)
  page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=60000)
  lite=state(cv);photo(page,cv,'hill-lite')
  for key in ['x','z','ground','travel','epoch']:assert lite[key]==hd[key],(hd,lite)
  page.locator('[data-city-quality-toggle="lite"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=90000)
  page.locator('[data-city-quality-toggle="balanced"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','hd',timeout=90000);expect(cv).to_have_attribute('data-hill-detail','soil-normal-leaf-sprays',timeout=90000)
  assert not any('/models/' in u and 'hill' in u.lower() for u in req),req
  report['lite']=lite
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress and not errs,errs
 print('PASS actual horizon rendering, graded-road movement and quality position',report,flush=True);page.close()
 if FINAL:
  page=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce',has_touch=True,is_mobile=True);r=[];page.on('request',lambda q:r.append(q.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=90000)
  expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000)
  expect(page.locator('canvas[data-city-canvas]')).to_have_attribute('data-hill-detail','flat-grain-clusters',timeout=90000)
  expect(page.locator('canvas[data-city-canvas]')).to_have_attribute('data-skyline-buildings','138',timeout=90000)
  assert not any('/models/' in u for u in r),r;print('PASS fresh mobile Lite zero model requests',flush=True);page.close()
 (OUT/'skyline-detail.json').write_text(json.dumps(report,indent=2));b.close()
