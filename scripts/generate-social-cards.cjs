const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const outDir = path.resolve(__dirname, '..');

const card = (c) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${c.label}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${c.w}px; height: ${c.h}px; }
  body {
    background:
      radial-gradient(ellipse at 18% 0%, #1c3154 0%, #111827 46%, #0b1020 100%),
      #0b1020;
    color: #fff;
    font-family: "Segoe UI", "Segoe UI Semibold", Arial, sans-serif;
    position: relative;
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  .glow {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(760px 560px at 86% 4%, rgba(0, 191, 255, 0.24), transparent 62%),
      radial-gradient(680px 680px at 2% 98%, rgba(255, 215, 0, 0.16), transparent 70%);
  }
  .grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
    background-size: 48px 48px;
    -webkit-mask-image: radial-gradient(circle at 50% 42%, #000 18%, transparent 72%);
    mask-image: radial-gradient(circle at 50% 42%, #000 18%, transparent 72%);
  }
  .card {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
    display: grid;
    grid-template-rows: auto 1fr auto;
    padding: ${c.padY}px ${c.padX}px ${c.padY - 6}px;
  }
  .brand {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .wordmark {
    font-size: ${c.brand}px;
    font-weight: 900;
    line-height: 1;
    letter-spacing: 0.04em;
  }
  .wordmark .text { color: #FFD700; text-shadow: 0 0 20px rgba(255, 215, 0, 0.35); }
  .wordmark .bi { color: #00BFFF; text-shadow: 0 0 20px rgba(0, 191, 255, 0.35); }
  .brand-sub {
    font-size: ${c.brandSub}px;
    font-weight: 700;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #93a4bd;
  }
  .main {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    min-height: 0;
  }
  .main > * { flex-shrink: 0; }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    align-self: flex-start;
    padding: 10px 18px;
    border-radius: 999px;
    background: rgba(255, 215, 0, 0.12);
    border: 1px solid rgba(255, 215, 0, 0.45);
    color: #ffe98a;
    font-size: ${c.badge}px;
    font-weight: 700;
    letter-spacing: 0.04em;
    white-space: nowrap;
  }
  .badge .dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #34d399;
    box-shadow: 0 0 10px rgba(52, 211, 153, 0.8);
  }
  h1 {
    margin-top: ${c.titleGap}px;
    font-size: ${c.titleSize}px;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.025em;
    max-width: ${c.maxTitle}px;
    text-shadow: 0 22px 48px rgba(0, 0, 0, 0.6);
  }
  h1 .hl {
    background: linear-gradient(95deg, #FFD700 0%, #00BFFF 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .sub {
    margin-top: ${c.subGap}px;
    font-size: ${c.sub}px;
    font-weight: 500;
    line-height: 1.45;
    color: #cbd5e1;
    max-width: ${c.maxSub}px;
  }
  .foot {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 32px;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
    padding-top: ${c.footPad}px;
  }
  .foot > * { flex-shrink: 0; }
  .foot.stack {
    flex-direction: column;
    align-items: flex-start;
    gap: 18px;
  }
  .foot.stack .meta { text-align: left; }
  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: ${c.toolGap}px;
  }
  .tool {
    padding: 11px 16px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.16);
    font-size: ${c.tool}px;
    font-weight: 700;
    color: #dbe4f0;
    white-space: nowrap;
  }
  .meta { text-align: right; }
  .url {
    font-size: ${c.url}px;
    font-weight: 900;
    letter-spacing: 0.01em;
    color: #fff;
  }
  .url span { color: #7f8ea6; font-weight: 700; }
  .free {
    margin-top: 8px;
    font-size: ${c.free}px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #9db1cc;
  }
  .bar {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 8px;
    background: linear-gradient(90deg, #FFD700 0%, #00BFFF 100%);
  }
</style>
</head>
<body>
  <div class="glow"></div>
  <div class="grid"></div>
  <main class="card">
    <div class="brand">
      <div class="wordmark"><span class="text">TEXT</span><span class="bi">BI</span></div>
      <div class="brand-sub">Free design studio</div>
    </div>
    <div class="main">
      <div class="badge"><span class="dot"></span>No watermark · No login · Private</div>
      <h1>${c.title}</h1>
      <p class="sub">${c.subtitle}</p>
    </div>
    <div class="foot${c.footStack ? ' stack' : ''}">
      <div class="tools">
        <div class="tool">Wallpaper</div>
        <div class="tool">Logo</div>
        <div class="tool">YouTube banner</div>
      </div>
      <div class="meta">
        <div class="url">anasjdev.github.io<span>/TEXTBI</span></div>
        <div class="free">100% free · Instant export</div>
      </div>
    </div>
  </main>
  <div class="bar"></div>
</body>
</html>`;

const cards = [
  {
    label: 'TextBI — social card (Open Graph)',
    name: 'social-card.png',
    w: 1200, h: 630,
    padY: 38, padX: 52,
    brand: 36, brandSub: 12,
    badge: 16,
    titleSize: 76, titleGap: 24,
    sub: 25, subGap: 22,
    maxTitle: 1040, maxSub: 960,
    tool: 18, toolGap: 12,
    footPad: 20, url: 28, free: 14,
    footStack: false,
    title: 'Make <span class="hl">stunning</span> graphics<br>in your browser',
    subtitle: 'YouTube banners, text logos, and wallpapers — no watermark, no account, no uploads. Instant PNG or JPEG export.'
  },
  {
    label: 'TextBI — Twitter card',
    name: 'twitter-card.png',
    w: 1200, h: 600,
    padY: 34, padX: 48,
    brand: 32, brandSub: 11,
    badge: 15,
    titleSize: 68, titleGap: 20,
    sub: 23, subGap: 18,
    maxTitle: 1060, maxSub: 980,
    tool: 17, toolGap: 10,
    footPad: 18, url: 26, free: 13,
    footStack: false,
    title: '<span class="hl">Free</span> banner, logo<br>&amp; wallpaper maker',
    subtitle: 'TextBI is a privacy-first studio. Design with text and images, export losslessly — everything stays on your device.'
  },
  {
    label: 'TextBI — Instagram card',
    name: 'instagram-card.png',
    w: 1080, h: 1080,
    padY: 64, padX: 72,
    brand: 42, brandSub: 15,
    badge: 19,
    titleSize: 94, titleGap: 30,
    sub: 33, subGap: 30,
    maxTitle: 960, maxSub: 940,
    tool: 22, toolGap: 16,
    footPad: 28, url: 38, free: 19,
    footStack: true,
    title: 'Your creative<br>studio,<br><span class="hl">free</span> forever',
    subtitle: 'Create, preview, and export high-resolution wallpapers, logos, and banners. Zero friction, zero account.'
  }
];

(async () => {
  const browser = await chromium.launch();
  try {
    for (const c of cards) {
      const page = await browser.newPage({
        viewport: { width: c.w, height: c.h },
        deviceScaleFactor: 1
      });
      await page.setContent(card(c), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const issues = await page.evaluate((expectedTitleSize) => {
        const out = [];
        const h1 = document.querySelector('h1');
        if (Math.round(parseFloat(getComputedStyle(h1).fontSize)) !== expectedTitleSize) {
          out.push(`headline font size ${getComputedStyle(h1).fontSize}, expected ${expectedTitleSize}px`);
        }
        if (getComputedStyle(document.querySelector('.wordmark .text')).color !== 'rgb(255, 215, 0)') out.push('TEXT color mismatch');
        if (getComputedStyle(document.querySelector('.wordmark .bi')).color !== 'rgb(0, 191, 255)') out.push('BI color mismatch');
        const hl = document.querySelector('h1 .hl');
        if (hl && getComputedStyle(hl).color !== 'rgba(0, 0, 0, 0)') out.push('headline highlight gradient missing');
        const vw = document.documentElement.clientWidth;
        const vh = document.documentElement.clientHeight;
        if (document.documentElement.scrollWidth > vw + 1) out.push('horizontal page overflow');
        if (document.documentElement.scrollHeight > vh + 1) out.push('vertical page overflow');
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) continue;
          if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) {
            out.push(`${el.className || el.tagName} outside viewport`);
          }
        }
        for (const el of document.querySelectorAll('.badge, .tool, .url, .free, .brand-sub')) {
          if (el.scrollWidth > el.clientWidth + 1) out.push(`${el.tagName}.${el.className} horizontally clipped`);
        }
        const badge = document.querySelector('.badge').getBoundingClientRect();
        const headline = document.querySelector('h1').getBoundingClientRect();
        const sub = document.querySelector('.sub').getBoundingClientRect();
        const foot = document.querySelector('.foot').getBoundingClientRect();
        if (headline.top < badge.bottom - 1) out.push('headline overlaps badge');
        if (sub.top < headline.bottom - 1) out.push('subtitle overlaps headline');
        if (sub.bottom > foot.top - 1) out.push('subtitle overlaps footer');
        if (foot.bottom > vh - 8) out.push('footer overlaps bottom bar');
        return out;
      }, c.titleSize);
      if (issues.length) throw new Error(`${c.name}: ${issues.join('; ')}`);
      const png = await page.screenshot({ type: 'png' });
      fs.writeFileSync(path.join(outDir, c.name), png);
      const written = fs.readFileSync(path.join(outDir, c.name));
      if (written.readUInt32BE(16) !== c.w || written.readUInt32BE(20) !== c.h) {
        throw new Error(`${c.name}: expected ${c.w}x${c.h}, got ${written.readUInt32BE(16)}x${written.readUInt32BE(20)}`);
      }
      await page.close();
      console.log(`${c.name} ${c.w}x${c.h} ${(png.length / 1024).toFixed(0)}KB`);
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});