from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce')
 errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click()
 board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 expect(cv).to_have_attribute('data-simulation-active','true')
 # Explicit scrolling out of the world must suspend it; scrolling back must resume.
 page.evaluate('window.scrollTo(0,document.documentElement.scrollHeight)');expect(cv).to_have_attribute('data-simulation-active','false',timeout=30000)
 before=cv.get_attribute('data-travel-distance');page.wait_for_timeout(500);assert cv.get_attribute('data-travel-distance')==before
 board.scroll_into_view_if_needed();expect(cv).to_have_attribute('data-simulation-active','true',timeout=30000)
 board.focus();page.keyboard.down('w')
 try:page.wait_for_function("(v)=>Number(document.querySelector('canvas[data-city-canvas]').dataset.travelDistance)>Number(v)+1",arg=before,timeout=45000)
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=15000)
 after=cv.get_attribute('data-travel-distance');assert float(after)>float(before)+1 and not errs,errs
 (OUT/'visibility.json').write_text(json.dumps({'offscreen_paused':True,'before':before,'after':after,'active_on_return':True}))
 print('Actual off-screen suspension, no travel while hidden, active on return and real keyboard travel:',before,after,flush=True)
 b.close()
