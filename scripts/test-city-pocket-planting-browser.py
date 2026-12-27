from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def walk(page,board,cv,key,condition,boost=True):
 board.focus()
 if boost:page.keyboard.down('Shift')
 page.keyboard.down(key)
 try:page.wait_for_function(condition,timeout=150000)
 except Exception:
  print('leg timeout',key,cv.evaluate('c=>({x:c.dataset.playerX,z:c.dataset.playerZ,speed:c.dataset.playerSpeed,blocked:c.dataset.pathBlocked,travel:c.dataset.travelDistance})'),flush=True);raise
 finally:
  page.keyboard.up(key)
  if boost:page.keyboard.up('Shift')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=25000)
def shot(page,path):
 c=page.context.new_cdp_session(page);(OUT/path).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for quality in os.environ.get('CITY_PLANTING_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce',accept_downloads=True);req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
  if quality=='hd':expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
  expect(cv).to_have_attribute('data-pocket-plantings','12');expect(page.locator('[data-local-pocket-planting]')).to_have_count(12);expect(cv).to_have_attribute('data-neighbourhood-sidewalks','517');expect(cv).to_have_attribute('data-neighbourhood-courts','6');expect(cv).to_have_attribute('data-facade-lamp-count','16')
  page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click();expect(cv).to_have_attribute('data-player-x','50.00')
  start=float(cv.get_attribute('data-travel-distance'))
  walk(page,board,cv,'ArrowDown',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)<=45.1",False)
  walk(page,board,cv,'ArrowLeft',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<=-75",False)
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,value in [('distance','15'),('height','12'),('fov','65'),('yaw','90')]:page.locator('[data-photo-axis="'+axis+'"]').fill(value)
  expect(cv).to_have_attribute('data-photo-arm','15.00');expect(cv).to_have_attribute('data-photo-confirmed','true')
  with page.expect_download(timeout=150000) as d:page.locator('[data-photo-capture]').click(timeout=150000)
  d.value.save_as(OUT/(quality+'-planting.png'))
  page.locator('[data-photo-axis="yaw"]').fill('60');expect(cv).to_have_attribute('data-photo-yaw','60');expect(cv).to_have_attribute('data-photo-confirmed','true')
  with page.expect_download(timeout=150000) as d:page.locator('[data-photo-capture]').click(timeout=150000)
  d.value.save_as(OUT/(quality+'-planting-angle.png'))
  print(quality,'photo',cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-distance'),cv.get_attribute('data-pocket-planting-triangles'),cv.get_attribute('data-triangles'),cv.get_attribute('data-draw-calls'),flush=True)
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  # Actual walk east toward the bed at x54.5,z-86 (x footprint53.15..55.85).
  walk(page,board,cv,'ArrowLeft',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<=-85.8",False)
  board.focus();page.keyboard.down('ArrowUp')
  try:
   page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return d.pathBlocked==='true'&&Number(d.playerX)>51.8}",timeout=150000)
   blocked=cv.evaluate('c=>({x:+c.dataset.playerX,z:+c.dataset.playerZ,speed:+c.dataset.playerSpeed,travel:+c.dataset.travelDistance})')
   assert 52.1<blocked['x']<=52.82 and -86.95<blocked['z']<-85.05,blocked
   expect(page.locator('.city-blocked-hint')).to_be_visible();shot(page,quality+'-bed-blocked.png')
  finally:page.keyboard.up('ArrowUp')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=25000)
  # Go around the physical bed, not through it.
  walk(page,board,cv,'ArrowLeft',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<=-88",False)
  walk(page,board,cv,'ArrowUp',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)>=55.8",False)
  final=cv.evaluate('c=>({x:+c.dataset.playerX,z:+c.dataset.playerZ,travel:+c.dataset.travelDistance})');assert final['travel']>blocked['travel']+3 and final['z']<-87.3,final
  shot(page,quality+'-bed-around.png');page.locator('.city-mini').click();expect(page.locator('[data-map-pocket-planting]')).to_have_count(12);shot(page,quality+'-bed-map.png');page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click();print(quality,'physical blocked',blocked,'walked around',final,flush=True)
  assert not err,err
  if quality=='lite':assert not any('/models/' in u for u in req),req
  page.close()
 b.close()
