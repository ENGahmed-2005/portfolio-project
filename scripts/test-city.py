from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os, time
qa=Path(os.environ.get('CITY_QA_DIR','/tmp/amk-city-qa'));qa.mkdir(parents=True,exist_ok=True)
base='http://127.0.0.1:'+os.environ.get('CITY_PORT','4416')
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=args)
 page=b.new_page(viewport={'width':1440,'height':920},device_scale_factor=1)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/explore/',wait_until='domcontentloaded',timeout=90000)
 board=page.locator('.city-stage');page.locator('[data-city-start="hd"]').click();expect(board).to_have_attribute('data-city-mode','world',timeout=90000);board.scroll_into_view_if_needed()
 page.wait_for_timeout(300);board.screenshot(path=str(qa/'city-start-v2.png'))
 # Key hold and collision-aware free movement, captured via minimap position.
 dot=page.locator('.city-mini svg circle')
 old=float(dot.get_attribute('cy'))
 board.focus();page.keyboard.down('ArrowUp');page.wait_for_timeout(1350);page.keyboard.up('ArrowUp');page.wait_for_timeout(550)
 new=float(dot.get_attribute('cy'));assert new<old-2,(old,new)
 print('keyboard drive moves',old,new,flush=True)
 page.locator('.city-tools button').filter(has_text='Camera').click();expect(page.locator('.city-tools button').filter(has_text='Camera')).to_have_attribute('aria-pressed','true')
 board.screenshot(path=str(qa/'city-overview.png'))
 page.locator('.city-tools button').filter(has_text='Night').click();expect(page.locator('.city-tools button').filter(has_text='Day')).to_have_attribute('aria-pressed','true');board.screenshot(path=str(qa/'city-night.png'))
 page.locator('.city-tools button').filter(has_text='Day').click()
 for name in ['Khotwa school','MenuPilot café','Rukza library','AMK studio','The beginning','Next chapter']:
  page.locator('.city-directory button').filter(has_text=name).click()
  expect(page.locator('.city-location strong')).to_have_text(name)
  page.locator('.city-action button').first.click()
  expect(page.locator('.city-detail h2')).to_be_visible()
  assert page.locator('.city-detail a.city-primary').get_attribute('href')
  page.locator('.city-detail .city-panel-head button').click()
 print('six destinations and contact link passed',flush=True)
 expect(page.locator('.city-count b')).to_have_text('6/6')
 page.wait_for_timeout(350);page.reload(wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();expect(page.locator('.city-count b')).to_have_text('6/6')
 expect(board).to_have_attribute('data-city-mode','world',timeout=60000)
 page.locator('.city-action button').last.click();expect(page.locator('.city-location small')).to_contain_text('On foot')
 page.locator('.city-action button').last.click();expect(page.locator('.city-location small')).to_contain_text('Driving')
 page.locator('.city-bottom button').click();expect(page.locator('.city-location strong')).to_have_text('Coastal avenue')
 assert not errors,errors
 page.screenshot(path=str(qa/'desktop-en.png'),full_page=True)
 # Both home CTA and Arabic city mobile layout.
 page.goto(base+'/',wait_until='domcontentloaded');expect(page.locator('.hero-actions a').first).to_have_attribute('href','/explore/')
 page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True)
 mobile.goto(base+'/ar/explore/',wait_until='domcontentloaded');mobile.locator('[data-city-start="hd"]').click();expect(mobile.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 assert mobile.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 mobile.locator('.city-directory button').filter(has_text='مدرسة خطوة').click();expect(mobile.locator('.city-location strong')).to_have_text('مدرسة خطوة')
 mobile.locator('.city-action button').first.click();expect(mobile.locator('.city-detail h2')).to_be_visible()
 mobile.screenshot(path=str(qa/'mobile-ar.png'),full_page=True)
 print('mobile RTL passed',flush=True)
 b.close()
 # No-WebGL fallback
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-webgl','--disable-webgl2'])
 page=b.new_page(viewport={'width':390,'height':844})
 page.goto(base+'/explore/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','map',timeout=60000)
 page.locator('.city-directory button').filter(has_text='Khotwa school').click()
 expect(page.locator('.city-detail h2')).to_be_visible()
 assert page.locator('.city-detail a.city-primary').get_attribute('href')=='/work/khotwa/'
 print('no-WebGL fallback passed',flush=True)
 b.close()
