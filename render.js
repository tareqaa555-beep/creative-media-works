const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
(async () => {
  const outDir = path.join(__dirname, 'output');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox','--disable-setuid-sandbox','--font-render-hinting=none','--allow-file-access-from-files']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1.5 });
  await page.goto('file://' + path.join(__dirname, 'index.html'), { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 800));
  const report = await page.evaluate(() => {
    const slides = [...document.querySelectorAll('.slide')];
    const info = slides.map((s, i) => {
      const sr = s.getBoundingClientRect();
      const over = [];
      s.querySelectorAll('*').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const cs = getComputedStyle(el);
        if (cs.position === 'absolute' && (r.bottom > sr.bottom + 2 || r.top < sr.top - 2)) return;
        if (r.bottom > sr.bottom + 1.5 || r.left < sr.left - 1.5 || r.right > sr.right + 1.5) {
          over.push({ tag: el.tagName, cls: el.className && el.className.toString().slice(0,40), bottom: Math.round(r.bottom - sr.bottom), right: Math.round(sr.right - r.right), left: Math.round(r.left - sr.left) });
        }
      });
      return {
        page: i + 1,
        scrollHeight: s.scrollHeight,
        clientHeight: s.clientHeight,
        overflowY: s.scrollHeight - s.clientHeight,
        overflowX: s.scrollWidth - s.clientWidth,
        childOver: over.slice(0, 8)
      };
    });
    return { slides: info, title: document.title, slidesCount: slides.length };
  });
  const elements = await page.$$('.slide');
  for (let i = 0; i < elements.length; i++) {
    await elements[i].screenshot({ path: path.join(outDir, 'slide-' + String(i + 1).padStart(2, '0') + '.png') });
  }
  await page.pdf({
    path: path.join(outDir, 'smartscan-concept.pdf'),
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: '0', right: '0', bottom: '0', left: '0' }
  });
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
})();
