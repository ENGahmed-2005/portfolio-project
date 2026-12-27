from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
 # The game-first landing uses .game-top; the original sticky masthead
 # belongs to the separate traditional profile. Preserve that check there.
 page.goto(base+'/ar/profile/',wait_until='domcontentloaded');expect(page.locator('.masthead')).to_be_visible(timeout=30000)
 for y in [0,420,900,1300]:
  page.evaluate('(y)=>window.scrollTo({top:y,behavior:"instant"})',y);page.wait_for_timeout(100)
  r=page.locator('.masthead').bounding_box();assert abs(r['y'])<2,(y,r)
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 page.goto(base+'/ar/',wait_until='domcontentloaded');expect(page.locator('.game-top')).to_be_visible();expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');page.screenshot(path=str(out/'mobile-initial-font.png'))
 page.locator('[data-city-start="map"]').tap();expect(page.locator('.city-map-panel')).to_be_visible();page.locator('.city-map-panel').evaluate('(e)=>e.scrollTop=0');page.wait_for_timeout(350)
 page.screenshot(path=str(out/'mobile-map-font.png'))
 page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').tap();page.locator('[data-city-retry-3d]').tap();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','ready');page.locator('[data-city-start="lite"]').tap();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('[data-city-next-guide="experience"]').tap();hud=page.locator('.city-route-hud');expect(hud).to_have_attribute('data-route-status','active',timeout=40000)
 assert hud.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 page.locator('.city-stage').scroll_into_view_if_needed();page.wait_for_timeout(200);page.screenshot(path=str(out/'mobile-route-font.png'))
 hud.get_by_role('button',name='إلغاء المسار').tap();expect(hud).to_have_count(0)
 print('Sticky header remains at viewport top across scrolling; Arabic Map and real touch Lite route fit mobile without horizontal overflow.')
 b.close()
