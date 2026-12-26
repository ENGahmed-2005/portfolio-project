from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def wait(page,cond):page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+cond+"}",timeout=90000)
def state(cv):return cv.evaluate("c=>{const d=c.dataset;return {z:+d.playerZ,x:+d.playerX,clear:d.cameraRenderClear,wide:d.cameraRenderWide,guard:d.cameraRenderGuard,snaps:+d.cameraGuardSnaps,arm:+d.cameraRenderArm,target:+d.cameraArm,requested:+d.followRequestedArm,frame:+d.renderCount}}")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);results={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded')
  page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  wait(page,"d.cameraRenderClear==='true'&&+d.renderCount>=1");initial=state(cv)
  # Monitor actual canvas render counter, not only planned camera goal.
  page.evaluate("""()=>{const c=document.querySelector('canvas[data-city-canvas]');window.__frames=[];new MutationObserver(()=>{const d=c.dataset;window.__frames.push({z:+d.playerZ,x:+d.playerX,clear:d.cameraRenderClear,wide:d.cameraRenderWide,guard:d.cameraRenderGuard,snaps:+d.cameraGuardSnaps,arm:+d.cameraRenderArm,target:+d.cameraArm,frame:+d.renderCount})}).observe(c,{attributes:true,attributeFilter:['data-render-count']})}""")
  stage.focus();page.keyboard.down('Shift');page.keyboard.down('w')
  try:wait(page,"+d.playerZ<81.8 && d.cameraRenderClear==='true'")
  finally:page.keyboard.up('w');page.keyboard.up('Shift')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
  frame=state(cv)['frame'];wait(page,"+d.renderCount>"+str(frame)+" && d.cameraRenderClear==='true'");page.wait_for_timeout(180);at=state(cv);shot(page,tier+'-arch-passage.png')
  assert at['z']<82 and abs(at['x'])<.2
  # Continue farther through arch with camera now following across beam.
  stage.focus();page.keyboard.down('w')
  try:wait(page,"+d.playerZ<75")
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);frame=state(cv)['frame'];wait(page,"+d.renderCount>"+str(frame)+" && d.cameraRenderClear==='true'");page.wait_for_timeout(180);after=state(cv);shot(page,tier+'-arch-clear.png')
  frames=page.evaluate('window.__frames');inside=[f for f in frames if 73<f['z']<89.1]
  assert inside and all(f['clear']=='true' and abs(f['arm']-f['target'])<=3.55 for f in inside),[(f['z'],f['clear'],f['guard'],f['arm'],f['target']) for f in inside if f['clear']!='true' or abs(f['arm']-f['target'])>3.55]
  assert not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in req),req
  results[tier]={'initial':initial,'at':at,'after':after,'samples':len(inside),'guardSnaps':after['snaps']-initial['snaps'],'frames':frames};print(tier,'actual rendered frames near arch',len(inside),'guard snaps',after['snaps']-initial['snaps'],'position',after['z'],flush=True)
  page.close()
 (OUT/'render-guard.json').write_text(json.dumps(results,indent=2));b.close()
