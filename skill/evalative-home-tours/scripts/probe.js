// Flies one home's full lap with a steady virtual 30 fps clock (as a real device would), recording every tag shown.
// Usage: node probe.js <home-id> <item-index> <from-s> <to-s>: logs where one item lands on screen during a steady-clock lap.\n// (based on realtime.js)   (env: W, H viewport; DSF device scale; FPS virtual frame rate; LIMIT wall-clock cap in ms; URL page to open)
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const id = process.argv[2], DIR = process.env.OUT || 'shots';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'] });
  // Tag rules depend on the screen box and the listing card, so test at a real desktop size (1280x720);
  // DSF 0.5 renders it at half resolution to keep the software GPU fast without changing the layout.
  const ctx = await b.newContext({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: +(process.env.DSF || 0.5) });
  await ctx.addInitScript((STEP) => {
    const realNow = performance.now.bind(performance), realRaf = window.requestAnimationFrame.bind(window);
    const F = window.__fake = { on: false, t: 0, step: STEP };
    let lastReal = -1;
    performance.now = () => (F.on ? F.t : realNow());
    window.requestAnimationFrame = (cb) => realRaf((ts) => {
      if (!F.on) return cb(ts);
      if (ts !== lastReal) { lastReal = ts; F.t += F.step; }
      cb(F.t);
    });
    window.__fakeStart = () => { F.t = realNow(); F.on = true; };
  }, 1000 / +(process.env.FPS || 30));
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('C:' + m.text().slice(0, 160)); });
  await p.goto((process.env.URL || 'file://' + (process.env.EVALATIVE_DIR || '/home/user/evalative') + '/evalative-tours.html') + '?home=' + id);
  await p.waitForFunction(() => !document.getElementById('takeoff').disabled, null, { timeout: 240000 });
  await p.evaluate(() => {
    window.__tags = [];
    new MutationObserver(() => { const n = document.getElementById('tag-name').textContent; if (n) window.__tags.push([+window.evalativeTime().toFixed(1), n]); })
      .observe(document.getElementById('tag-name'), { childList: true, characterData: true, subtree: true });
    window.__fakeStart();
    document.getElementById('takeoff').click();
  });
  const LAP = await p.evaluate(() => { const T = window.evalativeTimetable(); return T[T.length - 1]; });
  const ITEM = +process.argv[3], T0 = +process.argv[4], T1 = +process.argv[5];
  const t0 = Date.now(); let last = -1;
  while (true) {
    const r = await p.evaluate((i) => ({ c: window.evalativeTime(), ...window.evalativeProbe(i) }), ITEM);
    if (r.c > T1 || Date.now() - t0 > 1500000) break;
    if (r.c >= T0 && r.c - last >= 0.2) {
      last = r.c;
      const inBox = r.z > 0 && r.x > r.w * 0.14 && r.x < r.w * 0.86 && r.y > r.h * 0.16 && r.y < r.h * 0.86;
      const underCard = r.card && r.x - 10 < r.card[2] && r.x + 260 > r.card[0] && r.y + 40 > r.card[1] && r.y - 34 < r.card[3];
      console.log(r.c.toFixed(2), 'x%', (100 * r.x / r.w).toFixed(0), 'y%', (100 * r.y / r.h).toFixed(0), 'z', r.z.toFixed(1), 'd', r.d.toFixed(2), inBox ? 'IN' : 'out', underCard ? 'CARD' : '', r.room, '|', r.tag);
    }
    await p.waitForTimeout(120);
  }
  console.log('errors', JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch(e => { console.log(id, 'FAIL', e.message); process.exit(1); });
