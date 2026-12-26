from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def next_frame(page,prior):
 page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=prior,timeout=60000)
 page.wait_for_timeout(350)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
  page.add_init_script("""(()=>{const original=CanvasRenderingContext2D.prototype.fillText;window.__amkCanvasText=[];CanvasRenderingContext2D.prototype.fillText=function(t,...a){if(typeof t==='string'&&window.__amkCanvasText.length<3000)window.__amkCanvasText.push(t);return original.call(this,t,...a)}})()""")
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  texts=page.evaluate('window.__amkCanvasText');required=['AMK · PERN ACADEMY','REST · AUTH · CRUD  /  LAB','PostgreSQL','Express.js','React','Node.js','أكاديمية المهارات'];assert all(v in texts for v in required),[v for v in required if v not in texts]
  prior=int(cv.get_attribute('data-render-count'));page.locator('.city-destination:has([data-city-guide="skills"]) > button:first-child').click();expect(cv).to_have_attribute('data-player-x','49.00');expect(cv).to_have_attribute('data-academy-visible','yes');next_frame(page,prior);shot(page,tier+'-academy-pern.png')
  before=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"));prior=int(cv.get_attribute('data-render-count'));stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','skills');expect(cv).to_have_attribute('data-camera-mode','interior');assert 'PERN / DEVELOPMENT' in page.evaluate('window.__amkCanvasText');next_frame(page,prior);shot(page,tier+'-pern-interior.png')
  stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');assert before==(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"))
  stage.focus();page.keyboard.press('e');lab=page.locator('.auth-lab');expect(lab).to_be_visible(timeout=60000);page.keyboard.press('Escape');expect(lab).to_have_count(0);assert not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in requests),requests
  report[tier]={'drawn':required+['PERN / DEVELOPMENT'],'triangles':cv.get_attribute('data-academy-triangles')};print(tier,'actual façade, interior PERN text and existing lab passed',flush=True);page.close()
 (OUT/'pern-sign.json').write_text(json.dumps(report,ensure_ascii=False));b.close()
