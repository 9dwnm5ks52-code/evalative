// Screenshots one item's pin position at given tour times (seek-based) and prints where the pin projects.
// Usage: node pinshot.js <page-url> <home-id> <item-index> <t1,t2,...>
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const [url, id, item, times] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 0.5 })).newPage();
  await p.goto(url + '?home=' + id);
  await p.waitForFunction(() => !document.getElementById('takeoff').disabled, null, { timeout: 240000 });
  await p.evaluate(() => document.getElementById('takeoff').click());
  await p.waitForTimeout(2000);
  for (const t of times.split(',').map(Number)) {
    await p.evaluate((t) => window.evalativeSeek(t), t);
    await p.waitForTimeout(7000);
    await p.evaluate((t) => window.evalativeSeek(t), t);   // re-seek to the exact time, then pause (P) so the camera settles there
    await p.keyboard.press('p');
    await p.waitForTimeout(6000);
    const r = await p.evaluate((i) => window.evalativeProbe(+i), item);
    // mark the pin with a magenta ring so it can be checked by eye
    await p.evaluate(([x, y]) => { let m = document.getElementById('__pin'); if (!m) { m = document.createElement('div'); m.id = '__pin'; document.body.appendChild(m); }
      Object.assign(m.style, { position: 'fixed', left: (x - 14) + 'px', top: (y - 14) + 'px', width: '28px', height: '28px', border: '3px solid #ff00ff', borderRadius: '50%', zIndex: 99999, pointerEvents: 'none' }); }, [r.x, r.y]);
    const f = `${process.env.OUT || "shots"}/pin-${id}-${item}-${t}.png`;
    await p.screenshot({ path: f });
    await p.keyboard.press('p');
    console.log(t, 'pin at', Math.round(r.x), Math.round(r.y), 'd', r.d.toFixed(2), f);
  }
  await b.close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
