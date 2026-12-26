from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(d['data']));c.detach()
def ready(page,lang):
 page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded')
 expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000)
 return page.locator('.city-stage')
def bounds(panel):
 return panel.evaluate("""e=>{const m=e.querySelector('.city-map-big svg').getBoundingClientRect(),p=e.getBoundingClientRect(),h=e.querySelector('.city-panel-head').getBoundingClientRect();return {mapWidth:m.width,mapHeight:m.height,panelWidth:p.width,panelHeight:p.height,headHeight:h.height,overflow:e.scrollWidth-e.clientWidth}}""")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height,lang in [(1280,900,'ar'),(390,844,'en'),(320,740,'ar')]:
  page=b.new_page(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=width<500,is_mobile=width<500,reduced_motion='reduce');requests=[];page.on('request',lambda r:requests.append(r.url))
  stage=ready(page,lang);before=len(requests)
  choose=page.locator('[data-city-start="map"]')
  if width<500: choose.tap()
  else: choose.focus();page.keyboard.press('Enter')
  panel=page.locator('.city-map-panel');expect(stage).to_have_attribute('data-city-mode','map');expect(panel).to_be_visible();expect(page.locator('.city-fallback')).to_have_count(0)
  expect(panel.locator('.city-panel-head strong')).to_be_focused()
  expect(panel.locator('[data-city-retry-3d]')).to_be_visible()
  expect(panel.locator('.city-map-row')).to_have_count(9)
  size=bounds(panel);assert size['mapWidth']>=175 and size['mapHeight']>=245,size;assert size['overflow']<=1,size
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  assert panel.evaluate("""e=>{const m=e.querySelector('.city-map-big').getBoundingClientRect(),l=e.querySelector('.city-map-destinations').getBoundingClientRect();return m.bottom<=l.top+1 || m.right<=l.left+1 || l.right<=m.left+1}"""),'map and district cards overlap'
  assert panel.evaluate("""e=>{const h=e.querySelector('.city-panel-head').getBoundingClientRect();const nav=document.querySelector('header')?.getBoundingClientRect();return h.top>=0&&(!nav||h.top>=nav.bottom-1)&&h.bottom<=innerHeight}"""),'header not visible'
  shot(page,f'map-{width}-{lang}.png')
  entry_requests=requests[before:].copy();assert not entry_requests,entry_requests
  # Scroll inside the panel to the final destination. Close must remain pinned.
  last=panel.locator('.city-map-row').last
  last.scroll_into_view_if_needed()
  sticky=panel.evaluate("""e=>{const p=e.getBoundingClientRect(),h=e.querySelector('.city-panel-head').getBoundingClientRect();return Math.abs(p.top-h.top)<2}""")
  assert sticky
  assert panel.evaluate("""e=>{const h=e.querySelector('.city-panel-head').getBoundingClientRect();const nav=document.querySelector('header')?.getBoundingClientRect();return h.top>=0&&(!nav||h.top>=nav.bottom-1)&&h.bottom<=innerHeight}"""),'sticky close hidden by site header'
  for button in panel.locator('button').all():
   box=button.bounding_box();assert box and box['height']>=44,box
  shot(page,f'map-last-{width}-{lang}.png')
  # A map click can open a real destination without engine. Returning from
  # its detail restores the focus to the station that opened it.
  item=panel.locator('[data-city-map-guide="experience"]');item.scroll_into_view_if_needed()
  if width<500:item.tap()
  else:item.focus();page.keyboard.press('Enter')
  expect(page.locator('.city-detail')).to_be_visible();expect(panel).to_have_attribute('inert','')
  shot(page,f'map-detail-{width}-{lang}.png')
  page.keyboard.press('Escape')
  expect(page.locator('.city-detail')).to_have_count(0);expect(item).to_be_focused()
  if width==390:
   lab_station=panel.locator('[data-city-map-guide="skills"]');lab_station.tap()
   expect(page.locator('.auth-lab')).to_be_visible(timeout=30000)
   shot(page,'map-auth-lab-mobile.png')
   page.keyboard.press('Escape');expect(page.locator('.city-detail')).to_have_count(0);expect(lab_station).to_be_focused()
   assert not any('/api/' in u or '/auth/' in u for u in requests)
  page.keyboard.press('Escape');expect(panel).to_have_count(0);expect(page.locator('.city-fallback')).to_be_visible();expect(choose).to_be_focused()
  retry=page.locator('[data-city-retry-3d]');expect(retry).to_be_visible();retry.scroll_into_view_if_needed();shot(page,f'map-summary-{width}-{lang}.png')
  retry.click();expect(stage).to_have_attribute('data-city-mode','ready');expect(page.locator('[data-city-start="lite"]')).to_be_focused()
  assert not any('/models/' in u for u in requests)
  expect(page.locator('canvas[data-city-canvas]')).to_have_count(0)
  print(width,lang,size,'focus restoration, sticky close, station detail and explicit retry; initial map requests',entry_requests,flush=True)
  page.close()
 b.close()
