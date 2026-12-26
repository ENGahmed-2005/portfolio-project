from playwright.sync_api import sync_playwright,expect
import os
BASE=os.environ['CITY_BASE']
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for blocked in [False,True]:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url))
  if blocked:page.route('**/models/amk-real-avatar.glb',lambda r:r.abort())
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000)
  expect(cv).to_have_attribute('data-real-avatar-model','fallback' if blocked else 'ready',timeout=150000)
  expect(cv).to_have_attribute('data-avatar-portrait','amk-stylized-rig' if blocked else 'amk-anatomical-hd',timeout=120000)
  expect(page.locator('[data-city-graphics-status]')).to_have_attribute('data-city-graphics-status','partial' if blocked else 'ready',timeout=120000)
  print('blocked' if blocked else 'loaded','HD truthful status and usable visual',flush=True);page.close()
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);assert not any('amk-real-avatar.glb' in u for u in req),req;print('Lite avoids HD avatar download',flush=True)
 b.close()
