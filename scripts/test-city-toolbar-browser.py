"""Actual bilingual SVG toolbar, interaction and touch bounds. No live service."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ["CITY_BASE"];OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
ARGS=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"]
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send("Page.captureScreenshot",{"format":"png","fromSurface":True})["data"]));c.detach()
def names(page):
 rows=page.locator(".city-tools button:visible").evaluate_all("""buttons=>buttons.map(b=>{const svg=b.querySelector('svg[data-city-tool-glyph]'),r=b.getBoundingClientRect();return {name:b.getAttribute('aria-label'),title:b.title,glyph:svg?.dataset.cityToolGlyph,hidden:svg?.getAttribute('aria-hidden'),focusable:svg?.getAttribute('focusable'),width:r.width,height:r.height,x:r.x,right:r.right,disabled:b.disabled}})""")
 assert rows and all(row["name"] and row["title"] and row["glyph"] and row["hidden"]=="true" and row["focusable"]=="false" for row in rows),rows
 assert len({row["glyph"] for row in rows})==len(rows),rows
 assert all(row["width"]>0 and row["height"]>0 and row["x"]>=-1 and row["right"]<=page.viewport_size["width"]+1 for row in rows),rows
 assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
 return rows
def pos(cv):return cv.evaluate("c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch,c.dataset.travelDistance]")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=ARGS);result={}
 for width,lang in [(1280,"en"),(390,"ar"),(320,"en")]:
  m=width<500
  page=b.new_page(viewport={"width":width,"height":844 if m else 900},is_mobile=m,has_touch=m,device_scale_factor=1,reduced_motion="reduce")
  req=[];errors=[];page.on("request",lambda r:req.append(r.url));page.on("pageerror",lambda e:errors.append(str(e)))
  page.goto(BASE+("/ar/" if lang=="ar" else "/"),wait_until="domcontentloaded")
  action=lambda l:l.tap() if m else l.click()
  stage=page.locator(".city-stage");action(page.locator('[data-city-start="map"]'));expect(stage).to_have_attribute("data-city-mode","map")
  map_rows=names(page);assert {r["glyph"] for r in map_rows} in [{"sound","mixer","map"},{"muted","mixer","map"}],map_rows
  assert page.locator("canvas[data-city-canvas]").count()==0 and not any("/models/" in u for u in req)
  page.locator(".city-topbar").scroll_into_view_if_needed();shot(page,f"map-{width}.png")
  glyph=lambda g:page.locator(f'.city-tools button:has([data-city-tool-glyph="{g}"])')
  sound=page.locator(".city-tools button:has([data-city-tool-glyph='sound'],[data-city-tool-glyph='muted'])")
  old=sound.get_attribute("aria-pressed");action(sound);expect(sound).to_have_attribute("aria-pressed","false" if old=="true" else "true");expect(sound.locator("svg")).to_have_attribute("data-city-tool-glyph","muted" if old=="true" else "sound");action(sound);expect(sound).to_have_attribute("aria-pressed",old)
  action(glyph("mixer"));expect(page.locator(".city-mixer")).to_be_visible();action(glyph("mixer"));expect(page.locator(".city-mixer")).to_have_count(0)
  action(page.locator('[data-city-prepare-world]'));expect(page.locator('[data-city-prepare-world]')).to_have_attribute("data-city-prepare-world","ready",timeout=120000)
  action(page.locator('[data-city-prepare-world="ready"]'));expect(stage).to_have_attribute("data-city-mode","world",timeout=120000)
  cv=page.locator("canvas[data-city-canvas]");expect(cv).to_be_visible();before=pos(cv)
  if m:expect(page.locator(".city-tools")).to_have_attribute("data-city-tools","compact");action(page.locator("[data-city-tools-toggle]"))
  initial=names(page);assert len(initial)==14 and "tools" in {r["glyph"] for r in initial},initial
  # User-selected time/weather controls have intentionally different icons.
  for g,n in [("morning","sunset"),("sunset","night"),("night","morning")]:
   action(glyph(g));expect(cv).to_have_attribute("data-light-mode",n);expect(glyph(n)).to_be_visible()
  for g,n in [("clear","overcast"),("overcast","rain"),("rain","clear")]:
   action(glyph(g));expect(cv).to_have_attribute("data-weather-mode",n);expect(glyph(n)).to_be_visible()
  action(glyph("follow"));panel=page.locator("#city-follow-options");expect(panel).to_be_visible();action(panel.locator('[data-city-follow-choice="wide"]'));expect(cv).to_have_attribute("data-follow-preset","wide");expect(panel).to_have_count(0)
  action(glyph("aerial"));expect(glyph("aerial")).to_have_attribute("aria-pressed","true");action(glyph("aerial"));expect(glyph("aerial")).to_have_attribute("aria-pressed","false")
  action(glyph("map"));panel=page.locator(".city-map-panel");expect(panel).to_be_visible();action(panel.locator('button[aria-label="Close map"],button[aria-label="أغلق الخريطة"]'));expect(panel).to_have_count(0)
  action(glyph("pause"));dialog=page.locator("[data-city-pause-open]");expect(dialog).to_be_visible();expect(cv).to_have_attribute("data-simulation-paused","true");action(dialog.locator("[data-city-pause-resume]"));expect(dialog).not_to_be_visible();expect(cv).to_have_attribute("data-simulation-paused","false")
  # Photo mode opens, no capture/upload. No scene mutation.
  action(glyph("photo"));expect(stage).to_have_attribute("data-city-photo","yes");action(glyph("photo"));expect(stage).to_have_attribute("data-city-photo","no")
  if m:page.evaluate("()=>{HTMLElement.prototype.requestFullscreen=function(){return Promise.reject(new Error('test native denial'))}}")
  action(glyph("full"));expect(glyph("exit")).to_be_visible();expect(glyph("exit")).to_have_attribute("aria-pressed","true")
  if m:expect(page.locator(".city-experience")).to_have_attribute("data-city-fullscreen-mode","expanded",timeout=20000)
  else:page.wait_for_function("!!document.fullscreenElement",timeout=20000)
  final=names(page);shot(page,f"fullscreen-{width}.png");action(glyph("exit"));expect(glyph("full")).to_be_visible()
  assert pos(cv)==before,(pos(cv),before)
  assert not errors,errors;assert not any("/models/" in u or "/api/" in u for u in req),req
  result[str(width)]={"language":lang,"mapButtons":map_rows,"worldButtons":initial,"fullscreenButtons":final,"positionUnchanged":True,"touchEmulation":m}
  print(width,lang,"accessible icons, state transitions, fullscreen, no model or API",flush=True);page.close()
 (OUT/"toolbar.json").write_text(json.dumps(result,indent=2,ensure_ascii=False));b.close()
