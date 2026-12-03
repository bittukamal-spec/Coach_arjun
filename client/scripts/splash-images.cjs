// iPhone start-up pictures (founder, Dec 2026). Without them iOS shows its own
// start-up screen built from the app icon on a plain background, before
// Arjun's launch screen. These pictures ARE Arjun's launch screen (the HTML
// splash in index.html), so the two look like one screen.
//
// Run against `npx vite preview --port 4173`:
//   node scripts/splash-images.cjs
// Writes public/splash/*.jpg and prints the <link> tags for index.html.
const { chromium } = require('playwright');
const path = require('path');

// Portrait CSS size × pixel ratio of every iPhone in use.
const DEVICES = [
  [440, 956, 3], [420, 912, 3], [402, 874, 3], [430, 932, 3], [393, 852, 3],
  [428, 926, 3], [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2],
  [414, 736, 3], [375, 667, 2], [320, 568, 2],
];
const BASE = process.env.SPLASH_URL || 'http://localhost:4173/';
const OUT = path.join(__dirname, '../public/splash');

(async () => {
  const browser = await chromium.launch();
  const links = [];
  for (const scheme of ['light', 'dark']) {
    for (const [w, h, dpr] of DEVICES) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: scheme, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      // Keep the plain-HTML splash: don't load the app's JavaScript.
      await page.route('**/*.{js,jsx}', r => r.abort());
      await page.goto(BASE, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      // Dots stay hidden in the still picture; the live splash animates them.
      await page.addStyleTag({ content: '.arjun-splash__dots{visibility:hidden}' });
      const name = `splash-${w}x${h}@${dpr}-${scheme}.jpg`;
      await page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 88 });
      await ctx.close();
      const media = `${scheme === 'dark' ? '(prefers-color-scheme: dark) and ' : '(prefers-color-scheme: light) and '}(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)`;
      links.push(`    <link rel="apple-touch-startup-image" media="${media}" href="/splash/${name}" />`);
    }
  }
  await browser.close();
  console.log(links.join('\n'));
})();
