from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce')
 errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 quick=page.get_by_role('button',name='Quick visit Project archive',exact=True)
 if not quick.count():
  print("quick labels",page.locator('button[aria-label*="Quick"]').evaluate_all('(els)=>els.map(x=>x.getAttribute("aria-label"))'),flush=True)
  quick=page.get_by_role('button',name='Quick visit Project archive',exact=True)
 quick.click();expect(cv).to_have_attribute('data-player-x','-51.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-71.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 page.locator('[data-city-enter-interior]').click();expect(cv).to_have_attribute('data-interior-id','archive');expect(cv).to_have_attribute('data-camera-mode','interior',timeout=30000);expect(stage).to_be_focused()
 shot(page,'archive-entry.png')
 page.keyboard.down('w')
 try:
  expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=30000)
 finally:page.keyboard.up('w')
 shot(page,'archive-desk.png')
 page.keyboard.press('e');expect(page.locator('.archive-lab')).to_be_visible(timeout=30000);shot(page,'archive-project.png')
 page.keyboard.press('Escape');expect(page.locator('.archive-lab')).not_to_be_visible();expect(cv).to_have_attribute('data-interior-id','archive')
 stage.focus();page.keyboard.down('w')
 try:expect(cv).to_have_attribute('data-path-blocked','true',timeout=30000)
 finally:page.keyboard.up('w')
 assert 894<float(cv.get_attribute('data-player-z'))<896,cv.get_attribute('data-player-z')
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');expect(cv).to_have_attribute('data-player-x','-51.00');expect(cv).to_have_attribute('data-player-z','-71.00')
 assert not any('/models/' in u for u in req),req
 assert not errs,errs
 print('actual Lite: entry, W walk, E project, Escape closes modal, desk wall collision, B exit/restored coordinates; no HD assets',flush=True)
 page.close()
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 page.get_by_role('button',name='انتقال سريع إلى معرض المشاريع').tap();expect(cv).to_have_attribute('data-player-x','-51.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-71.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);page.locator('[data-city-enter-interior]').tap();expect(cv).to_have_attribute('data-interior-id','archive');expect(cv).to_have_attribute('data-camera-mode','interior',timeout=30000);shot(page,'mobile-entry.png')
 page.locator('[data-city-interior-exit]').tap();expect(cv).to_have_attribute('data-interior-id','');expect(cv).to_have_attribute('data-player-z','-71.00')
 print('mobile emulation: touch entry/exit and restoration',flush=True);page.close();b.close()
