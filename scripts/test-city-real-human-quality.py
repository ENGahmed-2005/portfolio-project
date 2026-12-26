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
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url));page.route('**/models/amk-real-avatar-balanced.glb',lambda r:r.abort());page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="balanced"]').click();cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000);expect(cv).to_have_attribute('data-real-avatar-model','fallback',timeout=120000);expect(cv).to_have_attribute('data-avatar-model','fallback');expect(page.locator('[data-city-graphics-status]')).to_have_attribute('data-city-graphics-status','partial',timeout=120000);assert not any('gaza-avatar.glb' in u for u in req);print('Balanced real model blocked; truthful local fallback, no legacy model fetch',flush=True);page.close()
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);assert not any('/models/' in u for u in req),req;print('Lite avoids all model downloads',flush=True)
 page.close()
 # The higher-resolution upgrade may fail independently; retain the visible
 # Balanced model and the truthful status, then return to the cached tiers.
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');page.route('**/models/amk-real-avatar.glb',lambda r:r.abort());page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="balanced"]').click();cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-real-avatar-quality','balanced',timeout=120000)
 page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute('data-real-avatar-model','fallback',timeout=120000);expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-balanced');expect(page.locator('[data-city-graphics-status]')).to_have_attribute('data-city-graphics-status','partial',timeout=120000)
 page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-avatar-model','lite');page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-balanced');expect(page.locator('[data-city-graphics-status]')).to_have_attribute('data-city-graphics-status','ready',timeout=30000);print('HD upgrade failure retains cached Balanced and correct quality statuses',flush=True)
 b.close()
