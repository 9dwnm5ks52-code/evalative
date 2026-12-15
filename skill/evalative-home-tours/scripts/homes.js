const { chromium } = require('/opt/node-tools/node_modules/playwright');
const id = process.argv[2], N = +(process.argv[3] || 8), DIR = process.env.OUT || 'shots';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('C:' + m.text().slice(0, 160)); });
  const t0 = Date.now();
  await p.goto('file://' + (process.env.EVALATIVE_DIR || '/home/user/evalative') + '/evalative-tours.html?home=' + id);
  await p.waitForTimeout(1500);
  const info = await p.evaluate(() => ({ title: document.title, ls: document.getElementById('ls-title').textContent, credit: document.getElementById('credit').textContent.trim(), chips: [...document.querySelectorAll('.home-chip')].map(a => a.textContent + (a.getAttribute('aria-current') ? '*' : '')) }));
  console.log(id, JSON.stringify(info));
  await p.screenshot({ path: `${DIR}/${id}-intro.png` });
  await p.waitForFunction(() => !document.getElementById('takeoff').disabled, null, { timeout: 180000 });
  console.log(id, 'ready after', ((Date.now() - t0) / 1000).toFixed(0), 's');
  await p.evaluate(() => document.getElementById('takeoff').click());
  await p.waitForTimeout(2000);
  const LAP = await p.evaluate(() => { const T = window.evalativeTimetable(); return T[T.length - 1]; });
  const tags = new Set();
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) * LAP / N;
    await p.evaluate(t => window.evalativeSeek(t), t);
    await p.waitForTimeout(6000);
    const st = await p.evaluate(() => ({ room: document.getElementById('room').textContent, tag: document.getElementById('tag').className.includes('on') ? document.getElementById('tag-name').textContent : '', sum: document.getElementById('sum').textContent }));
    if (st.tag) tags.add(st.tag);
    await p.screenshot({ path: `${DIR}/${id}-f${i}.png` });
    console.log(id, 't', t.toFixed(1), JSON.stringify(st));
  }
  await p.evaluate(t => window.evalativeSeek(t), LAP + 0.5);
  await p.waitForTimeout(5000);
  console.log(id, 'END', JSON.stringify(await p.evaluate(() => ({ total: document.getElementById('total-val').textContent, count: document.getElementById('count').textContent, on: getComputedStyle(document.getElementById('total')).opacity }))));
  await p.screenshot({ path: `${DIR}/${id}-end.png` });
  console.log(id, 'tags seen in samples', [...tags].length, JSON.stringify([...tags]), 'errors', JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch(e => { console.log(id, 'FAIL', e.message); process.exit(1); });
