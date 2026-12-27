from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
ONLY_LITE_BLOCKED=os.environ.get("CITY_LITE_BLOCKED_ONLY")=="1"
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']));c.detach()
def setup(b,mode,blocked=False):
 page=b.new_page(viewport={'width':1000,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 if blocked:page.route('**/models/environment/olive-tree.glb',lambda r:r.abort())
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+mode+'"]').click()
 cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000)
 expect(cv).to_have_attribute('data-quality-tier',mode,timeout=120000)
 expect(cv).to_have_attribute('data-plaza-linen','local-weave',timeout=30000)
 assert int(cv.get_attribute('data-plaza-shrub-cards')) in (70,98)
 assert int(cv.get_attribute('data-plaza-sail-triangles'))==432
 assert 6000<int(cv.get_attribute('data-plaza-triangles'))<18000

 before=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-scenery="plaza"]').click();expect(cv).to_have_attribute('data-player-x','-94.10',timeout=60000)
 page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=60000)
 return page,cv,req,errs
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 if not ONLY_LITE_BLOCKED:
  page,cv,req,errs=setup(b,'hd')
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  pos=cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch]")
  assert int(cv.get_attribute('data-plaza-olive-triangles'))>100 and int(cv.get_attribute('data-plaza-olive-cards'))>0
  expect(cv).to_have_attribute('data-plaza-olive','licensed-hd',timeout=120000)
  before=int(cv.get_attribute('data-render-count') or 0);page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=60000)
  shot(page,'plaza-hd')
  page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-quality-tier','lite',timeout=60000);expect(cv).to_have_attribute('data-plaza-olive','local-organic',timeout=60000)
  shot(page,'plaza-lite-after-hd')
  assert pos==cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch]");assert progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')");assert not errs,errs
  print('PASS HD licensed olive, Lite restoration, no movement or progress change',flush=True);page.close()
 page,cv,req,errs=setup(b,'lite')
 expect(cv).to_have_attribute('data-plaza-olive','local-organic');assert not any('/models/' in u for u in req),req;assert not errs,errs;shot(page,'plaza-fresh-lite');print('PASS fresh Lite, no model network',flush=True)
 # setup already waits for the scenic jump to render. Reduced-motion idle intentionally stops rendering.
 before=int(cv.get_attribute('data-render-count') or 0)
 prev=int(cv.get_attribute('data-visibility-refreshes'));start=float(cv.get_attribute('data-player-z'))
 page.locator('.city-stage').focus();page.keyboard.down('w')
 try:
  page.wait_for_function("([z,n,r])=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return +d.playerZ>z+2&&+d.visibilityRefreshes>n&&+d.renderCount>r}",arg=[start,prev,before],timeout=30000)
 finally:page.keyboard.up('w')
 assert not errs,errs;shot(page,'plaza-lite-walk');print('PASS physical plaza walk, settled tile refresh',flush=True);page.close()
 page,cv,req,errs=setup(b,'hd',True)
 expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
 expect(cv).to_have_attribute('data-plaza-olive','local-organic');assert not errs,errs;shot(page,'plaza-blocked-olive')
 print('PASS blocked licensed olive falls back to local organic tree',flush=True);b.close()
