// Checks "Fly it yourself" in one home: no height jump on entry, the drone moves forward and up/down within the home's limits.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const id = process.argv[2], DIR = process.env.OUT || 'shots';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('C:' + m.text().slice(0, 160)); });
  await p.goto('file://' + (process.env.EVALATIVE_DIR || '/home/user/evalative') + '/evalative-tours.html' + (id === 'penthouse' ? '' : '?home=' + id));
  await p.waitForFunction(() => !document.getElementById('takeoff').disabled, null, { timeout: 240000 });
  await p.evaluate(() => document.getElementById('takeoff').click());
  await p.waitForTimeout(4000);
  const r = (a) => a.map((x) => +x.toFixed(2));
  const before = r(await p.evaluate(() => window.evalativeCamPos()));
  await p.click('#mode'); await p.waitForTimeout(800);
  const entry = r(await p.evaluate(() => window.evalativeCamPos()));
  await p.keyboard.down('w'); await p.waitForTimeout(1500); await p.keyboard.up('w'); await p.waitForTimeout(600);
  const fwd = r(await p.evaluate(() => window.evalativeCamPos()));
  await p.keyboard.down('e'); await p.waitForTimeout(6000); await p.keyboard.up('e'); await p.waitForTimeout(500);
  const top = r(await p.evaluate(() => window.evalativeCamPos()));
  await p.keyboard.down('q'); await p.waitForTimeout(9000); await p.keyboard.up('q'); await p.waitForTimeout(500);
  const bottom = r(await p.evaluate(() => window.evalativeCamPos()));
  await p.screenshot({ path: `${DIR}/${id}-manual-low.png` });
  await p.click('#mode'); await p.waitForTimeout(1500);
  const back = await p.evaluate(() => ({ manual: document.body.classList.contains('manual'), t: window.evalativeTime() }));
  const moved = Math.hypot(fwd[0] - entry[0], fwd[2] - entry[2]).toFixed(2);
  console.log(id, JSON.stringify({ before, entry, moved, topY: top[1], bottomY: bottom[1], back, errs: errs.slice(0, 4) }));
  await b.close();
})().catch(e => { console.log(id, 'FAIL', e.message); process.exit(1); });
