from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ["CITY_BASE"];OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
ARGS=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"]
split=os.getenv("CITY_CSS_SPLIT")=="1"
baseline=os.getenv("CITY_STYLE_BASELINE")
selectors=[".city-experience",".city-topbar",".city-progression",".city-stage",".city-location",".city-mini",".city-action",".city-drive",".city-next-story",".city-map-panel",".city-map-panel .city-panel-head","[data-city-search-jump]",".city-joystick",".city-mobile-actions",".city-bottom"]
props=["position","display","width","height","minHeight","maxHeight","minWidth","maxWidth","top","left","right","bottom","backgroundColor","color","padding","borderRadius","gap","gridTemplateColumns","overflowY","fontSize","boxShadow","outlineOffset"]
def styles(page):
 return page.evaluate("""({selectors,props})=>Object.fromEntries(selectors.map(s=>{const e=document.querySelector(s);if(!e)return [s,null];const c=getComputedStyle(e);return [s,Object.fromEntries(props.map(k=>[k,c[k]]))]}))""",{"selectors":selectors,"props":props})
def has_rig(page):
 return page.evaluate("""()=>Array.from(document.styleSheets).some(s=>{try{return Array.from(s.cssRules).some(r=>r.cssText.includes('--amk-hud-glass:'))}catch{return false}})""")
def shot(page,name):
 cdp=page.context.new_cdp_session(page)
 cap=cdp.send("Page.captureScreenshot",{"format":"png","fromSurface":True});(OUT/name).write_bytes(base64.b64decode(cap["data"]))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=ARGS);results={}
 for width,lang in [(1280,"en"),(390,"ar")]:
  m=width<500
  page=b.new_page(viewport={"width":width,"height":844 if m else 900},is_mobile=m,has_touch=m,device_scale_factor=1,reduced_motion="reduce")
  req=[];errors=[];page.on("request",lambda r:req.append(r.url));page.on("pageerror",lambda e:errors.append(str(e)))
  page.goto(BASE+("/ar/" if lang=="ar" else "/"),wait_until="domcontentloaded")
  action=lambda loc:loc.tap() if m else loc.click()
  stage=page.locator(".city-stage");expect(stage).to_have_attribute("data-city-mode","ready")
  assert has_rig(page)==(not split),"world-specific CSS should be absent until explicit world import"
  action(page.locator('[data-city-start="map"]'));expect(stage).to_have_attribute("data-city-mode","map")
  panel=page.locator(".city-map-panel");expect(panel).to_be_visible()
  assert has_rig(page)==(not split) and page.locator("canvas[data-city-canvas]").count()==0
  assert not any("/models/" in u for u in req)
  snapshot={"map":styles(page),"mapHasWorldRig":has_rig(page)}
  stage.scroll_into_view_if_needed();shot(page,f"map-{width}.png")
  # Direct Map preparation then normal entry: world-only CSS should load as
  # part of the explicit shared import, before any world HUD is shown.
  action(panel.locator('[data-city-prepare-world]'));expect(panel.locator('[data-city-prepare-world]')).to_have_attribute("data-city-prepare-world","ready",timeout=120000)
  assert has_rig(page),"shared world imports must load their CSS before entry"
  assert page.locator("canvas[data-city-canvas]").count()==0 and not any("/models/" in u for u in req)
  action(panel.locator('[data-city-prepare-world="ready"]'));expect(stage).to_have_attribute("data-city-mode","world",timeout=120000)
  cv=page.locator("canvas[data-city-canvas]");expect(cv).to_be_visible();assert has_rig(page)
  stage.scroll_into_view_if_needed();page.wait_for_timeout(500)
  snapshot["world"]=styles(page)
  assert snapshot["world"][".city-topbar"]["backgroundColor"]=="rgb(20, 43, 37)"
  assert snapshot["world"][".city-location"]["padding"]!="0px"
  assert not any("/models/" in u for u in req)
  shot(page,f"world-{width}.png")
  # Open running map: search/close controls and panel dimensions remain intact.
  action(page.locator(".city-mini"));expect(panel).to_be_visible()
  snapshot["overlay"]=styles(page)
  action(panel.locator('[data-city-search-jump]'));expect(panel.locator("[data-prof-search]")).to_be_focused()
  action(panel.locator('button[aria-label="Close map"],button[aria-label="أغلق الخريطة"]'));expect(panel).to_have_count(0)
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
  # Actual explicitly requested fullscreen, with a deliberately denied native
  # API on the touch-emulated context to cover the viewport-expanded fallback.
  if m:page.evaluate("()=>{HTMLElement.prototype.requestFullscreen=function(){return Promise.reject(new Error('test native denial'))}}")
  action(page.locator("[data-city-fullscreen-toggle]"))
  if m:expect(page.locator(".city-experience")).to_have_attribute("data-city-fullscreen-mode","expanded",timeout=20000)
  else:page.wait_for_function("!!document.fullscreenElement",timeout=20000)
  page.wait_for_timeout(500);snapshot["fullscreen"]=styles(page)
  rect=stage.bounding_box();assert rect and rect["width"]>width-4 and rect["height"]>300,rect
  shot(page,f"fullscreen-{width}.png")
  action(page.locator("[data-city-fullscreen-toggle]"));expect(page.locator(".city-experience")).not_to_have_attribute("data-city-fullscreen-mode","expanded")
  assert not errors,errors;assert not any("/models/" in u or "/api/" in u for u in req)
  results[str(width)]=snapshot;print(width,lang,"map, prepared world CSS, actual Lite HUD, search/close + fullscreen",flush=True);page.close()
 b.close()
 (OUT/"world-styles.json").write_text(json.dumps(results,indent=2))
 if baseline:
  old=json.loads(Path(baseline).read_text());diff=[]
  for width,record in results.items():
   for mode in ["map","world","overlay","fullscreen"]:
    for sel,new in record[mode].items():
     previous=old[width][mode][sel]
     if new is None or previous is None:
      if new!=previous:diff.append([width,mode,sel,"visibility",previous,new])
      continue
     for prop,v in new.items():
      if v!=previous[prop]:diff.append([width,mode,sel,prop,previous[prop],v])
  (OUT/"style-differences.json").write_text(json.dumps(diff,indent=2));print("STYLE differences",len(diff),flush=True);assert not diff,diff[:10]
