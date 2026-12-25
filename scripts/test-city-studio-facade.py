from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,base64,re,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
AFTER=os.environ.get('STUDIO_AFTER')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,board):
 board.scroll_into_view_if_needed();page.wait_for_timeout(450)
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def ready(page,tier):
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000)
 board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 if tier=='hd':
  expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
  expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
 page.get_by_role('button',name='انتقال سريع إلى استوديو AMK').click()
 expect(cv).to_have_attribute('data-player-x','-8.00');expect(cv).to_have_attribute('data-player-z','-33.00')
 page.wait_for_timeout(450)
 return board,cv
def photo(page,cv,name,distance=14,height=5,fov=55):
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
 page.locator('[data-photo-axis="yaw"]').fill('0');page.locator('[data-photo-axis="distance"]').fill(str(distance));page.locator('[data-photo-axis="height"]').fill(str(height));page.locator('[data-photo-axis="fov"]').fill(str(fov))
 with page.expect_download(timeout=30000) as e:page.locator('[data-photo-capture]').click()
 e.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('(c)=>[c.width,c.height]'));assert len(set(im.convert('RGB').resize((64,64)).getdata()))>70
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
  req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  board,cv=ready(page,tier)
  if AFTER:
   expect(cv).to_have_attribute('data-studio-visible','yes')
   assert 1000<int(cv.get_attribute('data-studio-triangles'))<11000
   expect(cv).to_have_attribute('data-floating-labels-hidden',re.compile('project-process:near-station'))
   expect(cv).to_have_attribute('data-camera-confirmed','true')
   assert float(cv.get_attribute('data-camera-arm'))>=12,cv.get_attribute('data-camera-arm')
  shot(page,'studio-'+tier+'.png',board);print(tier,'actual scene capture',flush=True)
  if tier=='hd':
   photo(page,cv,'studio-hd-photo.png')
   if AFTER:
    photo(page,cv,'studio-hd-wide.png',17,6,59)
    page.locator('[data-city-light="morning"]').click();expect(cv).to_have_attribute('data-light-mode','sunset');photo(page,cv,'studio-hd-golden.png')
  if AFTER:
   # Actual station action from the preserved bay opens the real lab, not a new synthetic panel.
   board.focus();page.keyboard.press('e');expect(page.locator('.studio-lab')).to_be_visible(timeout=30000)
   expect(page.locator('.studio-lab .sl-preview')).to_have_attribute('data-grid','3')
   page.locator('.studio-lab button').filter(has_text='390px').click();expect(page.locator('.studio-lab .sl-preview')).to_have_attribute('data-viewport','390')
   page.locator('.studio-lab .sl-fix input').nth(1).check();expect(page.locator('.studio-lab .sl-preview')).to_have_attribute('data-grid','1')
   shot(page,'studio-lab-'+tier+'.png',page.locator('.studio-lab'))
   page.keyboard.press('Escape');expect(page.locator('.studio-lab')).to_have_count(0)
  assert not err,err
  if tier=='lite':assert not any('/models/' in u for u in req)
  page.close()
 b.close()
