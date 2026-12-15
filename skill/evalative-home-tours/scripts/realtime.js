// Flies one home's full lap with a steady virtual 30 fps clock (as a real device would), recording every tag shown.
// Usage: node realtime.js <home-id>   (env: W, H viewport; DSF device scale; FPS virtual frame rate; LIMIT wall-clock cap in ms; URL page to open)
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
  const t0 = Date.now();
  while (true) {
    await p.waitForTimeout(2000);
    const c = await p.evaluate(() => window.evalativeTime());
    if (c > LAP + 1.5 || Date.now() - t0 > +(process.env.LIMIT || 1500000)) break;
  }
  await p.waitForTimeout(3000);
  const out = await p.evaluate(() => ({ tags: window.__tags, total: document.getElementById('total-val').textContent, count: document.getElementById('count').textContent, clock: window.evalativeTime(), canvas: (() => { const c = document.querySelector('canvas'); return c ? c.width + 'x' + c.height : '?'; })(), view: innerWidth + 'x' + innerHeight }));
  await p.screenshot({ path: `${DIR}/${id}-rt-end.png` });
  console.log(id, 'LAP', LAP.toFixed(1), 'wall', ((Date.now() - t0) / 1000).toFixed(0) + 's', 'clock', out.clock.toFixed(1), 'view', out.view, 'canvas', out.canvas);
  console.log(id, 'tags', out.tags.length, JSON.stringify(out.tags));
  console.log(id, 'END total', out.total, 'count', out.count, 'errors', JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch(e => { console.log(id, 'FAIL', e.message); process.exit(1); });
