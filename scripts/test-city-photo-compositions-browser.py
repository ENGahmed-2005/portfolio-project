from playwright.sync_api import sync_playwright,expect
from PIL import Image,ImageChops,ImageStat
from pathlib import Path
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
PRESETS={'panorama':('-24','20','5.5','63','player'),'street':('-24','10','2.5','41','player'),'roadster':('135','7','2.5','31','car')}
def state(cv):
 return cv.evaluate("(c)=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelDistance,c.dataset.travelEpoch,c.dataset.playerMode]")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def pose(page,cv,key):
 btn=page.locator(f'[data-photo-composition={key}]');btn.click();y,d,h,f,subject=PRESETS[key]
 expect(btn).to_have_attribute('aria-pressed','true');expect(cv).to_have_attribute('data-photo-yaw',y);expect(cv).to_have_attribute('data-photo-height',h);expect(cv).to_have_attribute('data-photo-fov',f);expect(cv).to_have_attribute('data-photo-subject',subject);expect(page.locator('[data-photo-axis=distance]')).to_have_value(d);expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=30000)
def raw(page,cv,name):
 with page.expect_download(timeout=90000) as evt:page.locator('[data-photo-capture]').click()
 path=OUT/name;evt.value.save_as(path);im=Image.open(path).convert('RGB');assert im.size==tuple(cv.evaluate('(c)=>[c.width,c.height]'));assert len(set(im.resize((64,64)).getdata()))>70
 return path
def open_photo(page,cv):
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(page.locator('.city-photo-hud')).to_be_visible(timeout=30000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);results=[]
 variant=os.getenv('CITY_PHOTO_VARIANT','all');assert variant in ('all','lite','lite320','hd-roadster')
 targets=[(1280,'ar','hd'),(390,'en','lite')] if variant=='all' else [(390,'en','lite')] if variant=='lite' else [(320,'ar','lite')] if variant=='lite320' else [(1280,'ar','hd')]
 for w,lang,tier in targets:
  mob=w<500;ctx=b.new_context(viewport={'width':w,'height':844 if mob else 900},has_touch=mob,is_mobile=mob,reduced_motion='reduce',accept_downloads=True);page=ctx.new_page();page.set_default_timeout(90000);req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator(f'[data-city-start={tier}]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':
   expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=120000)
  if variant!='hd-roadster':
   page.locator('[data-scenery=overlook]').click();expect(cv).to_have_attribute('data-player-x','-116.15');before=state(cv);p0=progress(page);open_photo(page,cv);page.locator('[data-photo-axis=exposure]').fill('0.25');expect(cv).to_have_attribute('data-photo-exposure','0.25')
   pose(page,cv,'panorama');expect(cv).to_have_attribute('data-photo-exposure','0.25');expect(cv).to_have_attribute('data-light-mode','morning')
   grid=page.locator('[data-photo-grid]');expect(grid).to_have_attribute('aria-pressed','true');expect(page.locator('[data-photo-composition-grid]')).to_be_visible();grid.click();expect(grid).to_have_attribute('aria-pressed','false');expect(page.locator('[data-photo-composition-grid]')).to_have_count(0)
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert state(cv)==before and progress(page)==p0
   if mob:page.locator('[data-photo-panel]').click()
   pic=raw(page,cv,f'panorama-{tier}.png');page.screenshot(path=str(OUT/f'panorama-ui-{tier}.png'))
   if mob:page.locator('[data-photo-panel]').click()
   pose(page,cv,'street');expect(cv).to_have_attribute('data-photo-exposure','0.25');pic2=raw(page,cv,f'street-{tier}.png');assert pic.read_bytes()!=pic2.read_bytes()
   page.locator('[data-photo-axis=yaw]').fill('-21');expect(page.locator('[data-photo-composition=street]')).to_have_attribute('aria-pressed','false')
   assert state(cv)==before and progress(page)==p0;page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  page.locator('[data-scenery=garage]').click();expect(cv).to_have_attribute('data-player-x','12.15');before=state(cv);p0=progress(page);open_photo(page,cv);pose(page,cv,'roadster')
  expect(page.locator('[data-photo-grid]')).to_have_attribute('aria-pressed','true');r1=raw(page,cv,f'roadster-grid-{tier}.png');page.locator('[data-photo-grid]').click();expect(page.locator('[data-photo-composition-grid]')).to_have_count(0)
  r2=raw(page,cv,f'roadster-clean-{tier}.png');im=Image.open(r1).convert('RGB');im2=Image.open(r2).convert('RGB');diff=sum(ImageStat.Stat(ImageChops.difference(im,im2)).mean)/3;assert diff<3,diff
  page.locator('[data-photo-panel]').click();expect(page.locator('.cph-panel')).to_have_count(0)
  with page.expect_download(timeout=90000) as evt:page.locator('[data-photo-story]').click()
  path=OUT/f'roadster-story-{tier}.png';evt.value.save_as(path);assert Image.open(path).size==(1080,1920)
  assert state(cv)==before and progress(page)==p0;page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');assert not errs,errs;assert not any('/api/' in u for u in req);assert tier!='lite' or not any('/models/' in u for u in req)
  results.append({'width':w,'tier':tier,'png':im.size,'gridRawMeanDifference':diff,'noMutation':True,'storySize':[1080,1920]});print(tier,variant,'actual compositions and grid-independent real raw PNG, story and unchanged state',im.size,diff,flush=True);ctx.close()
 b.close();(OUT/'composition-results.json').write_text(json.dumps(results,indent=2))
