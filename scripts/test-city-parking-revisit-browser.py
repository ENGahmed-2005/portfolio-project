"""Real reproduction: resident walks through vacated parking bay, then quick travel back."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_REVISIT_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>({x:+c.dataset.playerX,z:+c.dataset.playerZ,heading:+c.dataset.playerHeading,mode:c.dataset.playerMode,carZ:+c.dataset.contactCarZ,pedestrians:JSON.parse(c.dataset.pedestrians||'[]'),travel:+c.dataset.travelDistance,epoch:c.dataset.travelEpoch})""")
def npc(cv):return next(n for n in state(cv)['pedestrians'] if n['id']=='library-west')
def go(page,cv):
 page.get_by_role('button',name='انتقال سريع إلى مكتبة رُكزة').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','-8.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-5.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
def shot(page,cv,name,yaw):
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 for a,v in [('yaw',yaw),('distance',12),('height',6),('fov',65)]:page.locator('[data-photo-axis="'+a+'"]').fill(str(v),timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=90000);expect(cv).to_have_attribute('data-photo-arm','12.00',timeout=90000);expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000)
 with page.expect_download(timeout=120000) as d:page.locator('[data-photo-capture]').click(timeout=90000)
 d.value.save_as(OUT/name);page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no')
def key(page,board,cv,k,mode):
 board.focus();page.keyboard.press(k);expect(cv).to_have_attribute('data-player-mode',mode,timeout=60000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in os.environ.get('CITY_REVISIT_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);err=[];req=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');cv=board.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':
   for k,v in [('data-pbr-materials','4'),('data-avatar-model','animated-human'),('data-car-model','tesla-roadster'),('data-resident-model','ready')]:expect(cv).to_have_attribute(k,v,timeout=150000)
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");go(page,cv)
  page.wait_for_function("r=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(n=>n.id==='library-west'&&n.representation===r)",arg='hd' if tier=='hd' else 'local',timeout=90000)
  initial=npc(cv);assert initial['x']==-8.9 and initial['z']==-10,initial
  key(page,board,cv,'f','driving');first=state(cv);assert abs(first['x']+8)<.01 and abs(first['z']+.2)<.01,first
  board.focus();page.keyboard.down('s')
  try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ>4.0",timeout=45000)
  finally:page.keyboard.up('s')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=45000);moved=state(cv);assert 4.0<moved['z']<=5.55,moved
  key(page,board,cv,'f','walking')
  page.emulate_media(reduced_motion='no-preference')
  page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(n=>n.id==='library-west'&&n.z>-.50&&n.z<1.3&&n.motion==='Walk')",timeout=120000)
  page.emulate_media(reduced_motion='reduce');page.wait_for_timeout(550)
  pre=npc(cv);assert -.50<pre['z']<1.5,pre
  # The physical reverse drive intentionally passes the existing f06 chip.
  # Preserve that real earned progress across the subsequent relocation.
  page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').collected?.includes('f06')",timeout=30000)
  afterDrive=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  go(page,cv);post=npc(cv);assert post['x']==pre['x'] and post['z']==pre['z'],(pre,post)
  shot(page,cv,tier+'-revisit.png',-24);shot(page,cv,tier+'-opposite.png',135)
  key(page,board,cv,'f','driving');car=state(cv)
  dx=post['x']-car['x'];dz=post['z']-car['z'];cs=math.cos(car['heading']);sn=math.sin(car['heading']);lx=cs*dx-sn*dz;lz=sn*dx+cs*dz
  gap=math.hypot(max(0,abs(lx)-1.1),max(0,abs(lz)-2.25))
  if FINAL:
   # The second candidate would sit on Midad's pedestal. Skip it too,
   # selecting the existing legal curb-side third position instead.
   assert gap>=.42 and abs(car['x']+4.2)<.01 and abs(car['z']+5)<.01,car
   host_dx=-8-car['x'];host_dz=-7.6-car['z']
   assert math.hypot(max(0,abs(host_dx)-1.1),max(0,abs(host_dz)-2.25))>=.90
  else:assert gap==0 and abs(car['z']+.2)<.01,(car,gap)
  key(page,board,cv,'f','walking')
  assert afterDrive==page.evaluate("localStorage.getItem('amk-city-progress-v2')") and not err,err
  coast=None
  if FINAL and tier=='lite':
   # At the coast the car is oriented across the harbour sidewalk (yaw pi/2).
   # Move the player away while reduced motion holds the resident, then watch
   # the resident make a real path return and yield before the actual car edge.
   page.locator('[data-scenery="coast"]').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
   page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(n=>n.id==='harbour'&&n.z===42)",timeout=90000)
   expect(cv).to_have_attribute('data-contact-car-z','40.00',timeout=90000)
   board.focus();page.keyboard.down('s')
   try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerX>-117",timeout=45000)
   finally:page.keyboard.up('s')
   expect(cv).to_have_attribute('data-player-speed','0.000',timeout=45000)
   page.emulate_media(reduced_motion='no-preference')
   page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(n=>n.id==='harbour'&&n.z>48)",timeout=90000)
   page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(n=>n.id==='harbour'&&n.yielding&&n.speed<.08&&n.z<42.20)",timeout=150000)
   page.emulate_media(reduced_motion='reduce');page.wait_for_timeout(500);coast=next(n for n in state(cv)['pedestrians'] if n['id']=='harbour')
   assert coast['x']==-121.2 and coast['z']>=41.52 and coast['yielding'],coast
   expect(cv).to_have_attribute('data-contact-car-z','40.00')
   shot(page,cv,tier+'-harbour-yield.png',0)
   assert afterDrive==page.evaluate("localStorage.getItem('amk-city-progress-v2')") and not err,err
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'initial':initial,'carMoved':moved,'residentBefore':pre,'residentAfter':post,'newCar':car,'bodyGap':gap,'progressAfterDrive':json.loads(afterDrive),'coastYield':coast}
  print(tier,report[tier],flush=True);page.close()
 b.close();(OUT/'revisit.json').write_text(json.dumps(report,indent=2));print('PASS actual resident walked to vacated bay, second quick travel preserved NPC pose, F entered/exited',flush=True)
