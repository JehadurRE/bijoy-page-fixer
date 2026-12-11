import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fontRegular = pathToFileURL(join(root, "assets/fonts/NotoSansBengali-Regular.ttf")).href;
const fontBold = pathToFileURL(join(root, "assets/fonts/NotoSansBengali-Bold.ttf")).href;

const fontFaces = `
  @font-face {
    font-family: "Noto Sans Bengali";
    src: url("${fontRegular}") format("truetype");
    font-weight: 400;
    font-display: block;
  }
  @font-face {
    font-family: "Noto Sans Bengali";
    src: url("${fontBold}") format("truetype");
    font-weight: 700;
    font-display: block;
  }
`;

function iconHtml(size) {
  const radius = Math.round(size * 0.22);
  const fontSize = Math.round(size * (size <= 16 ? 0.72 : 0.62));
  const badge = size >= 48;
  const badgeSize = Math.round(size * 0.3);
  return `<!doctype html>
  <html><head><meta charset="utf-8"><style>
    ${fontFaces}
    html, body { margin: 0; background: transparent; }
    .icon {
      width: ${size}px; height: ${size}px; border-radius: ${radius}px;
      background: #0c6b4f; color: white; position: relative;
      display: grid; place-items: center;
      font-family: "Noto Sans Bengali", sans-serif;
      font-weight: 700; font-size: ${fontSize}px; line-height: 1;
    }
    .badge {
      position: absolute; right: ${Math.round(size * 0.06)}px; bottom: ${Math.round(size * 0.06)}px;
      width: ${badgeSize}px; height: ${badgeSize}px; border-radius: 50%;
      background: #f2b42d; color: #1c2430;
      font-family: "Segoe UI", sans-serif; font-weight: 700;
      font-size: ${Math.round(badgeSize * 0.62)}px;
      display: grid; place-items: center; line-height: 1;
    }
  </style></head>
  <body><div class="icon" id="icon">অ${badge ? '<span class="badge">→</span>' : ""}</div></body></html>`;
}

const beforeAfterHtml = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  ${fontFaces}
  * { box-sizing: border-box; }
  html, body { margin: 0; background: #efeae0; }
  body { padding: 28px; font-family: "Segoe UI", sans-serif; color: #1c2430; }
  .window {
    background: white; border-radius: 18px; overflow: hidden;
    box-shadow: 0 18px 50px rgba(48, 38, 16, 0.12);
    border: 1px solid #e4dccb;
  }
  .chrome {
    display: flex; align-items: center; gap: 12px;
    padding: 12px 16px; background: #f7f4ee; border-bottom: 1px solid #eadfce;
  }
  .dots { display: flex; gap: 6px; }
  .dots i { width: 10px; height: 10px; border-radius: 50%; display: block; }
  .dots i:nth-child(1) { background: #e15b4a; }
  .dots i:nth-child(2) { background: #e2b041; }
  .dots i:nth-child(3) { background: #3ea56b; }
  .url {
    flex: 1; background: white; border: 1px solid #e4dccb; border-radius: 999px;
    padding: 6px 14px; color: #5e685f; font-size: 13px;
  }
  .split { display: grid; grid-template-columns: 1fr 1fr; }
  section { padding: 22px 24px 26px; min-height: 460px; }
  .before { background: #fbf8f3; border-right: 1px solid #eadfce; }
  .after { background: #f3faf6; }
  .pill {
    display: inline-block; border-radius: 999px; padding: 3px 8px; font-size: 11px;
    font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; margin-right: 8px;
  }
  .bad { background: #fde8e4; color: #9a3412; }
  .good { background: #d9f3e6; color: #0c6b4f; }
  .caption { color: #5e685f; font-size: 13px; }
  h2 { margin: 16px 0 4px; font-size: 26px; letter-spacing: -0.02em; }
  .sub { margin: 0 0 16px; font-size: 18px; color: #3d4a44; }
  .before h2, .before .sub, .before .body { font-family: Georgia, "Times New Roman", serif; }
  .after h2, .after .sub, .after .body { font-family: "Noto Sans Bengali", sans-serif; }
  .card {
    border: 1px solid #eadfce; background: white; border-radius: 12px; padding: 14px 16px;
    font-size: 16px; line-height: 1.55;
  }
  .after .card { border-color: #cfe3d6; }
  .meta { margin-top: 14px; font-size: 13px; color: #5e685f; }
</style></head>
<body>
  <div class="window" id="shot">
    <div class="chrome">
      <span class="dots"><i></i><i></i><i></i></span>
      <div class="url">https://dgmarket.gov.bd/tender/notice</div>
    </div>
    <div class="split">
      <section class="before">
        <div><span class="pill bad">Before</span><span class="caption">SutonnyMJ is not installed</span></div>
        <h2>evsjv†\`k miKvi</h2>
        <p class="sub">\`icÎ we¹wß</p>
        <div class="card body">Avgvi †mvbvi evsjv<br><br>Dfq cv‡k av‡bi kx‡l †ewóZ cvwb‡Z fvmgvb RvZxq dzj kvcjv|<br><br>Kg©KZ©vi e¨w³MZ</div>
        <p class="meta">The page is Bijoy ANSI. Without the font, every browser shows Latin gibberish.</p>
      </section>
      <section class="after">
        <div><span class="pill good">After</span><span class="caption">Fixed with Bijoy Page Fixer</span></div>
        <h2>বাংলাদেশ সরকার</h2>
        <p class="sub">দরপত্র বিজ্ঞপ্তি</p>
        <div class="card body">আমার সোনার বাংলা<br><br>উভয় পাশে ধানের শীষে বেষ্টিত পানিতে ভাসমান জাতীয় ফুল শাপলা।<br><br>কর্মকর্তার ব্যক্তিগত</div>
        <p class="meta">Same text nodes, now real Unicode Bangla. One click puts the original back.</p>
      </section>
    </div>
  </div>
</body></html>`;

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=medium"],
});

async function shoot(html, selector, file, viewport) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const element = await page.$(selector);
  await element.screenshot({ path: file, omitBackground: true });
  await page.close();
}

await mkdir(join(root, "assets/icons"), { recursive: true });
await mkdir(join(root, "docs/images"), { recursive: true });

for (const size of [16, 48, 128]) {
  await shoot(
    iconHtml(size),
    "#icon",
    join(root, `assets/icons/icon${size}.png`),
    { width: size + 8, height: size + 8, deviceScaleFactor: 1 },
  );
}

await shoot(beforeAfterHtml, "#shot", join(root, "docs/images/before-after.png"), {
  width: 1100,
  height: 680,
  deviceScaleFactor: 2,
});

const popupPath = join(root, "dist/popup.html");
try {
  const { access } = await import("node:fs/promises");
  await access(popupPath);
  const page = await browser.newPage();
  await page.setViewport({ width: 460, height: 760, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(popupPath).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const body = await page.$("body");
  await body.screenshot({ path: join(root, "docs/images/popup.png") });
  await page.close();
  console.log("Rendered popup preview.");
} catch {
  console.log("Skipped popup preview (dist/popup.html is not built yet).");
}

await browser.close();
console.log("Rendered icons and the before/after image.");
