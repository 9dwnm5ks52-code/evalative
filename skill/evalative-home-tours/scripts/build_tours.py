# Builds $EVALATIVE_DIR/evalative-tours.html (default /home/user/evalative): the current index.html plus a home picker.
# Usage: python3 build_tours.py configs.json [out]
import sys, json, re, html, os
D = os.environ.get('EVALATIVE_DIR', '/home/user/evalative')
CFG = json.load(open(sys.argv[1]))
OUT = sys.argv[2] if len(sys.argv) > 2 else D + '/evalative-tours.html'
s = open(D + '/index.html').read()
def sub(a, b):
    global s
    assert s.count(a) == 1, ('NOT FOUND' if s.count(a) == 0 else 'MULTIPLE', a[:80]); s = s.replace(a, b)

# penthouse = the original tour, kept exactly
i0 = s.index('const PATH = ['); i1 = s.index('];', i0) + 2
j0 = s.index('const ITEMS = ['); j1 = s.index('];', j0) + 2
path_js = s[i0 + len('const PATH = '):i1 - 1]; items_js = s[j0 + len('const ITEMS = '):j1 - 1]
pent = ('{ id: "penthouse", name: "Skyline Penthouse",\n'
        '  listing: { title: "Skyline Penthouse", facts: ["41st floor", "2 bedrooms", "2,150 sq ft"], price: "$4,850,000" },\n'
        '  credit: { text: "3D scene: Residence by Gezin Studio, CC BY 4.0, via SuperSplat", url: "https://superspl.at/scene/79758e9e" },\n'
        '  scene: { contentUrl: "https://d28zzqy0iyovbz.cloudfront.net/79758e9e/v1/lod-meta.json", rotation: [0, 0, 180] },\n'
        '  lap: 34,\n  path: ' + path_js + ',\n  items: ' + items_js + ' }')
# "Fly it yourself" limits per home: s = scene units per metre (scales speed and reach), y = lowest and highest camera height.
FLY = {
  '3f89bbd3': {'s': 1, 'y': [0.35, 6.5]},     # NJ ranch: floor y 0, no ceiling
  'd567cdd3': {'s': 1, 'y': [-0.62, 1.48]},   # Garden villa: floor y -0.97
  'e47d3c98': {'s': 1, 'y': [-1.15, 0.9]},    # Mediterranean villa: floor y about -1.53
  'ef1dc612': {'s': 3, 'y': [2.5, 9.5]},      # The Grange: 3 units per metre, floor 1.4, ceiling 11.5
  '14b75b49': {'s': 5.4, 'y': [-5.6, 3.5]},   # Apartment: 5.4 units per metre, floor -7.5, ceiling 5.4
}
for c in CFG:
    if c['id'] in FLY: c['fly'] = FLY[c['id']]
# A config with id "penthouse" replaces the tour copied from index.html (index.html itself is never changed).
over = [c for c in CFG if c['id'] == 'penthouse']
if over: pent = json.dumps(over[0], ensure_ascii=False)
CFG = [c for c in CFG if c['id'] != 'penthouse']
others = ',\n'.join(json.dumps(c, ensure_ascii=False) for c in CFG)
houses_js = '// ---- Homes: each is a real 3D scan with its own drone route and priced furniture ----\nconst HOUSES = [\n' + pent + (',\n' + others if others else '') + '\n];\n' + \
'''const HOME = HOUSES.find((h) => h.id === new URLSearchParams(location.search).get("home")) || HOUSES[0];
const LAP = HOME.lap || 34;
const FLY = HOME.fly || { s: 1, y: [0.35, 2.45] };   // manual flight: scene scale and height limits
'''
s = s[:i0] + 'const PATH = HOME.path;\n' + s[i1:]
j0 = s.index('const ITEMS = ['); j1 = s.index('];', j0) + 2
s = s[:j0] + 'const ITEMS = HOME.items;' + s[j1:]
sub('const LAP = 34;\n', houses_js)

# scene, rotation, progress host
sub('const SCENE_HOST = "d28zzqy0iyovbz.cloudfront.net";', 'const SCENE_HOST = new URL(HOME.scene.contentUrl, location.href).host;')
sub('const asset = new pc.Asset("home", "gsplat", { url: "https://d28zzqy0iyovbz.cloudfront.net/79758e9e/v1/lod-meta.json" });',
    'const asset = new pc.Asset("home", "gsplat", { url: HOME.scene.contentUrl });')
sub('  home.setLocalEulerAngles(0, 0, 180);', '  home.setLocalEulerAngles(...(HOME.scene.rotation || [0, 0, 180]));')

