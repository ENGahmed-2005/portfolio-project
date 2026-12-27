from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(out/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def visit(page,quality,lang):
 page.goto(base+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click(timeout=90000);expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','map' if quality=='map' else 'world',timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for width,lang in [(1280,'ar'),(390,'en')]:
  page=b.new_page(viewport={'width':width,'height':900 if width>500 else 844},device_scale_factor=1,is_mobile=width<500,has_touch=width<500,reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url));visit(page,'map',lang)
  panel=page.locator('.city-map-panel');markers=panel.locator('[data-map-station]');expect(markers).to_have_count(9);marker=panel.locator('[data-map-station="experience"]')
  if width>500:marker.focus();expect(marker).to_be_focused();shot(page,'map-keyboard-focus.png');page.keyboard.press('Enter')
  else:marker.tap()
  expect(page.locator('.city-detail')).to_be_visible();expect(panel).to_have_attribute('inert','');page.keyboard.press('Escape');expect(marker).to_be_focused()
  assert not any('/models/' in u for u in req),req;expect(page.locator('canvas[data-city-canvas]')).to_have_count(0)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  shot(page,'map-marker-'+lang+'.png');page.close()
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');visit(page,'lite','en');stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');before=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"))
 page.locator('.city-mini').click();page.locator('.city-map-panel [data-map-station="experience"]').click();hud=page.locator('.city-route-hud');expect(hud).to_have_attribute('data-route-status','active',timeout=40000);expect(hud).to_contain_text('The beginning')
 assert (cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"))==before
 shot(page,'world-marker-route.png');hud.get_by_role('button',name='Cancel route').click();expect(hud).to_have_count(0)
 page.locator('[data-arena-relaxed]').click();expect(page.locator('.city-arena-hud')).to_be_visible();page.locator('.city-mini').click();expect(page.locator('.city-map-panel [data-map-station]')).to_have_count(0)
 page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click();page.locator('.city-arena-hud').get_by_role('button',name='Leave').click();expect(page.locator('.city-arena-hud')).to_have_count(0)
 print('PASS keyboard + touch map stations, restore exact marker focus, world route without teleport/XP, no click during arena',flush=True);b.close()
