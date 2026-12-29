const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const outDir = path.join(__dirname, 'social-cards');
fs.mkdirSync(outDir, { recursive: true });

const bg = 'radial-gradient(circle at 18% 8%, #1d4ed8 0%, #111827 42%, #05070d 78%)';
const accent = '#FFD700';
const cyan = '#00BFFF';

const card = (kind, title, subtitle) => `
<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { width:${kind.width}px; height:${kind.height}px; }
  body {
    background: ${bg};
    font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    color: #fff;
    position: relative;
    overflow: hidden;
  }
  .glow {
    position:absolute; inset:0;
    background:
      radial-gradient(600px 420px at 82% 12%, rgba(0,191,255,.28), transparent 65%),
      radial-gradient(500px 500px at 8% 92%, rgba(255,215,0,.16), transparent 70%);
  }
  .grid {
    position:absolute; inset:0;
    background-image: linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(circle at 50% 45%, #000 30%, transparent 78%);
  }
  .content {
    position:relative; z-index:2;
    height:100%;
    display:flex; flex-direction:column;
    justify-content:space-between;
    padding:${kind.pad};
  }
  .brand {
    display:flex; align-items:center; gap:14px;
  }
  .mark {
    width:${kind.mark}px; height:${kind.mark}px;
    border-radius:${Math.round(kind.mark*0.26)}px;
    background:linear-gradient(145deg, ${accent}, #ff9d00);
    box-shadow:0 0 34px rgba(255,215,0,.55);
    display:flex; align-items:center; justify-content:center;
    font-size:${Math.round(kind.mark*0.52)}px; font-weight:900; color:#111827;
    letter-spacing:-2px;
  }
  .brand-name {
    font-weight:900; letter-spacing:.04em; font-size:${kind.brandSize}px;
    color:#fff; line-height:1;
  }
  .brand-sub {
    margin-top:6px; font-size:${kind.brandSub}px; letter-spacing:.18em;
    text-transform:uppercase; color:#9db1cc; font-weight:600;
  }
  .badge {
    display:inline-flex; align-items:center; gap:8px;
    padding:9px 16px; border-radius:999px;
    background:rgba(255,215,0,.12);
    border:1px solid rgba(255,215,0,.45);
    color:#ffe98a; font-size:${kind.badge}px; font-weight:750;
    letter-spacing:.06em;
  }
  .badge .dot { width:9px; height:9px; border-radius:50%; background:#34d399; box-shadow:0 0 10px #34d399; }
  .main h1 {
    font-size:${kind.title}px; font-weight:900; line-height:.98;
    letter-spacing:-.02em;
    text-shadow:0 18px 40px rgba(0,0,0,.55);
    max-width:${kind.maxTitle}px;
  }
  .main h1 .hl {
    background:linear-gradient(100deg, ${accent}, #ffc247 60%, #ffb703);
    -webkit-background-clip:text; background-clip:text; color:transparent;
  }
  .main p {
    margin-top:${kind.gap}px;
    font-size:${kind.sub}px; line-height:1.42;
    color:#b9c6da; max-width:${kind.maxSub}px; font-weight:500;
  }
  .tools {
    display:flex; gap:${kind.toolGap}px; flex-wrap:wrap;
  }
  .tool {
    padding:11px 16px; border-radius:12px;
    background:rgba(255,255,255,.07);
    border:1px solid rgba(255,255,255,.16);
    font-size:${kind.tool}px; font-weight:700; color:#dbe4f0;
    backdrop-filter: blur(6px);
  }
  .foot {
    display:flex; justify-content:space-between; align-items:flex-end;
    border-top:1px solid rgba(255,255,255,.12);
    padding-top:${kind.footPad}px;
  }
  .url {
    font-size:${kind.url}px; font-weight:800; color:#fff; letter-spacing:.01em;
  }
  .url span { color:#7f8ea6; font-weight:600; }
  .free {
    font-size:${kind.free}px; font-weight:750; color:#9db1cc;
    letter-spacing:.08em; text-transform:uppercase;
  }
  .bar {
    position:absolute; left:0; right:0; bottom:0; height:8px;
    background:linear-gradient(90deg, ${cyan}, ${accent} 60%, #ff9d00);
  }
</style></head>
<body>
  <div class="glow"></div>
  <div class="grid"></div>
  <div class="content">
    <div class="brand">
      <div class="mark">T</div>
      <div>
        <div class="brand-name">TextBI</div>
        <div class="brand-sub">Free design studio</div>
      </div>
    </div>
    <div class="main">
      <div class="badge"><span class="dot"></span>No watermark · No login · Private</div>
      <h1>${title}</h1>
      <p>${subtitle}</p>
    </div>
    <div class="foot">
      <div>
        <div class="tools">
          <div class="tool">YouTube banner</div>
          <div class="tool">Text logo</div>
          <div class="tool">Wallpapers</div>
        </div>
      </div>
      <div style="text-align:right">
        <div class="url">anasjdev.github.io/<span>/TEXTBI</span></div>
        <div class="free">100% free · Instant export</div>
      </div>
    </div>
  </div>
  <div class="bar"></div>
</body></html>`;

const cards = [
  {
    name: 'og-1200x630',
    kind: { width: 1200, height: 630, pad: '34px 44px 26px', mark: 74, brandSize: 34, brandSub: 13, badge: 15, title: 74, gap: 18, sub: 24, maxTitle: 980, maxSub: 900, toolGap: 10, tool: 17, footPad: 18, url: 25, free: 14 },
    title: 'Make <span class="hl">stunning</span> graphics<br/>in your browser',
    subtitle: 'YouTube banners, text logos, and custom wallpapers — no watermark, no account, no uploads. Instant PNG/JPEG export.'
  },
  {
    name: 'twitter-1200x600',
    kind: { width: 1200, height: 600, pad: '32px 40px 24px', mark: 66, brandSize: 30, brandSub: 12, badge: 14, title: 66, gap: 16, sub: 22, maxTitle: 1000, maxSub: 920, toolGap: 10, tool: 16, footPad: 16, url: 24, free: 13 },
    title: 'Free banner, logo &<br/>wallpaper maker',
    subtitle: 'TextBI is a privacy-first studio. Design with text and images, export losslessly — everything stays on your device.'
  },
  {
    name: 'ig-1080x1080',
    kind: { width: 1080, height: 1080, pad: '40px 48px 32px', mark: 86, brandSize: 40, brandSub: 15, badge: 17, title: 84, gap: 22, sub: 30, maxTitle: 940, maxSub: 900, toolGap: 12, tool: 20, footPad: 22, url: 30, free: 16 },
    title: 'Your creative<br/>studio,<br/><span class="hl">free</span> forever',
    subtitle: 'YouTube banners, text logos, and wallpapers. Create, preview, and export at high resolution — zero friction.'
  }
];

(async () => {
  const browser = await chromium.launch();
  for (const c of cards) {
    const page = await browser.newPage({ viewport: { width: c.kind.width, height: c.kind.height } });
    await page.setContent(card(c), { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(outDir, c.name + '.png') });
    await page.close();
    console.log('rendered', c.name);
  }
  await browser.close();
})();