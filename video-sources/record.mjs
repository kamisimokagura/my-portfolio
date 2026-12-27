// usage: node record.mjs <html> <outname> <seconds>
import { chromium } from 'playwright';
const [,, htmlPath, outName, secs] = process.argv;
const dur = parseFloat(secs || '11');
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: '/tmp/porto-videos/raw', size: { width: 1280, height: 720 } },
  deviceScaleFactor: 1,
});
const page = await ctx.newPage();
await page.goto('file://' + htmlPath);
await page.waitForTimeout(dur * 1000);
await ctx.close();
await browser.close();
console.log('recorded for', outName);
