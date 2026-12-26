from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
from PIL import Image,ImageStat
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(cv,tag):
 return {'ratio':float(cv.get_attribute('data-pixel-ratio')), 'scale':int(tag.get_attribute('data-adaptive-scale')),'label':tag.inner_text(),'tier':cv.get_attribute('data-quality-tier'),'changes':int(cv.get_attribute('data-render-scale-adjustments'))}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for width,height,mobile,lang in [(1280,900,False,'ar'),(390,844,True,'en'),(320,720,True,'ar')]:
  page=b.new_page(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');start=page.locator('[data-city-start="lite"]');start.tap() if mobile else start.click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');tag=page.locator('.city-quality-tag');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);expect(tag).to_have_attribute('data-adaptive-scale','100');base=state(cv,tag)
  if mobile:
   j=page.locator('.city-joystick');expect(j).to_be_visible();page.wait_for_function("()=>{const e=document.querySelector('.city-joystick'),r=e?.getBoundingClientRect();return r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height*.24))}",timeout=30000);r=j.bounding_box();cx=r['x']+r['width']/2;cy=r['y']+r['height']*.24;cdp=page.context.new_cdp_session(page);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy,'id':1}]})
  else:stage.focus();page.keyboard.down('w')
  try:
   page.wait_for_function("()=>{const e=document.querySelector('.city-quality-tag'),c=document.querySelector('canvas[data-city-canvas]');return +e.dataset.adaptiveScale<100&&+c.dataset.renderScaleAdjustments>0}",timeout=120000)
  finally:
   if mobile:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
   else:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);page.wait_for_function("(base)=>{const c=document.querySelector('canvas[data-city-canvas]'),s=document.querySelector('.city-quality-tag');return +c.dataset.pixelRatio<base&&Math.abs(Math.round(+c.dataset.pixelRatio/base*100)-+s.dataset.adaptiveScale)<=1}",arg=base['ratio'],timeout=90000);a=state(cv,tag);assert 0<a['scale']<100 and a['tier']=='lite' and '↓' in a['label'] and str(a['scale'])+'%' in a['label'],a
  button=page.locator('[data-city-quality-toggle="lite"]');desc=button.get_attribute('aria-description');assert str(a['scale'])+'%' in desc
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
  assert tag.bounding_box()['x']>=0 and tag.bounding_box()['x']+tag.bounding_box()['width']<=width+1
  button.scroll_into_view_if_needed();shot(page,f'adaptive-{width}.png')
  im=Image.open(OUT/f'adaptive-{width}.png').convert('RGB');r=cv.bounding_box();x0=max(0,int(r['x']+r['width']*.18));x1=min(width,int(r['x']+r['width']*.82));y0=max(0,int(r['y']+r['height']*.25));y1=min(height,int(r['y']+r['height']*.72));assert x1>x0 and y1>y0;assert max(ImageStat.Stat(im.crop((x0,y0,x1,y1))).stddev)>15,'blank or stale uniform canvas'
  toggle=page.locator('[data-city-quality-toggle="lite"]');toggle.tap() if mobile else toggle.click();expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=60000);expect(tag).to_have_attribute('data-adaptive-scale','100',timeout=30000);assert tag.inner_text()=='B'
  assert not errors,errors;report[str(width)]={'before':base,'after':a,'description':desc,'resetTag':tag.inner_text()};print(width,report[str(width)],flush=True);page.close()
 (OUT/'adaptive-indicator.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));b.close()
