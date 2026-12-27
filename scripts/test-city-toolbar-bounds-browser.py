from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_TOOLBAR_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
MEASURE=r"""()=>{const tools=document.querySelector('.city-tools'),root=tools.getBoundingClientRect(),buttons=[...tools.querySelectorAll('button')].filter(b=>b.getClientRects().length&&getComputedStyle(b).display!=='none'); const bad=[],small=[],labels=[];
 const check=(b,label,r,br)=>{if(r.width>.5&&(r.left<br.left-.5||r.right>br.right+.5||r.top<br.top-.5||r.bottom>br.bottom+.5))bad.push({label,child:[r.left,r.right,r.top,r.bottom],button:[br.left,br.right,br.top,br.bottom]})};
 for(const b of buttons){const br=b.getBoundingClientRect(),label=b.getAttribute('aria-label')||b.innerText||b.title;labels.push(label);if(br.width<43.9||br.height<43.9)small.push({label,w:br.width,h:br.height});check(b,label,br,root);
  for(const n of b.childNodes){if(n.nodeType===3&&n.textContent.trim()){const range=document.createRange();range.selectNodeContents(n);for(const r of range.getClientRects())check(b,label+' text',r,br)}
   else if(n.nodeType===1){const style=getComputedStyle(n);if(style.display==='none'||style.visibility==='hidden'||style.clipPath!=='none'||style.width==='1px')continue;check(b,label+' '+n.tagName,n.getBoundingClientRect(),br);if(n.textContent.trim()&&n.tagName!=='svg'){const range=document.createRange();range.selectNodeContents(n);for(const r of range.getClientRects())check(b,label+' child text',r,br)}}}
 }
 return {width:innerWidth,document:document.documentElement.scrollWidth,toolbar:[root.left,root.right],buttons:buttons.length,small,bad,labels,mode:tools.dataset.cityTools};
}"""
def shot(page,name):
 page.locator('.city-topbar').scroll_into_view_if_needed(timeout=90000)
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def measure(page,name):
 out=page.evaluate(MEASURE);print(name,out,flush=True)
 if FINAL:
  assert not out['small'] and not out['bad'] and out['document']<=out['width']+1,out
  assert all(out['labels']),out
 return out
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for lang,w in [('ar',390),('ar',320),('en',390),('en',320)]:
  page=b.new_page(viewport={'width':w,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  cv=stage.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-camera-confirmed','true',timeout=90000)
  expect(page.locator('.city-tools')).to_have_attribute('data-city-tools','compact');page.locator('[data-city-tools-toggle]').tap();expect(page.locator('.city-tools')).to_have_attribute('data-city-tools','full')
  full=measure(page,f'{lang}-{w}-full');shot(page,f'{lang}-{w}-full.png')
  toggle=page.locator('[data-city-tools-toggle]');toggle.tap(timeout=90000);expect(page.locator('.city-tools')).to_have_attribute('data-city-tools','compact')
  compact=measure(page,f'{lang}-{w}-compact');shot(page,f'{lang}-{w}-compact.png')
  toggle.tap(timeout=90000);expect(page.locator('.city-tools')).to_have_attribute('data-city-tools','full')
  mapbutton=page.get_by_role('button',name='الخريطة' if lang=='ar' else 'Map',exact=True);mapbutton.tap(timeout=90000);expect(page.locator('.city-map-panel')).to_be_visible(timeout=90000);mapbutton.tap(timeout=90000);expect(page.locator('.city-map-panel')).to_have_count(0)
  assert not errs and not any('/models/' in u for u in req),(errs,req)
  report[f'{lang}-{w}']={'full':full,'compact':compact};page.close()
 (OUT/'toolbar-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));b.close();print('PASS toolbar measurements and actual toggle/map',flush=True)
