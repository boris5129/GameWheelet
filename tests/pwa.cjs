// 홈 화면 추가(PWA) 검증: https/localhost 주소에서는 설치 가능·오프라인 동작, HTML 직접 실행에서는 아무 영향 없음.
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

test('PWA: installable over http(s), offline, and inert on file://', async () => {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      const index = path.join(root, 'index.html');
      if (req.url === '/') { res.writeHead(200, { 'content-type': types['.html'] }); return res.end(fs.readFileSync(index)); }
      res.writeHead(404); return res.end();
    }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, resolve));
  const base = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto(base);
    await page.waitForURL(/%EA%B2%9C%EA%B3%84%EB%B6%80\.html/);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    const cdp = await context.newCDPSession(page);
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
    assert.deepStrictEqual(installabilityErrors, []);
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    await page.locator('#main').waitFor();
    assert.ok((await page.locator('#main').innerText()).length > 0);
    await context.setOffline(false);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    const local = await (await browser.newContext()).newPage();
    await local.goto('file://' + path.join(root, '겜계부.html'));
    await local.locator('#main').waitFor();
    assert.strictEqual(await local.locator('link[rel=manifest]').count(), 0);
  } finally {
    await browser.close();
    server.close();
  }
});
