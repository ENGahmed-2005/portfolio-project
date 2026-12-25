from playwright.sync_api import sync_playwright,expect
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 page.goto(os.environ['CITY_BASE']+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 # First stamp can be picked up if physically already at the first station.
 page.locator('.city-directory button').filter(has_text='بداية الرحلة').first.click();cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-player-x','-7.00')
 passport=page.locator('.city-courier-hud');expect(passport).to_be_visible(timeout=30000);passport.get_by_role('button',name='ابدأ الجولة').click()
 hud=page.locator('.city-route-hud');expect(hud).to_have_attribute('data-route-status','arrived',timeout=40000);expect(page.locator('.city-action button').first).to_contain_text('اختم الجواز')
 board.focus();page.keyboard.press('e');expect(passport.locator('.cch-stamped')).to_have_count(1);expect(hud).to_contain_text('مدرسة خطوة')
 assert not page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').courierCompleted??false")
 page.locator('.city-directory button').filter(has_text='مطعم MenuPilot').first.click();expect(passport).to_have_attribute('data-courier-state','idle');expect(passport.locator('.cch-stamped')).to_have_count(0);expect(passport.locator('.cch-message')).to_contain_text('الانتقال السريع')
 assert not page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').courierCompleted??false")
 print('Final lazy courier UI loads, E stamps first stop, quick jump cancels; no reward for one stamp.')
 b.close()
