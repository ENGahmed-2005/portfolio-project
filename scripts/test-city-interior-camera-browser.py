from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(out/name).write_bytes(base64.b64decode(d['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('[data-scenery="harborwalk"]').click();stage.focus();page.keyboard.down('d')
 try:expect(cv).to_have_attribute('data-near-building-door','building-89',timeout=60000)
 finally:page.keyboard.up('d')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);before=[cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')")]
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','building-89',timeout=30000);expect(cv).to_have_attribute('data-camera-mode','interior',timeout=30000)
 stage.focus();page.keyboard.down('w')
 try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=30000)
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);pose=[cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z')]
 result={}
 for preset,dist,fov in [('standard','5.10','62'),('wide','6.90','69'),('near','3.60','55')]:
  if preset!='standard':stage.focus();page.keyboard.press('v')
  expect(cv).to_have_attribute('data-follow-preset',preset);expect(cv).to_have_attribute('data-interior-camera-requested',dist);expect(cv).to_have_attribute('data-interior-camera-fov',fov);assert [cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z')]==pose
  page.wait_for_timeout(550);result[preset]=float(cv.get_attribute('data-interior-camera-arm'));shot(page,'indoor-'+preset+'.png')
 assert result['near']<result['standard']<=result['wide'],result
 box=cv.bounding_box();stage.focus();page.mouse.move(box['x']+box['width']*.5,box['y']+box['height']*.5);page.mouse.wheel(0,180);page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.interiorCameraRequested>3.8",timeout=30000);assert [cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z')]==pose
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');assert [cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')")]==before
 assert not errs,errs;print('Actual indoor requested and actual arms, wheel and unchanged player position/exit',result,flush=True);(out/'indoor-camera.json').write_text(json.dumps(result));b.close()
