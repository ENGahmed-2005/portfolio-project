from playwright.sync_api import sync_playwright,expect
from PIL import Image
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):return tuple(cv.get_attribute('data-'+k) for k in ['player-x','player-z','travel-distance','travel-epoch','player-mode'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for mobile,tier in [(False,'hd'),(True,'lite')]:
  page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce',accept_downloads=True);errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator(f'[data-city-start="{tier}"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  if not mobile:expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');before=state(cv);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');page.locator('[data-photo-portrait]').click();expect(cv).to_have_attribute('data-photo-yaw','180');expect(cv).to_have_attribute('data-photo-fov','19');expect(cv).to_have_attribute('data-photo-arm','4.00');expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-subject','player')
  # Actual UI screenshot and real Canvas PNG, not the user reference.
  page.locator('[data-photo-panel]').click();expect(page.locator('.cph-panel')).to_have_count(0);page.wait_for_timeout(400);c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/f'{tier}-portrait-ui.png').write_bytes(base64.b64decode(cap['data']));c.detach()
  with page.expect_download(timeout=30000) as evt:page.locator('[data-photo-capture]').click()
  fn=OUT/f'{tier}-portrait-export.png';evt.value.save_as(fn);im=Image.open(fn);im.load();assert im.format=='PNG';assert im.size==tuple(cv.evaluate('(c)=>[c.width,c.height]'));assert len(set(im.convert('RGB').resize((64,64)).getdata()))>70
  page.locator('[data-photo-panel]').click();page.locator('[data-photo-subject="car"]').click();expect(cv).to_have_attribute('data-photo-subject','car');page.locator('[data-photo-reset]').click();expect(cv).to_have_attribute('data-photo-fov','53');page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');assert before==state(cv);assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress;assert not errors,errors
  if mobile:assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not any('/models/' in u for u in req)
  print(tier,'actual portrait camera and nonblank exported PNG; no progress or position mutation',im.size,flush=True);page.close()
 b.close()
