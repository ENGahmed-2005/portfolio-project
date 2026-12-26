from playwright.sync_api import sync_playwright,expect
import os
BASE=os.environ['CITY_BASE'];seed='localStorage.setItem("amk-city-progress-v2",JSON.stringify({visited:["experience"],completed:["experience"],collected:[],destroyed:[]}))'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 # Simulate an unavailable old lazy JS chunk, not a claim that a public deployment caused it.
 for kind in ['lab','world']:
  page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');page.add_init_script(seed)
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="map"]').tap(timeout=90000);expect(page.locator('.city-map-panel')).to_be_visible()
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");nav=[]
  page.on('framenavigated',lambda f:nav.append(f.url) if f==page.main_frame else None)
  aborted=[]
  def fail(route):
   aborted.append(route.request.url);route.abort()
  page.route('**/_next/static/chunks/*.js',fail)
  if kind=='lab':
   page.locator('[data-city-try-lab="khotwa"]').tap();dlg=page.locator('[data-prof-lab-dialog]');expect(dlg.locator('[data-city-offline-lab="failed"]')).to_be_visible(timeout=60000);dlg.locator('.city-panel-head button').click();expect(dlg).not_to_be_visible()
  else:
   prep=page.locator('[data-city-prepare-world]');prep.tap();expect(prep).to_have_attribute('data-city-prepare-world','error',timeout=60000)
  assert aborted and not nav,(aborted,nav)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved
  expect(page.locator('.city-map-panel')).to_be_visible()
  page.unroute('**/_next/static/chunks/*.js',fail)
  page.locator('[data-host="wave"]').tap();expect(page.locator('.host-chat')).to_be_visible();page.keyboard.press('Escape')
  if kind=='world':
   prep.tap();expect(prep).to_have_attribute('data-city-prepare-world','ready',timeout=90000);expect(page.locator('canvas[data-city-canvas]')).to_have_count(0)
  print(kind,'real chunk request interrupted, Map remains responsive, no automatic reload or save loss',flush=True);page.close()
 b.close()
