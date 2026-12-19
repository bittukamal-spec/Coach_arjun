// Google Play store listing images (founder, Dec 2026, docs/PLAY-STORE-LISTING.md).
//
// Makes, from the real app with demo data (no real account or server):
//   docs/play-store/screenshot-1…6.png  1080 × 1920 phone screenshots with a headline
//   docs/play-store/feature-graphic.png 1024 × 500 banner
//   docs/play-store/icon-512.png        512 × 512 app icon (no see-through parts)
//
// The app is shown as the Play app sees it (sessionStorage arjun_play_app),
// so no Go Pro button or price ever appears in a store image.
//
//   cd client && npm run build && npx vite preview --port 4173 &
//   node scripts/play-store-assets.cjs
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { DEMO, CHAT, PEOPLE, TENNIS_CARDS } = require('./site-screens.cjs');

const BASE = process.argv[2] || 'http://localhost:4173';
const OUT = path.join(__dirname, '..', '..', 'docs', 'play-store');
const PUB = path.join(__dirname, '..', 'public');
const now = Date.now();
const iso = (minsAgo) => new Date(now - minsAgo * 60000).toISOString();

const FOOTBALL_CHAT = { messages: [
  { id: 'm1', role: 'assistant', content: 'Hi Aarav. How are you feeling about Sunday’s match?', createdAt: iso(9) },
  { id: 'm2', role: 'user', content: 'Nervous. After one bad pass I stop asking for the ball.', createdAt: iso(8) },
  { id: 'm3', role: 'assistant', content: 'That happens to a lot of players. After a bad pass, clap once and say “Next action”, then show for the ball again. Want to try it now? [APP:mental-rep]', createdAt: iso(7) },
] };

// [file, url, person, extra api answers, headline, sub line, background, text colour]
const SHOTS = [
  ['coach', '/coaching', 'aarav', { chat: FOOTBALL_CHAT }, 'Your mental coach, any time', 'Talk in English or Hinglish', '#1B4DFF', '#FFFFFF'],
  ['home', '/dashboard', 'rohan', {}, 'Train your mind like you train your game', 'One clear next step every day', '#FFC629', '#101533'],
  ['train', '/train', 'meera', {}, 'A training plan made for you', 'Learn it, practice it, use it in play', '#B7C8FF', '#101533'],
  ['reset', '/body-reset', 'meera', {}, 'Calm your body before big moments', 'Pressure Reset in a few breaths', '#7FE3C4', '#101533'],
  ['focus', '/focus-deck', 'kabir', { '/api/self-talk/cards': TENNIS_CARDS }, 'Words that keep you focused', 'Make your own Self-Talk Cards', '#FF6B4A', '#101533'],
  ['challenge', '/mind-challenge', 'aarav', { '/api/mind-challenge': { latest: null, previous: null, nextAt: null, canTake: true } }, 'Know your mind strengths', 'Take the Mind Challenge', '#101533', '#FFFFFF'],
];

