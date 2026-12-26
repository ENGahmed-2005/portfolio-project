from playwright.sync_api import sync_playwright,expect
from PIL import Image,ImageChops,ImageStat
from pathlib import Path
import os,base64,math,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def save(page,loc,path):
 with page.expect_download(timeout=45000) as dl:loc.click()
 d=dl.value;d.save_as(path);return d.suggested_filename
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);results=[]
 for w,lang,tier in [(1280,'ar','lite'),(390,'en','lite'),(320,'ar','lite'),(1280,'en','hd')]:
  mobile=w<500;page=b.new_page(viewport={'width':w,'height':900 if not mobile else 844},device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce',accept_downloads=True);req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)));page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
  page.locator('[data-scenery="overlook"]').click();expect(cv).to_have_attribute('data-player-x','-116.15');page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=30000);page.locator('[data-photo-axis="yaw"]').fill('30');expect(cv).to_have_attribute('data-photo-yaw','30');page.locator('[data-photo-axis="distance"]').fill('16');page.locator('[data-photo-axis="height"]').fill('7');page.locator('[data-photo-axis="fov"]').fill('43');expect(cv).to_have_attribute('data-photo-fov','43');expect(cv).to_have_attribute('data-photo-confirmed','true');
  if mobile:page.locator('[data-photo-panel]').click()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');button=page.locator('[data-photo-story]');expect(button).to_be_enabled();assert button.bounding_box()['width']<=w
  state=lambda:cv.evaluate('(c)=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelDistance,c.dataset.travelEpoch,c.dataset.photoMode,c.dataset.photoYaw]');before=state();progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");key=f'{tier}-{w}-{lang}';raw=OUT/f'raw-{key}.png';story=OUT/f'story-{key}.png';save(page,page.locator('[data-photo-capture]'),raw);expect(button).to_be_enabled();name=save(page,button,story);assert name.startswith('AMK-Creative-City-Story-'),name;expect(button).to_be_enabled();expect(page.locator('.cph-message')).to_contain_text('بطاقة' if lang=='ar' else 'Portrait card');shot(page,f'photo-card-control-{key}.png');assert state()==before;assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  rawim=Image.open(raw).convert('RGB');card=Image.open(story).convert('RGB');assert card.size==(1080,1920);rw,rh=rawim.size;scale=min(960/rw,900/rh);fw=int(math.floor(rw*scale+.5));fh=int(math.floor(rh*scale+.5));x=int(math.floor((1080-fw)/2+.5));y=int(math.floor(965-fh/2+.5));expected=rawim.resize((fw,fh),Image.Resampling.BILINEAR);actual=card.crop((x,y,x+fw,y+fh));diff=sum(ImageStat.Stat(ImageChops.difference(expected.crop((3,3,fw-3,fh-3)),actual.crop((3,3,fw-3,fh-3)))).mean)/3;print(key,'raw',rawim.size,'frame',(fw,fh),'difference',diff,flush=True);assert diff<15,diff
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');assert not err,err;assert not any('/api/' in r for r in req);assert tier!='lite' or not any('/models/' in r for r in req);results.append(dict(key=key,raw=rawim.size,frame=(fw,fh),averagePixelDiff=diff));page.close()
 b.close();(OUT/'story-results.json').write_text(json.dumps(results,indent=2))