# listing card + credit filled from the chosen home
sub('<div class="title">Skyline Penthouse</div>', '<div class="title" id="ls-title">Skyline Penthouse</div>')
sub('<div class="facts"><span>41st floor</span><span>2 bedrooms</span><span>2,150 sq ft</span></div>', '<div class="facts" id="ls-facts"><span>41st floor</span><span>2 bedrooms</span><span>2,150 sq ft</span></div>')
sub('<div class="price">$4,850,000</div>', '<div class="price" id="ls-price">$4,850,000</div>')
sub('<p>Fly through your next home.</p>', '<p>Fly through your next home.</p>\n    <div class="homes" id="homes" role="group" aria-label="Choose a home"></div>')
sub('const $ = (id) => document.getElementById(id);', '''const $ = (id) => document.getElementById(id);
// Fill the page for the chosen home and build the home picker (each choice reloads the page with ?home=id).
(function setupHome() {
  $("ls-title").textContent = HOME.listing.title;
  $("ls-facts").replaceChildren(...HOME.listing.facts.map((f) => { const sp = document.createElement("span"); sp.textContent = f; return sp; }));
  $("ls-price").textContent = HOME.listing.price;
  const cr = $("credit"); cr.textContent = "";
  const a = document.createElement("a"); a.href = HOME.credit.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = HOME.credit.text;
  cr.appendChild(a);
  const box = $("homes");
  HOUSES.forEach((h) => {
    const b = document.createElement("a"); b.className = "home-chip"; b.textContent = h.name;
    b.href = "?home=" + encodeURIComponent(h.id); if (h === HOME) b.setAttribute("aria-current", "true");
    box.appendChild(b);
  });
  document.title = "Evalative · " + HOME.name;
})();''')
sub('  @media (max-width: 640px) {', '''  /* Home picker on the intro screen */
  .homes { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 640px; margin: -18px auto 30px; }
  .home-chip { display: inline-flex; align-items: center; height: 34px; padding: 0 14px; border-radius: 999px; border: 1px solid rgba(242,239,233,.24); color: rgba(242,239,233,.8); font-size: 13px; text-decoration: none; transition: border-color 160ms var(--ease), color 160ms var(--ease), background-color 160ms var(--ease); }
  .home-chip:hover { border-color: var(--white); color: var(--white); }
  .home-chip[aria-current="true"] { background: var(--accent); border-color: var(--accent); color: var(--black); font-weight: 600; }
  @media (max-width: 640px) {''')
# manual flight uses the chosen home's scale and height limits
sub('const speed = keys.has("shift") ? 3.4 : 1.7;', 'const speed = (keys.has("shift") ? 3.4 : 1.7) * FLY.s;')
sub('pos.y = Math.max(0.35, Math.min(2.45, pos.y + vel.y * dt));', 'pos.y = Math.max(FLY.y[0], Math.min(FLY.y[1], pos.y + vel.y * dt));')
sub('if (pos.distance(v.set(back[0], back[1], back[2])) < 2) {', 'if (pos.distance(v.set(back[0], back[1], back[2])) < 2 * FLY.s) {')
sub('window.evalativeTime = () => clock;                        // for rehearsing and tests', 'window.evalativeTime = () => clock;                        // for rehearsing and tests\nwindow.evalativeCamPos = () => [pos.x, pos.y, pos.z];      // for tests\nwindow.evalativeProbe = (i) => { const p3 = new pc.Vec3(...ITEMS[i].at), s3 = new pc.Vec3(); cam.camera.worldToScreen(p3, s3); const c = document.getElementById("card"); const r = c && c.classList.contains("on") ? c.getBoundingClientRect() : null; return { x: s3.x, y: s3.y, z: s3.z, d: p3.distance(cam.getPosition()), w: innerWidth, h: innerHeight, card: r && [r.left, r.top, r.right, r.bottom], room: document.getElementById("room").textContent, tag: document.getElementById("tag").classList.contains("on") ? document.getElementById("tag-name").textContent : "" }; };   // for tests')
sub('const lim = manual ? 5.2 : 4.4, wideView', 'const lim = manual ? 5.2 * FLY.s : (HOME.tagRange || 4.4), wideView')   # tagRange: autopilot tag reach in scene units (default 4.4)
# HUD readings stay legible over bright windows (some scans have blown-out windows)
sub('  .read, .rec { text-shadow: 0 1px 3px rgba(0,0,0,.8); }', '  .read, .rec { text-shadow: 0 1px 3px rgba(0,0,0,.85), 0 0 14px rgba(0,0,0,.55); }')
open(OUT, 'w').write(s)
print('wrote', OUT, len(s), 'homes:', 1 + len(CFG))
