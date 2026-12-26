from playwright.sync_api import sync_playwright,expect
from PIL import Image,ImageStat
from pathlib import Path
import os,json,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def state(c):
 return [c.get_attribute('data-'+a) for a in ('player-x','player-z','travel-epoch','travel-distance','player-mode')]
def png(page,name):
 with page.expect_download(timeout=90000) as d:page.locator('[data-photo-capture]').click(timeout=90000)
 d.value.save_as(out/name)
 img=Image.open(out/name).convert('L');return round(ImageStat.Stat(img).mean[0],2)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args);results={}
 for quality,mobile in [('hd',False),('lite',True)]:
  page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True,has_touch=mobile,is_mobile=mobile);errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
  page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click(timeout=60000);expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);c=page.locator('canvas[data-city-canvas]')
  page.set_default_timeout(90000)
  if quality=='hd':
   expect(c).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
   expect(c).to_have_attribute('data-pbr-materials','4',timeout=120000)
   expect(c).to_have_attribute('data-car-model','tesla-roadster',timeout=120000)
   page.locator('[data-scenery="overlook"]').click(timeout=90000);expect(c).to_have_attribute('data-player-x','-116.15')
  print(quality,'ready',flush=True)
  old=state(c);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.locator('[data-city-photo-toggle]').click();expect(c).to_have_attribute('data-photo-mode','yes');expect(c).to_have_attribute('data-photo-exposure','0');expect(c).to_have_attribute('data-render-exposure','0.960')
  page.locator('[data-photo-axis="exposure"]').fill('-1');expect(c).to_have_attribute('data-render-exposure','0.480');print(quality,'low exposure ready',flush=True);low=png(page,quality+'-exposure-low.png');print(quality,'low PNG',low,flush=True)
  page.locator('[data-photo-axis="exposure"]').fill('1');expect(c).to_have_attribute('data-render-exposure','1.920');high=png(page,quality+'-exposure-high.png')
  page.locator('[data-photo-axis="exposure"]').scroll_into_view_if_needed()
  cdp=page.context.new_cdp_session(page);capture=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(out/(quality+'-exposure-controls.png')).write_bytes(base64.b64decode(capture['data']));cdp.detach()

  assert high>low+8,(low,high);assert state(c)==old
  page.locator('[data-photo-reset]').click();expect(c).to_have_attribute('data-photo-exposure','0');expect(c).to_have_attribute('data-render-exposure','0.960')
  page.locator('[data-photo-axis="exposure"]').fill('0.5');expect(c).to_have_attribute('data-photo-exposure','0.5')
  page.locator('[data-photo-close]').click();expect(c).to_have_attribute('data-photo-mode','no');expect(c).to_have_attribute('data-render-exposure','0.960')
  if quality=='hd':
   page.locator('[data-city-photo-toggle]').click();expect(c).to_have_attribute('data-photo-mode','yes')
   page.locator('[data-photo-light]').click();expect(c).to_have_attribute('data-light-mode','sunset')
   page.locator('[data-photo-light]').click();expect(c).to_have_attribute('data-light-mode','night')
   page.locator('[data-photo-axis="exposure"]').fill('-1');expect(c).to_have_attribute('data-render-exposure','0.550')
   page.locator('[data-photo-close]').click();expect(c).to_have_attribute('data-render-exposure','1.100')
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress and not errors,errors
  if mobile:
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
   assert not any('/models/' in u for u in requests),requests
  results[quality]={'low':low,'high':high,'difference':round(high-low,2)}
  page.close()
 b.close();(out/'exposure.json').write_text(json.dumps(results));print(results,flush=True)
