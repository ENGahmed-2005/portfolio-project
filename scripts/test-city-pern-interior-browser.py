from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def wait_frame(page,n):
 page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=n,timeout=60000);page.wait_for_timeout(350)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.add_init_script("""(()=>{const orig=CanvasRenderingContext2D.prototype.fillText;window.__pernText=[];CanvasRenderingContext2D.prototype.fillText=function(t,...a){if(typeof t==='string'&&window.__pernText.length<3000)window.__pernText.push(t);return orig.call(this,t,...a)}})()""")
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  page.locator('.city-destination:has([data-city-guide="skills"]) > button:first-child').click();expect(cv).to_have_attribute('data-player-x','49.00');before=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"));prior=int(cv.get_attribute('data-render-count'));stage.focus();page.keyboard.press('b')
  expect(cv).to_have_attribute('data-interior-id','skills');expect(cv).to_have_attribute('data-camera-mode','interior');wait_frame(page,prior)
  required=['REACT UI','GET /products','Render JSON','EXPRESS / NODE','200 OK','Return JSON','POSTGRESQL','SELECT id, name','FROM products','FICTIONAL LAB','PERN STACK','WEB · API · DATA','REACT  ·  EXPRESS / NODE  ·  POSTGRESQL'];texts=page.evaluate('window.__pernText');assert all(v in texts for v in required),[v for v in required if v not in texts]
  shot(page,tier+'-pern-lab-room.png')
  prior=int(cv.get_attribute('data-render-count'));stage.focus();page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=60000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000');wait_frame(page,prior)
  page.locator('[data-city-follow-toggle]').click();page.locator('[data-city-follow-choice="near"]').click();expect(cv).to_have_attribute('data-follow-preset','near');expect(cv).to_have_attribute('data-interior-camera-arm','3.60',timeout=30000);page.wait_for_timeout(350);shot(page,tier+'-pern-desk.png')
  stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');assert before==(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"))
  stage.focus();page.keyboard.press('e');lab=page.locator('.auth-lab');expect(lab).to_be_visible(timeout=60000);page.keyboard.press('Escape');expect(lab).to_have_count(0);assert not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in req),req
  assert not any('/api/' in u for u in req),req
  report[tier]={'drawn':required,'interiorExitExact':True};print(tier,'actual PERN room, three original screen examples and lab',flush=True);page.close()
 (OUT/'pern-interior.json').write_text(json.dumps(report));b.close()
