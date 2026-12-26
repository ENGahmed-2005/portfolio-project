from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(out/name).write_bytes(base64.b64decode(d['data']));c.detach()
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000)
 stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);expect(cv).to_have_attribute('data-player-z','89.00')
 stage.focus();page.keyboard.down('w')
 try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ<67.7",timeout=90000)
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);stage.focus();page.keyboard.down('d')
 try:expect(cv).to_have_attribute('data-near-building-door','building-15',timeout=60000)
 finally:page.keyboard.up('d')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);x,z=cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z');prog=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','building-15',timeout=30000);expect(cv).to_have_attribute('data-interior-decor','home-sand');expect(cv).to_have_attribute('data-camera-mode','interior',timeout=30000);page.wait_for_timeout(450);shot(page,'home-15-sand.png')
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');expect(cv).to_have_attribute('data-interior-decor','');expect(cv).to_have_attribute('data-player-x',x);expect(cv).to_have_attribute('data-player-z',z)
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==prog;assert not errs,errs;assert not any('/models/' in u for u in req),req
 print('Actual second ordinary home 15 sand decor and exact exit; no model traffic/progress',flush=True);b.close()
