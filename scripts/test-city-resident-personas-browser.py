"""Actual three distinct authored fictional residents, bilingual & mobile."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def pos(cv):return cv.evaluate('c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch,c.dataset.travelDistance]')
def visit(page,board,cv,scenery,x,z,lang,mobile,key,name,role,topic,link):
 act=lambda loc:loc.tap(timeout=90000) if mobile else loc.click(timeout=90000)
 act(page.locator(f'[data-scenery="{scenery}"]'));expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 # With reduced motion the market resident stays at the authored z=34.5.
 # Physically walk from the bay until the NPC is genuinely in talk range.
 if scenery=='market':
  board.focus();page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-resident-near',key,timeout=90000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000)
 expect(cv).to_have_attribute('data-resident-near',key,timeout=90000)
 talk=page.locator('[data-resident-talk="yes"]');expect(talk).to_contain_text(name)
 before=page.evaluate("localStorage.getItem('amk-city-progress-v2')");origin=pos(cv);board.scroll_into_view_if_needed()
 if mobile:act(talk)
 else:board.focus();page.keyboard.press('t')
 dialog=page.locator('.host-chat');expect(dialog).to_be_visible(timeout=90000);expect(dialog).to_have_attribute('data-host-resident',key);expect(dialog.locator('h2')).to_contain_text(name);expect(dialog.locator('h2')).to_contain_text(role);expect(dialog.locator('h2')).to_contain_text('شخصية خيالية' if lang=='ar' else 'Fictional resident')
 expect(cv).to_have_attribute('data-simulation-paused','true',timeout=90000);expect(dialog.locator('[data-topic]')).to_have_count(3)
 act(dialog.locator('[data-topic="2"]'));expect(dialog.locator('[data-topic="2"]')).to_contain_text(topic);expect(dialog.locator('[data-topic="2"]')).to_have_attribute('aria-pressed','true');expect(dialog.locator('a')).to_have_attribute('href',link)
 assert page.request.get(BASE+link.split('#')[0]).status==200
 bounds=dialog.evaluate("""d=>{const r=d.getBoundingClientRect();return {w:r.width,x:r.x,right:r.right,y:r.y,bottom:r.bottom,modal:d.matches(':modal'),focused:d.contains(document.activeElement),width:innerWidth,height:innerHeight,scroll:document.documentElement.scrollWidth}}""")
 assert bounds['modal'] and bounds['focused'] and bounds['x']>=0 and bounds['right']<=bounds['width'] and bounds['y']>=0 and bounds['bottom']<=bounds['height'] and bounds['scroll']<=bounds['width']+2,bounds
 shot(page,f'{lang}-{key}.png')
 if mobile:act(dialog.locator('[data-host-close]'))
 else:page.keyboard.press('Escape')
 expect(dialog).to_have_count(0,timeout=90000);expect(cv).to_have_attribute('data-simulation-paused','false',timeout=90000)
 assert pos(cv)==origin and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
 return bounds
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for lang,mobile in [('ar',False),('en',True)]:
  page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');board=page.locator('.city-stage');cv=board.locator('canvas[data-city-canvas]')
  action=lambda loc:loc.tap(timeout=90000) if mobile else loc.click(timeout=90000)
  action(page.locator('[data-city-start="lite"]'));expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
  if lang=='ar':
   cases=[('coast','-122.00','44.00','harbour','نادر','حكّاء الميناء','أين أجد المشاريع؟','/ar/profile/#work'),('market','-84.23','38.85','market-west','مراد','عامل مقهى في القصة','كيف نتابع الطلب؟','/ar/work/menupilot/')]
  else:cases=[('coast','-122.00','44.00','harbour','Nader','Harbour storyteller','Where are the projects?','/profile/#work')]
  for scenery,x,z,key,name,role,topic,link in cases:
   report[lang+'-'+key]=visit(page,board,cv,scenery,x,z,lang,mobile,key,name,role,topic,link);print(lang,key,report[lang+'-'+key],flush=True)
  assert not errs,errs;assert not any('/models/' in u for u in req),req;page.close()
 b.close();(OUT/'personas.json').write_text(json.dumps(report,indent=2));print('PASS actual distinct resident identities, roles, verified local destinations, native focus, no new progress or models',flush=True)
