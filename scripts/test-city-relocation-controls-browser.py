from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def ready(cv,x,z):
 expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000)
 expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
def openworld(page):
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000)
 stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=stage.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-camera-confirmed','true',timeout=90000);return stage,cv
def find(page,name):return page.get_by_role('button',name='انتقال سريع إلى '+name)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
 stage,cv=openworld(page);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 # Two actual UI activations in the same event turn. No scene/internal setters.
 page.evaluate("""()=>{const buttons=[...document.querySelectorAll('button')],a=buttons.find(b=>b.getAttribute('aria-label')==='انتقال سريع إلى مطعم MenuPilot'),z=document.querySelector('[data-scenery="market"]');if(!a||!z)throw Error('UI targets missing');const cv=document.querySelector('canvas[data-city-canvas]'),rows=[];const obs=new MutationObserver(()=>rows.push([cv.dataset.playerX,cv.dataset.playerZ]));obs.observe(cv,{attributes:true,attributeFilter:['data-player-x','data-player-z']});window.__rapid={rows,obs};a.click();z.click()}""")
 ready(cv,'-84.23','38.85')
 assert ['8.00','0.00'] not in page.evaluate('window.__rapid.rows'),page.evaluate('window.__rapid.rows')
 find(page,'مطعم MenuPilot').click(timeout=90000);ready(cv,'8.00','0.00')
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','menupilot',timeout=90000)
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','',timeout=90000)
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000)
 assert progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 stage.focus();before=float(cv.get_attribute('data-travel-distance'));page.keyboard.down('a')
 try:page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.travelDistance>n+1",arg=before,timeout=90000)
 finally:page.keyboard.up('a')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000)
 page.get_by_role('button',name='العودة للبداية ↺').click(timeout=90000);ready(cv,'0.00','89.00');shot(page,'reset-ready.png')
 assert not errs and not any('/models/' in u for u in req),(errs,req);page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');errs=[];mobile.on('pageerror',lambda e:errs.append(str(e)))
 stage,cv=openworld(mobile);sc=mobile.locator('[data-scenery="market"]');sc.tap(timeout=90000)
 # If still pending the real overlay is visible and centered in the stage.
 if cv.locator('..').get_attribute('data-city-relocating')=='true':
  status=mobile.locator('.city-relocation-status');expect(status).to_be_visible(timeout=90000)
  shot(mobile,'mobile-relocating.png')
 ready(cv,'-84.23','38.85');shot(mobile,'mobile-relocated.png');assert not errs,errs
 mobile.close();b.close();print('PASS actual rapid consecutive UI travel last wins, room/photo, WASD after ready, reset, mobile touch relocation',flush=True)
