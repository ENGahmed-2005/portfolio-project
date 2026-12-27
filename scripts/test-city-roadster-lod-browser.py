from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True);FINAL=os.environ.get('CITY_ROADSTER_LOD_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def frame(page,cv,n):page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=n,timeout=150000)
def read(cv):
 return cv.evaluate("""c=>{const d=c.dataset;const lamp=JSON.parse(d.roadsterLights);return {x:+d.playerX,z:+d.playerZ,travel:+d.travelDistance,epoch:d.travelEpoch,carModel:d.carModel,detail:d.carDetail||null,modelTriangles:+d.vehicleTriangles,carRendered:d.carRenderTriangles==null?null:+d.carRenderTriangles,representation:lamp.representation,triangles:+d.triangles,drawCalls:+d.drawCalls,renderCount:+d.renderCount}}""")
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def detail(page,cv,rep):
 page.wait_for_function("(r)=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.roadsterLights).representation===r",arg=rep,timeout=150000)
 if FINAL:expect(cv).to_have_attribute('data-car-detail','detailed' if rep=='hd' else 'local',timeout=150000)
def move(page,board,keys,expr):
 board.focus()
 for k in keys:page.keyboard.down(k)
 try:page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+expr+"}",timeout=180000)
 except Exception:
  print('MOVEMENT TIMEOUT',keys,expr,page.locator('canvas[data-city-canvas]').evaluate("c=>({x:c.dataset.playerX,z:c.dataset.playerZ,speed:c.dataset.playerSpeed,blocked:c.dataset.pathBlocked,heading:c.dataset.playerHeading,render:c.dataset.renderCount})"),flush=True);raise
 finally:
  for k in keys[::-1]:page.keyboard.up(k)
 page.wait_for_function("()=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset.playerSpeed)<.05",timeout=150000)
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=120000);board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=150000);cv=page.locator('canvas[data-city-canvas]')
 for k,v in [('data-pbr-materials','4'),('data-real-avatar-model','ready'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(k,v,timeout=150000)
 detail(page,cv,'hd');saved=progress(page);report={}
 top=page.get_by_role('button',name='منظر جوي من الأعلى')
 if not top.is_visible():page.locator('[data-city-tools-toggle]').click(timeout=120000)
 n=read(cv)['renderCount'];top.click(timeout=120000);expect(top).to_have_attribute('aria-pressed','true',timeout=120000);frame(page,cv,n);detail(page,cv,'local' if FINAL else 'hd')
 report['aerial']=read(cv);board.scroll_into_view_if_needed(timeout=120000);shot(page,'hd-aerial')
 if FINAL:assert report['aerial']['carRendered']<report['aerial']['modelTriangles']*.1
 n=read(cv)['renderCount'];top.click(timeout=120000);expect(top).to_have_attribute('aria-pressed','false',timeout=120000);frame(page,cv,n);detail(page,cv,'hd')
 report['near']=read(cv);print('near and aerial baseline',report,flush=True)
 # The quiet garden has a known unobstructed pedestrian route and a
 # declared car bay 16.5 m east. Unlike the central road, it avoids traffic
 # and collectible pickup. Use Lite for the long physical walk.
 page.locator('[data-scenery="garden"]').click(timeout=120000);expect(cv).to_have_attribute('data-player-x','134.20',timeout=120000);expect(cv).to_have_attribute('data-player-z','155.30',timeout=120000)
 page.locator('[data-city-quality-toggle="hd"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier','lite',timeout=120000);detail(page,cv,'local')
 move(page,board,['a'],"+d.playerX<=119.5");assert 117.8<read(cv)['x']<120.0;print('garden lateral',read(cv),flush=True)
 move(page,board,['w'],"+d.playerZ<=141.0");assert 137.5<read(cv)['z']<141.5;print('garden distant walk',read(cv),flush=True)
 page.locator('[data-city-quality-toggle="lite"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=120000)
 page.locator('[data-city-quality-toggle="balanced"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier','hd',timeout=120000)
 detail(page,cv,'local' if FINAL else 'hd');report['far']=read(cv);assert progress(page)==saved
 if FINAL:assert report['far']['carRendered']<report['far']['modelTriangles']*.1 and report['far']['carModel']=='tesla-roadster'
 n=read(cv)['renderCount'];page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=120000)
 page.locator('button[data-photo-subject="car"]').click(timeout=120000)
 page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return d.photoConfirmed==='true'&&d.photoSubject==='car'}",timeout=150000)
 frame(page,cv,n);detail(page,cv,'hd');report['far-car-photo']=read(cv);cv.scroll_into_view_if_needed(timeout=120000);shot(page,'hd-far-car-photo')
 if FINAL:assert report['far-car-photo']['carRendered']==report['far-car-photo']['modelTriangles']
 assert report['far-car-photo']['x']==report['far']['x'] and report['far-car-photo']['z']==report['far']['z']
 page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=120000);detail(page,cv,'local' if FINAL else 'hd')
 move(page,board,['d'],"+d.playerX>=130.2");detail(page,cv,'hd');report['near-return']=read(cv)
 assert progress(page)==saved and not errs,errs
 assert sum('/models/amk-roadster.glb' in u for u in req)==1,req
 page.close()
 if FINAL:
  lite=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');rq=[];lite.on('request',lambda r:rq.append(r.url));lite.goto(BASE+'/ar/',wait_until='domcontentloaded');lite.locator('[data-city-start="lite"]').tap(timeout=120000);expect(lite.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000)
  lc=lite.locator('canvas[data-city-canvas]');detail(lite,lc,'local');assert not any('/models/' in u for u in rq),rq;lite.close()
 (OUT/'roadster-lod.json').write_text(json.dumps(report,indent=2));print('PASS actual roadster detail final='+str(FINAL),report,flush=True);b.close()
