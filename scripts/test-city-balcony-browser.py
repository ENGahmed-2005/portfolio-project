from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
probe=r"""(()=>{window.__doorLabels=[];const original=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(label,...args){if(this.canvas.width===1024&&this.canvas.height===256&&/^\d{1,3}$/.test(String(label)))window.__doorLabels.push(Number(label));return original.call(this,label,...args)}})()"""
def face(page,cv,stage,yaw):
 # Physical keyboard camera orbit only: each Q or R is +/- .3 radians.
 stage.focus();a=float(cv.get_attribute('data-player-heading'));diff=math.atan2(math.sin(yaw-a),math.cos(yaw-a))
 for _ in range(round(abs(diff)/.3)):page.keyboard.press('r' if diff>0 else 'q')
 page.wait_for_function("(v)=>{let a=+document.querySelector('canvas[data-city-canvas]').dataset.playerHeading;return Math.abs(Math.atan2(Math.sin(v-a),Math.cos(v-a)))<.18}",arg=yaw,timeout=60000)
 frame=int(cv.get_attribute('data-render-count'));page.locator('[data-city-follow-toggle]').click();page.locator('[data-city-follow-choice="near"]').click();expect(cv).to_have_attribute('data-follow-preset','near')
 page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=frame,timeout=60000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');page.add_init_script(probe);req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator(f'[data-city-start="{tier}"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);expect(cv).to_have_attribute('data-building-door-numbers','128');expect(cv).to_have_attribute('data-building-door-detail','framed-v2-numbered');assert int(cv.get_attribute('data-balcony-planters'))>10 and int(cv.get_attribute('data-balcony-fabric'))>0
  labels=page.evaluate('window.__doorLabels');assert len(set(labels))==128 and 89 in labels and 88 in labels and min(labels)>=1 and max(labels)<=138,labels
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
  page.locator('[data-scenery="harborwalk"]').click();expect(cv).to_have_attribute('data-player-x','-94.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(stage).to_be_focused();page.keyboard.down('d')
  try:expect(cv).to_have_attribute('data-near-building-door','building-89',timeout=60000)
  finally:page.keyboard.up('d')
  expect(cv).to_have_attribute('data-player-speed','0.000');expect(page.locator('[data-city-ordinary-door="building-89"]')).to_be_visible()
  x,z=cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z');progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  face(page,cv,stage,0)
  expect(cv).to_have_attribute('data-near-building-door','building-89');shot(page,tier+'-balcony-home-89.png')
  stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','building-89',timeout=60000);expect(cv).to_have_attribute('data-interior-decor','home-terracotta')
  stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','',timeout=60000);expect(cv).to_have_attribute('data-player-x',x);expect(cv).to_have_attribute('data-player-z',z)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  assert not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'uniqueAtlasLabels':len(set(labels)),'home':89,'restored':[x,z],'nearCamera':True,'balconyPlanters':int(cv.get_attribute('data-balcony-planters')),'balconyFabric':int(cv.get_attribute('data-balcony-fabric')),'architectureFaces':int(cv.get_attribute('data-architecture-faces')),'batches':int(cv.get_attribute('data-architecture-batches'))};print(tier,report[tier],flush=True);page.close()
 (OUT/'balcony.json').write_text(json.dumps(report,indent=2));b.close()
