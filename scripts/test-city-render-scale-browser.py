from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def snap(cv):return cv.evaluate("c=>{const d=c.dataset;return {ratio:+d.pixelRatio,target:+d.renderScaleTarget,changes:+d.renderScaleAdjustments,reason:d.renderScaleReason,interval:+d.renderIntervalMs,width:c.width,height:c.height,quality:d.qualityTier,mode:d.playerMode,profile:d.renderProfile,frame:+d.renderCount,z:+d.playerZ}}")
def wait(page,cond):page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+cond+"}",timeout=120000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce',device_scale_factor=1);errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  wait(page,"+d.renderCount>=1 && d.renderScaleAdjustments==='0'");page.wait_for_timeout(650);before=snap(cv);shot(page,tier+'-buffer-before.png')
  assert before['profile']=='software-adaptive' or before['profile']=='hardware'
  stage.focus();page.keyboard.down('w')
  try:
   wait(page,"+d.renderScaleAdjustments>0 && +d.pixelRatio<"+str(before['ratio']-.025))
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);after=snap(cv);assert after['quality']==tier and after['ratio']<before['ratio'] and after['width']<before['width'] and after['height']<before['height'];assert after['reason']=='slow-motion';shot(page,tier+'-buffer-adaptive.png')
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');page.wait_for_timeout(800);photo=snap(cv);assert photo['ratio']==after['ratio'] and photo['changes']==after['changes'];page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  if tier=='lite':assert not any('/models/' in u for u in req),req
  assert not errors,errors;report[tier]={'before':before,'after':after,'photo':photo};print(tier,report[tier],flush=True);page.close()
 (OUT/'scale.json').write_text(json.dumps(report));b.close()
