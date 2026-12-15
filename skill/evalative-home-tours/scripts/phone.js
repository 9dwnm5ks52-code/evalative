const { chromium, devices } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + (process.env.EVALATIVE_DIR || '/home/user/evalative') + '/evalative-tours.html?home=14b75b49');
  await p.waitForTimeout(2500);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  await p.screenshot({ path: (process.env.OUT || 'shots') + '/phone-intro.png' });
  console.log('overflow', ov, 'errors', errs);
  await b.close();
})();
