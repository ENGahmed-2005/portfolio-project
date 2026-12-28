"""Real reciprocal head attention, no movement or progress while looking."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def attention(cv):return json.loads(cv.get_attribute('data-player-attention') or '{}')
def pos(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.playerHeading,e.dataset.travelEpoch,e.dataset.travelDistance]")
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def market(page,cv,mobile=False):
 btn=page.locator('[data-scenery="market"]');btn.tap() if mobile else btn.click();expect(cv).to_have_attribute('data-player-x','-84.23',timeout=90000);expect(cv).to_have_attribute('data-player-z','38.85',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
def active(page,tier):
 page.wait_for_function("""tier=>{const d=document.querySelector('canvas[data-city-canvas]').dataset,a=JSON.parse(d.playerAttention||'{}');return a.target==='market-west'&&a.representation===tier&&Math.abs(a.degrees)>5&&Math.abs(a.appliedDegrees)>4&&+d.playerSpeed===0}""",arg=tier,timeout=120000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report=[]
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference',accept_downloads=True);req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  market(page,cv);before=pos(cv);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  active(page,'local' if tier=='lite' else 'hd');observed=attention(cv);assert pos(cv)==before
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,v in [('yaw',150),('distance',5),('height',2.5),('fov',33)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(v))
  expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000)
  with page.expect_download(timeout=90000) as d:page.locator('[data-photo-capture]').click()
  d.value.save_as(OUT/(tier+'-reciprocal.png'))
  frozen=attention(cv);page.wait_for_timeout(600);assert attention(cv)==frozen and pos(cv)==before,(frozen,attention(cv))
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  # Calm control immediately clears the visual glance while gameplay is paused.
  stage.focus();page.keyboard.press('h');expect(page.locator('[data-city-pause-open]')).to_be_visible(timeout=90000);page.locator('[data-city-calm-motion]').check()
  page.wait_for_function("()=>{const a=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.playerAttention);return a.target===null&&a.degrees===0&&a.appliedDegrees===0}",timeout=90000)
  assert pos(cv)==before;shot(page,tier+'-calm.png')
  page.locator('[data-city-calm-motion]').uncheck();page.locator('[data-city-pause-resume]').click()
  active(page,'local' if tier=='lite' else 'hd')
  stage.focus();page.keyboard.down('a')
  try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerX<-85.25",timeout=90000)
  finally:page.keyboard.up('a')
  page.wait_for_function("()=>{const a=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.playerAttention);return a.target===null&&Math.abs(a.degrees)<1}",timeout=90000)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress and not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report.append({'tier':tier,'active':observed,'frozen':frozen,'after':attention(cv),'stationary':before,'calmCleared':True});print(report[-1],flush=True);page.close()
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);market(page,cv,True);page.wait_for_timeout(600)
 a=attention(cv);assert a['target'] is None and a['degrees']==0 and a['appliedDegrees']==0,a;assert not any('/models/' in u for u in req);shot(page,'mobile-calm.png');report.append({'mobile':a});b.close()
 (OUT/'attention.json').write_text(json.dumps(report,indent=2))
