// Flies one home's full lap with a steady virtual 30 fps clock (as a real device would), recording every tag shown.
// Usage: node probe-all.js <home-id> <from-s> <to-s>: logs, for every item, whether it can take a tag during a steady-clock lap.\n// (based on realtime.js)   (env: W, H viewport; DSF device scale; FPS virtual frame rate; LIMIT wall-clock cap in ms; URL page to open)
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
  const T0 = +process.argv[3], T1 = +process.argv[4], LIM = +(process.env.LIM || 4.4);
  const N = await p.evaluate(() => { let n = 0; try { while (window.evalativeProbe(n)) n++; } catch (e) {} return n; });
  console.log('items', N, 'codes: I in box and in reach, C under card, F in box but farther than', LIM, ', O off screen, B behind; number = distance');
  const t0 = Date.now(); let last = -1;
  while (true) {
    const r = await p.evaluate((n) => { const out = []; for (let i = 0; i < n; i++) out.push(window.evalativeProbe(i)); return { c: window.evalativeTime(), out }; }, N);
    if (r.c > T1 || Date.now() - t0 > 1500000) break;
    if (r.c >= T0 && r.c - last >= 0.25) {
      last = r.c;
      const q = r.out[0];
      const cells = r.out.map((o, i) => {
        const inBox = o.z > 0 && o.x > o.w * 0.14 && o.x < o.w * 0.86 && o.y > o.h * 0.16 && o.y < o.h * 0.86;
        const card = o.card && o.x - 10 < o.card[2] && o.x + 260 > o.card[0] && o.y + 40 > o.card[1] && o.y - 34 < o.card[3];
        const code = o.z <= 0 ? 'B' : !inBox ? 'O' : card ? 'C' : o.d > LIM ? 'F' : 'I';
        return i + code + o.d.toFixed(1);
      });
      console.log(r.c.toFixed(2), q.room.padEnd(13), '|', cells.join(' '), '| tag:', q.tag);
    }
    await p.waitForTimeout(100);
  }
  console.log('errors', JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch(e => { console.log(id, 'FAIL', e.message); process.exit(1); });
