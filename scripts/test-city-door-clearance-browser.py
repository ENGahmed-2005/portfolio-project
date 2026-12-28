from playwright.sync_api import sync_playwright,expect
from PIL import Image
from pathlib import Path
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.getenv('CITY_DOOR_CLEARANCE_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def move(page,stage,cv,key,condition):
 stage.focus();page.keyboard.down(key)
 try:page.wait_for_function(condition,timeout=60000)
 finally:page.keyboard.up(key)
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
def pos(cv):return cv.evaluate("c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.playerHeading,c.dataset.travelEpoch,c.dataset.travelDistance]")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000)
  stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=150000)
  page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','50.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-68.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");origin=pos(cv)
  move(page,stage,cv,'ArrowDown',"()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerX<=45.1")
  move(page,stage,cv,'ArrowLeft',"()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ<=-91.9")
  move(page,stage,cv,'ArrowUp',"()=>document.querySelector('canvas[data-city-canvas]').dataset.nearBuildingDoor==='building-27'")
  before=pos(cv);print(tier,'actual approach',before,flush=True);assert before[3]==origin[3] and float(before[4])-float(origin[4])>25
  expect(cv).to_have_attribute('data-near-building-door','building-27');expect(page.locator('[data-city-ordinary-door="building-27"]')).to_be_visible()
  if FINAL:
   assert int(cv.get_attribute('data-entry-window-clears'))>40 and int(cv.get_attribute('data-entry-legacy-clears'))>70
   expect(cv).to_have_attribute('data-building-doors','128');expect(cv).to_have_attribute('data-building-door-numbers','128')
  for name,yaw,distance,height,fov in [('door',0,5,2.5,39),('door-oblique',-24,6,3.5,47)]:
   page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(cv).to_have_attribute('data-photo-subject','player')
   for axis,v in [('yaw',yaw),('distance',distance),('height',height),('fov',fov)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(v))
   expect(cv).to_have_attribute('data-photo-yaw',str(yaw));expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000);arm=float(cv.get_attribute('data-photo-arm'));assert arm>=3.5,arm
   with page.expect_download(timeout=90000) as d:page.locator('[data-photo-capture]').click()
   d.value.save_as(OUT/(tier+'-'+name+'.png'));im=Image.open(OUT/(tier+'-'+name+'.png'));im.load();assert im.format=='PNG' and im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
   assert pos(cv)==before;print(tier,name,arm,flush=True);page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','building-27',timeout=90000)
  stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','',timeout=90000);expect(cv).to_have_attribute('data-player-x',before[0],timeout=90000);expect(cv).to_have_attribute('data-player-z',before[1],timeout=90000)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'approach':before,'restored':[cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z')],'sameProgress':True};page.close()
 b.close();(OUT/'door-visual.json').write_text(json.dumps(report,indent=2))
