"""Actual quick travel, resident location, car footprint and F-entry checks."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_PARKING_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>({x:+c.dataset.playerX,z:+c.dataset.playerZ,heading:+c.dataset.playerHeading,mode:c.dataset.playerMode,carZ:+c.dataset.contactCarZ,pedestrians:JSON.parse(c.dataset.pedestrians||'[]'),travel:+c.dataset.travelDistance,epoch:c.dataset.travelEpoch})""")
def photo(page,cv,tier,yaw=0,d=7,h=5,fov=61):
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes')
 for a,v in [('yaw',yaw),('distance',d),('height',h),('fov',fov)]:page.locator('[data-photo-axis="'+a+'"]').fill(str(v),timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=90000);expect(cv).to_have_attribute('data-photo-arm',f'{d:.2f}',timeout=90000);expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000)
 with page.expect_download(timeout=120000) as e:page.locator('[data-photo-capture]').click(timeout=90000)
 e.value.save_as(OUT/(tier+'.png'))
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');cv=board.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':
   for key,val in [('data-car-model','tesla-roadster'),('data-avatar-model','animated-human'),('data-resident-model','ready'),('data-pbr-materials','4')]:expect(cv).to_have_attribute(key,val,timeout=150000)
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.locator('[data-scenery="commons"]').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','53.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-56.00',timeout=90000)
  page.wait_for_function("""r=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(p=>p.id==='workshop-east'&&p.representation===r)""",arg='hd' if tier=='hd' else 'local',timeout=150000)
  start=state(cv);resident=next(e for e in start['pedestrians'] if e['id']=='workshop-east')
  assert resident['x']==49 and resident['z']==-58.5,(tier,resident)
  photo(page,cv,tier+'-commons')
  photo(page,cv,tier+'-wide',-24,12,6,65)
  if FINAL:
   # Let the same resident walk alongside the bay. No hide/teleport or
   # change of path; actual animated motion and longitudinal overlap.
   page.emulate_media(reduced_motion='no-preference')
   page.wait_for_function("""()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(n=>n.id==='workshop-east'&&n.z<-59.1&&n.speed>.35&&!n.yielding)""",timeout=45000)
   page.emulate_media(reduced_motion='reduce');page.wait_for_timeout(400)
   moving=next(n for n in state(cv)['pedestrians'] if n['id']=='workshop-east');assert moving['x']==resident['x'] and moving['z']<resident['z']-.6
  board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving',timeout=30000)
  car=state(cv);expected=(50.9,-59.65) if FINAL else (49.5,-58.7)
  assert (car['x'],car['z'])==expected,(tier,car)
  assert (abs(abs(car['heading'])-math.pi)<.001 if FINAL else car['heading']==0) and math.hypot(start['x']-car['x'],start['z']-car['z'])<5.1
  # Clearance is measured to conservative footprint, not just center.
  dx=abs(resident['x']-car['x']);dz=abs(resident['z']-car['z']);gap=math.hypot(max(0,dx-1.10),max(0,dz-2.25))
  if FINAL:assert gap>=.75,gap
  else:assert gap==0,gap
  board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking',timeout=30000)
  assert saved==page.evaluate("localStorage.getItem('amk-city-progress-v2')") and not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'before':start,'resident':resident,'car':car,'bodyGap':gap,'moving':moving if FINAL else None,'exit':state(cv)}
  print(tier,'resident',resident,'car',car['x'],car['z'],'bodyGap',gap,flush=True);page.close()
 b.close();(OUT/'parking.json').write_text(json.dumps(report,indent=2));print('PASS actual scenic arrival, resident pose, conservative parked car clearance, physical F entry/exit, preserved progress',flush=True)
