from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64,re
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True);FINAL=os.environ.get('CITY_RESIDENT_GLANCE_FINAL')=='1'
TIERS=os.environ.get('CITY_RESIDENT_GLANCE_TIERS','hd,lite').split(',')
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def snap(page,name):
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def data(cv):return json.loads(cv.get_attribute('data-pedestrians') or '[]')
def gaze(cv):return json.loads(cv.get_attribute('data-resident-glances') or '[]')
def wait_glance(page,active):
 page.wait_for_function("""active=>{const a=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.residentGlances||'[]'),n=a.find(n=>n.id==='market-west');return n&&(active?Math.abs(n.degrees)>9:Math.abs(n.degrees)<1)}""",arg=active,timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report=[]
 for tier in TIERS:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  page.locator('[data-scenery="market"]').click();expect(cv).to_have_attribute('data-player-x','-84.23',timeout=90000);expect(cv).to_have_attribute('data-player-z','38.85',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  kind='hd' if tier=='hd' else 'local'
  page.wait_for_function("""kind=>{const n=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').find(n=>n.id==='market-west');return n&&n.representation===kind&&n.yielding&&n.speed<=.08&&n.motion==='Idle'}""",arg=kind,timeout=120000)
  if FINAL:wait_glance(page,True)
  else:page.wait_for_timeout(350)
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");frozen=data(cv);angles=gaze(cv);stage.scroll_into_view_if_needed()
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,val in [('distance',5),('height',2.5),('fov',33),('yaw',-30)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(val))
  expect(cv).to_have_attribute('data-photo-confirmed','true');page.locator('[data-photo-grid]').click();page.locator('[data-photo-panel]').click();page.wait_for_timeout(800);snap(page,tier+'-market-glance')
  frozen=data(cv);angles=gaze(cv);page.wait_for_timeout(800);assert data(cv)==frozen and gaze(cv)==angles
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  if FINAL:
   wait_glance(page,True)
   stage.focus();page.keyboard.press('t');expect(page.locator('.host-chat')).to_be_visible(timeout=90000)
   wait_glance(page,False)
   page.locator('[data-host-close]').click(timeout=30000)
   expect(page.locator('.host-chat')).to_have_count(0)
  stage.focus();page.keyboard.down('a')
  try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerX<-85.25",timeout=90000)
  finally:page.keyboard.up('a')
  page.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').find(n=>n.id==='market-west');return p&&!p.yielding&&p.speed>.35&&p.motion==='Walk'}""",timeout=90000)
  if FINAL:wait_glance(page,False)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req)
  report.append({'tier':tier,'frozen':frozen,'glances':angles,'after':data(cv),'afterGlances':gaze(cv)})
  print('PASS actual resident test',tier,angles,flush=True);page.close()
 b.close();(OUT/'resident-glance.json').write_text(json.dumps(report,indent=2))
