from playwright.sync_api import sync_playwright,expect
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 page.goto(os.environ['CITY_BASE']+'/',wait_until='domcontentloaded')
 page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('[data-arena-relaxed]').click();expect(page.locator('.city-arena-hud')).to_contain_text('DEBUG SURVIVAL')
 expect(page.locator('[data-city-guide="experience"]')).to_be_disabled();page.locator('.city-mini').click();expect(page.locator('[data-city-map-guide="experience"]')).to_be_disabled()
 page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click();page.locator('.city-arena-hud').get_by_role('button',name='Leave').click()
 expect(page.locator('.city-arena-hud')).to_have_count(0)
 page.locator('[data-city-next-guide="experience"]').click();hud=page.locator('.city-route-hud');expect(hud).to_have_attribute('data-route-status','active',timeout=40000);expect(hud).to_contain_text('The beginning')
 cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-player-z','89.00');hud.get_by_role('button',name='Cancel route').click();expect(hud).to_have_count(0);expect(cv).to_have_attribute('data-guide-markers','0')
 print('English route, explicit arena exit before navigation, actual route/cancel verified.')
 b.close()