const dataUrl = (file, type) => `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;
const FONT = '<link href="https://fonts.googleapis.com/css2?family=Sora:wght@500;700;800&display=swap" rel="stylesheet">';

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();

  // 1. Raw app screens, 360 × 720 at 3× = 1080 × 2160.
  const raw = {};
  for (const [name, url, person, extra] of SHOTS) {
    const who = PEOPLE[person];
    const ctx = await browser.newContext({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 3, serviceWorkers: 'block', colorScheme: 'light', reducedMotion: 'reduce' });
    await ctx.addInitScript(u => {
      localStorage.setItem('mg_token', 'demo');
      localStorage.setItem('mg_user', JSON.stringify(u));
      localStorage.setItem('arjun_theme', 'light');
      sessionStorage.setItem('arjun_play_app', '1');
    }, who);
    const page = await ctx.newPage();
    await page.route('**/api/**', route => {
      const p = new URL(route.request().url()).pathname;
      let body;
      if (p === '/api/auth/me') body = { user: who };
      else if (p.endsWith('/messages')) body = extra.chat || CHAT;
      else if (p === '/api/chat/usage') body = { plan: 'pro' };
      else if (extra[p] !== undefined) body = extra[p];
      else body = DEMO[p] ?? {};
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await page.goto(BASE + url);
    await page.waitForTimeout(name === 'coach' ? 2500 : 1800);
    raw[name] = (await page.screenshot({ type: 'png' })).toString('base64');
    await ctx.close();
  }

  // 2. Framed screenshots, 1080 × 1920.
  const frame = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  let i = 0;
  for (const [name, , , , title, sub, bg, fg] of SHOTS) {
    i += 1;
    await frame.setContent(`<!doctype html><html><head>${FONT}<style>
      *{margin:0;box-sizing:border-box} body{width:1080px;height:1920px;background:${bg};font-family:Sora,sans-serif;color:${fg};overflow:hidden;text-align:center}
      h1{font-size:76px;font-weight:800;line-height:1.12;letter-spacing:-1.5px;padding:120px 90px 0}
      p{font-size:40px;font-weight:500;opacity:.82;margin-top:28px}
      .phone{position:absolute;left:50%;top:560px;transform:translateX(-50%);width:760px;height:1520px;border-radius:84px;background:#0D1026;padding:22px;box-shadow:0 30px 80px rgba(16,21,51,.35)}
      .phone img{width:716px;height:1432px;border-radius:64px;object-fit:cover;object-position:top;display:block}
    </style></head><body><h1>${title}</h1><p>${sub}</p><div class="phone"><img src="data:image/png;base64,${raw[name]}"></div></body></html>`);
    await frame.evaluate(() => document.fonts.ready);
    await frame.waitForTimeout(400);
    await frame.screenshot({ path: path.join(OUT, `screenshot-${i}-${name}.png`) });
    console.log('saved screenshot', i, name);
  }

  // 3. Feature graphic, 1024 × 500.
  const teer = dataUrl(path.join(PUB, 'brand', 'teer', 'teer-wave.webp'), 'image/webp');
  const fg = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await fg.setContent(`<!doctype html><html><head>${FONT}<style>
    *{margin:0;box-sizing:border-box} body{width:1024px;height:500px;background:#1B4DFF;font-family:Sora,sans-serif;color:#fff;overflow:hidden;position:relative}
    .glow{position:absolute;right:40px;top:50px;width:420px;height:420px;border-radius:50%;background:radial-gradient(circle,rgba(255,198,41,.9),rgba(255,198,41,0) 68%)}
    img{position:absolute;right:70px;bottom:0;height:440px}
    .txt{position:absolute;left:70px;top:100px;width:500px}
    h1{font-size:92px;font-weight:800;letter-spacing:-2px}
    p{font-size:40px;font-weight:700;line-height:1.2;margin-top:10px}
    span{display:inline-block;margin-top:30px;background:#FFC629;color:#101533;font-size:24px;font-weight:700;padding:12px 24px;border-radius:999px}
  </style></head><body><div class="glow"></div><img src="${teer}"><div class="txt"><h1>Arjun</h1><p>Your mental coach<br>for sport</p><span>For athletes in every sport</span></div></body></html>`);
  await fg.evaluate(() => document.fonts.ready);
  await fg.waitForTimeout(400);
  await fg.screenshot({ path: path.join(OUT, 'feature-graphic.png') });
  console.log('saved feature graphic');

  // 4. Icon, 512 × 512, solid (Play adds its own rounded corners).
  fs.copyFileSync(path.join(PUB, 'brand', 'arjun', 'teer-icon-maskable-512.png'), path.join(OUT, 'icon-512.png'));
  console.log('saved icon');
  await browser.close();
}
main().catch(e => { console.error(e); process.exit(1); });
