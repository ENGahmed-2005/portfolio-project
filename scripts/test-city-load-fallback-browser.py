from playwright.async_api import async_playwright,expect
from pathlib import Path
import asyncio,os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
async def shot(page,name):
 c=await page.context.new_cdp_session(page);d=await c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(d['data']));await c.detach()
async def ready(page,lang='ar'):
 await page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');await expect(page.locator('[data-city-start="lite"]')).to_be_enabled(timeout=90000)
 return page.locator('.city-stage')
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
  page=await b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url));board=await ready(page)
  gate=asyncio.Event();entered=asyncio.Event();held=[];finished=[];page.on('requestfinished',lambda r:finished.append(r.url))
  async def hold(route):
   held.append(route.request.url);entered.set();await gate.wait();await route.continue_()
  await page.route('**/_next/static/chunks/**',hold)
  try:
   await page.locator('[data-city-start="hd"]').click();await expect(board).to_have_attribute('data-city-mode','loading',timeout=30000);await asyncio.wait_for(entered.wait(),15);await shot(page,'delayed-loading.png')
   await page.locator('.city-cancel-load').click();await expect(board).to_have_attribute('data-city-mode','map');await expect(page.locator('.city-map-panel')).to_be_visible();await expect(page.locator('canvas[data-city-canvas]')).to_have_count(0);await shot(page,'cancel-to-map.png')
   # Release the real held module requests; a stale response must not construct a world.
   gate.set();await page.unroute_all(behavior='wait');
   for _ in range(100):
    if all(u in finished for u in held):break
    await asyncio.sleep(.1)
   assert held and all(u in finished for u in held),(held,finished)
   await page.wait_for_timeout(2500);await expect(board).to_have_attribute('data-city-mode','map');await expect(page.locator('canvas[data-city-canvas]')).to_have_count(0);assert not any('/models/' in u for u in req),req
   await page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click();await expect(page.locator('.city-fallback')).to_contain_text('أُلغي تحميل');await shot(page,'cancel-explanation.png')
   await page.locator('[data-city-retry-3d]').click();await expect(board).to_have_attribute('data-city-mode','ready');await expect(page.locator('[data-city-start="lite"]')).to_be_enabled();await page.locator('[data-city-start="lite"]').click();await expect(board).to_have_attribute('data-city-mode','world',timeout=90000);assert not any('/models/' in u for u in req),req
   print('Held',len(held),'real chunk requests; cancel direct map, late engine ignored, explicit Lite retry verified, no model requests',flush=True)
  finally:
   gate.set()
  await page.close()
  mobile=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');mreq=[];mobile.on('request',lambda r:mreq.append(r.url));mb=await ready(mobile,'en');await mobile.locator('[data-city-start="map"]').tap();await expect(mb).to_have_attribute('data-city-mode','map');await expect(mobile.locator('.city-map-panel')).to_be_visible();await mobile.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').tap()
  await expect(mobile.locator('.city-fallback')).to_contain_text('without loading 3D');assert await mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2');await shot(mobile,'direct-map-mobile.png')
  await mobile.locator('[data-city-retry-3d]').tap();await expect(mb).to_have_attribute('data-city-mode','ready');assert not any('/models/' in u for u in mreq);await mobile.close()
  fail=await b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');fb=await ready(fail,'en')
  async def reject(route):await route.abort('failed')
  await fail.route('**/_next/static/chunks/**',reject);await fail.locator('[data-city-start="lite"]').click();await expect(fb).to_have_attribute('data-city-mode','map',timeout=90000)
  await expect(fail.locator('.city-fallback')).to_contain_text('3D could not load');await expect(fail.locator('[data-city-retry-3d]')).to_be_visible();await shot(fail,'failed-load-map.png')
  await fail.locator('[data-city-start="map"]').click();await expect(fail.locator('.city-map-panel')).to_be_visible();await expect(fail.locator('canvas[data-city-canvas]')).to_have_count(0);print('Actual failed module load fallback and direct portrait map verified',flush=True);await fail.close();await b.close()
asyncio.run(main())
