from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image,ImageStat
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
# Harness only: record whether actual canvas width/height setter and
# renderer-completed frame count occur in the same JS task; no fake input.
probe="""(()=>{window.__qualityCanvasResizes=[];for(const k of ['width','height']){const d=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,k);Object.defineProperty(HTMLCanvasElement.prototype,k,{configurable:d.configurable,enumerable:d.enumerable,get:d.get,set(v){const mine=this.hasAttribute('data-city-canvas'),prior=Number(this.dataset.renderCount||0),tier=this.dataset.qualityTier,old=d.get.call(this);d.set.call(this,v);if(mine&&tier&&prior>0){const c=this;queueMicrotask(()=>window.__qualityCanvasResizes.push({axis:k,old,value:v,tier,before:prior,after:Number(c.dataset.renderCount||0),reason:c.dataset.renderScaleReason}))}}})}})()"""
def wait(page,cond,timeout=120000):page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+cond+"}",timeout=timeout)
def shot(page,name,cv):
 page.locator('[data-city-quality-toggle]').scroll_into_view_if_needed();c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
 im=Image.open(OUT/name).convert('RGB');r=cv.bounding_box();x0=max(0,int(r['x']+r['width']*.18));x1=min(im.width,int(r['x']+r['width']*.82));y0=max(0,int(r['y']+r['height']*.25));y1=min(im.height,int(r['y']+r['height']*.72));assert max(ImageStat.Stat(im.crop((x0,y0,x1,y1))).stddev)>15
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for width,lang in [(1280,'ar'),(390,'en')]:
  m=width<500;page=b.new_page(viewport={'width':width,'height':900 if not m else 844},is_mobile=m,has_touch=m,device_scale_factor=1,reduced_motion='reduce');page.add_init_script(probe);errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');start=page.locator('[data-city-start="lite"]');start.tap() if m else start.click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);base=float(cv.get_attribute('data-pixel-ratio'))
  if m:
   j=page.locator('.city-joystick');page.wait_for_function("()=>{const e=document.querySelector('.city-joystick'),r=e?.getBoundingClientRect();return r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height*.24))}",timeout=30000);r=j.bounding_box();c=page.context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']*.24,'id':1}]})
  else:stage.focus();page.keyboard.down('w')
  try:wait(page,"+d.pixelRatio<"+str(base-.025)+"&&+d.renderScaleAdjustments>0")
  finally:
   if m:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
   else:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);lower=float(cv.get_attribute('data-pixel-ratio'));assert lower<base
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')");page.evaluate("window.__qualityCanvasResizes=[]")
  toggle=page.locator('[data-city-quality-toggle="lite"]');toggle.tap() if m else toggle.click()
  expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=60000);wait(page,"+d.pixelRatio==="+str(base)+"&&d.renderScaleAdjustments==='0'")
  expect(page.locator('.city-quality-tag')).to_have_text('B')
  logs=page.evaluate('window.__qualityCanvasResizes');balanced=[v for v in logs if v['tier']=='balanced' and v['old']!=v['value']]
  assert balanced and all(v['after']>v['before'] for v in balanced),(logs,base,lower)
  shot(page,f'quality-reset-{width}.png',cv)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before;assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  report[str(width)]={'base':base,'adaptive':lower,'selected':'balanced','sameTask':balanced};print(width,report[str(width)],flush=True);page.close()
 (OUT/'quality-repaint.json').write_text(json.dumps(report,indent=2));b.close()
