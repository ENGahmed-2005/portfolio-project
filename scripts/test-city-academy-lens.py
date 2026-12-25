from playwright.sync_api import sync_playwright,expect
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ['CITY_BASE']+'/ar/');page.locator('[data-city-start="lite"]').click(timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 page.get_by_role('button',name='انتقال سريع إلى أكاديمية المهارات').click();expect(cv).to_have_attribute('data-player-x','49.00');expect(cv).to_have_attribute('data-follow-fov','74',timeout=60000)
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-fov','53',timeout=30000)
 page.locator('[data-photo-axis="fov"]').fill('65');expect(cv).to_have_attribute('data-photo-fov','65',timeout=30000)
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');expect(cv).to_have_attribute('data-follow-fov','74',timeout=30000)
 page.get_by_role('button',name='انتقال سريع إلى مكتبة رُكزة').click();expect(cv).to_have_attribute('data-player-x','-8.00');expect(cv).to_have_attribute('data-follow-fov','54',timeout=30000)
 assert not errors,errors
 print('Actual scoped follow lens 74° at academy, independent photo lens 53→65°, back to 74°, then ordinary 54° away.')
 b.close()
