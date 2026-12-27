from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True);FINAL=os.environ.get('CITY_URBAN_BATCH_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def frame(page,cv,n):
 page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=n,timeout=150000)
def read(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {tier:d.qualityTier,x:+d.playerX,z:+d.playerZ,travel:+d.travelDistance,epoch:d.travelEpoch,urbanTriangles:+d.urbanTriangles,urbanDrawCalls:+d.urbanDrawCalls,urbanVisibleTriangles:d.urbanVisibleTriangles==null?null:+d.urbanVisibleTriangles,urbanVisibleBatches:d.urbanVisibleBatches==null?null:+d.urbanVisibleBatches,urbanMaterialBatches:d.urbanMaterialBatches==null?null:+d.urbanMaterialBatches,triangles:+d.triangles,drawCalls:+d.drawCalls,renderCount:+d.renderCount,renderMs:+d.renderMs}}""")
def photo(page,cv,name):
 n=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=120000);frame(page,cv,n)
 cv.scroll_into_view_if_needed(timeout=120000);shot(page,name);r=read(cv)
 page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=120000);return r
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=120000);expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':
   for k,v in [('data-pbr-materials','4'),('data-real-avatar-model','ready'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(k,v,timeout=150000)
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  for stop,x,z in [('commons','53.00','-56.00'),('market','-84.23','38.85')]:
   n=read(cv)['renderCount'];page.locator('[data-scenery="'+stop+'"]').click(timeout=120000);expect(cv).to_have_attribute('data-player-x',x,timeout=150000);expect(cv).to_have_attribute('data-player-z',z,timeout=150000);frame(page,cv,n)
   r=photo(page,cv,tier+'-'+stop);assert [round(r['x'],2),round(r['z'],2)]==[float(x),float(z)]
   if FINAL:assert r['urbanMaterialBatches']<=5 and 0<r['urbanVisibleTriangles']<r['urbanTriangles']*.85 and 0<r['urbanVisibleBatches']<r['urbanDrawCalls'],r
   else:assert r['urbanDrawCalls']==5
   report[tier+'-'+stop]=r
  top=page.get_by_role('button',name='منظر جوي من الأعلى')
  if not top.is_visible():page.locator('[data-city-tools-toggle]').click(timeout=120000)
  n=read(cv)['renderCount'];top.click(timeout=120000);expect(top).to_have_attribute('aria-pressed','true',timeout=120000);frame(page,cv,n);r=read(cv);report[tier+'-aerial']=r;shot(page,tier+'-aerial')
  if FINAL:assert r['urbanVisibleTriangles']==0 and r['urbanVisibleBatches']==0,r
  n=read(cv)['renderCount'];top.click(timeout=120000);expect(top).to_have_attribute('aria-pressed','false',timeout=120000);frame(page,cv,n)
  if FINAL:assert read(cv)['urbanVisibleTriangles']>0
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  page.close()
 (OUT/'urban-batches.json').write_text(json.dumps(report,indent=2));print('PASS actual urban batches/overview final='+str(FINAL),report,flush=True);b.close()
