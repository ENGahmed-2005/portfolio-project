from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,time,json
qa=Path(os.environ.get('CITY_QA_DIR','/tmp/amk-open-world'));qa.mkdir(parents=True,exist_ok=True)
base=os.environ.get('CITY_BASE','http://127.0.0.1:4426')
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=args)
 page=b.new_page(viewport={'width':1440,'height':950},device_scale_factor=1)
 errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
 page.add_init_script("""window.__tones=0;const o=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.__tones++;return o.apply(this,a)}""")
 page.goto(base+'/ar/',wait_until='domcontentloaded',timeout=90000);board=page.locator('.city-stage')
 expect(board).to_have_attribute('data-city-mode','ready');expect(page.locator('.city-intro a')).to_have_attribute('href','/ar/profile/')
 assert not any('/models/' in u for u in requests)
 page.screenshot(path=str(qa/'homepage-ready.png'),full_page=True)
 page.locator('[data-city-start="lite"]').click();expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 canvas=board.locator('canvas[data-city-canvas]');expect(canvas).to_have_attribute('data-player-mode','walking');expect(canvas).to_have_attribute('data-car-model','lite');assert not any('/models/' in u for u in requests)
 board.scroll_into_view_if_needed();board.screenshot(path=str(qa/'third-person.png'))
 page.wait_for_timeout(700);assert page.evaluate('window.__tones')>0
 print('root game-first, walking spawn, audio starts on entry',flush=True)
 # tap/hold movement to approach nearby code cache
 board.focus();page.keyboard.down('d')
 try:expect(page.locator('.city-action button').first).to_contain_text('صندوق الكود',timeout=15000)
 finally:page.keyboard.up('d')
 page.keyboard.press('e');expect(canvas).to_have_attribute('data-last-burst','c01',timeout=5000)
 expect(page.locator('.city-progression .city-chips').nth(1)).to_contain_text('1/12')
 board.screenshot(path=str(qa/'code-burst.png'));print('code cache burst, gained XP',flush=True)
 board.focus();page.keyboard.press('f');expect(canvas).to_have_attribute('data-player-mode','driving',timeout=10000)
 board.screenshot(path=str(qa/'chase-car.png'));page.keyboard.press('f');expect(canvas).to_have_attribute('data-player-mode','walking')
 # distant aerial
 page.locator('.city-tools button').filter(has_text='الكاميرا').click();board.screenshot(path=str(qa/'full-map.png'));page.locator('.city-tools button').filter(has_text='الكاميرا').click()
 # High quality only on request.
 page.locator('.city-tools button').filter(has_text='جودة').click();expect(canvas).to_have_attribute('data-car-model','tesla-roadster',timeout=90000);assert any('/models/amk-roadster.glb' in u for u in requests)
 board.screenshot(path=str(qa/'third-person-hd.png'))
 # New profile district in the open world.
 page.locator('.city-directory button').filter(has_text='أكاديمية المهارات').click();expect(page.locator('.city-location strong')).to_have_text('أكاديمية المهارات');page.locator('.city-action button').first.click();expect(page.locator('.city-detail h2')).to_have_text('أكاديمية المهارات');expect(page.locator('.city-detail a.city-primary')).to_have_attribute('href','/ar/profile/#skills');page.screenshot(path=str(qa/'skills-station.png'),full_page=True);page.locator('.city-detail .city-panel-head button').click()
 page.goto(base+'/ar/profile/',wait_until='domcontentloaded');expect(page.locator('#skills')).to_be_visible();expect(page.locator('#services')).to_be_visible();expect(page.locator('#archive')).to_be_visible()
 assert not errors,errors
 print('HD opt-in and all profile routes present',flush=True)
 b.close()
