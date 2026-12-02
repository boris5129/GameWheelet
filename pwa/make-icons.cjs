// Renders the app icons (pwa/icon-*.png) with Playwright. Run: node pwa/make-icons.cjs
const { chromium } = require('playwright');
const path = require('node:path');
const svg = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#66c0f4"/><stop offset="1" stop-color="#1f5c99"/></linearGradient></defs>
<rect width="512" height="512" fill="#171a21"/>
<rect x="${pad}" y="${pad}" width="${512 - pad * 2}" height="${512 - pad * 2}" rx="${(512 - pad * 2) * 0.18}" fill="url(#g)"/>
<text x="256" y="256" dy="0.35em" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${(512 - pad * 2) * 0.62}" fill="#fff">G</text>
</svg>`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const jobs = [['icon-192.png', 192, 24], ['icon-512.png', 512, 24], ['icon-maskable-512.png', 512, 72], ['apple-touch-icon.png', 180, 0]];
  for (const [name, size, pad] of jobs) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(pad)}`);
    await page.screenshot({ path: path.join(__dirname, name), omitBackground: false });
  }
  await browser.close();
})();
