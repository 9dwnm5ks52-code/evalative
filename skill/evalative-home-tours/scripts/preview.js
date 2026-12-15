// One paused frame per home from the final tours page, at a moment with a price tag showing.
// Usage: node preview.js id:time [id:time ...]
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'] });
  for (const spec of process.argv.slice(2)) {
    const [id, t] = spec.split(':');
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
    await p.goto('file://' + (process.env.EVALATIVE_DIR || '/home/user/evalative') + '/evalative-tours.html?home=' + id);
    await p.waitForFunction(() => !document.getElementById('takeoff').disabled, null, { timeout: 240000 });
    await p.evaluate(() => document.getElementById('takeoff').click());
    await p.waitForTimeout(2500);
    await p.evaluate((t) => window.evalativeSeek(t), +t);
    await p.waitForTimeout(5000);
    await p.evaluate((t) => window.evalativeSeek(t), +t);
    await p.keyboard.press('p');
    await p.waitForTimeout(9000);
    const tag = await p.evaluate(() => document.getElementById('tag').classList.contains('on') ? document.getElementById('tag-name').textContent : '');
    await p.screenshot({ path: `${process.env.OUT || "shots"}/final-${id}.png` });
    console.log(id, t, 'tag:', tag, 'errors', JSON.stringify(errs));
    await p.close();
  }
  await b.close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
