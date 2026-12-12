// Render tutorial.html frame-by-frame with Playwright.
//   node src/render.js <full|fast> stills 3.0,20.5,...   -> build/<variant>/stills/t<sec>.png
//   node src/render.js <full|fast> video [out.mp4] [fpsOverride]
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const VARIANT = ["full", "fast"].includes(args[0]) ? args.shift() : "full";
const BUILD = path.join(ROOT, "build", VARIANT);
const TL = JSON.parse(fs.readFileSync(path.join(BUILD, "timeline.json"), "utf8"));

async function open() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: TL.width, height: TL.height }, deviceScaleFactor: 1 });
  await page.addInitScript(tl => { window.TIMELINE = tl; }, TL);
  await page.goto("file://" + path.join(ROOT, "src/tutorial.html"));
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.render(0));
  await page.waitForTimeout(300);
  fs.writeFileSync(path.join(BUILD, "taps.json"), JSON.stringify(await page.evaluate(() => window.TAP_TIMES)));
  return { browser, page };
}

(async () => {
  const mode = args[0] || "stills";
  const { browser, page } = await open();
  if (mode === "stills") {
    const dir = path.join(BUILD, "stills");
    fs.mkdirSync(dir, { recursive: true });
    for (const s of (args[1] || "").split(",").filter(Boolean)) {
      const t = parseFloat(s);
      await page.evaluate(t => window.render(t), t);
      await page.screenshot({ path: path.join(dir, `t${t.toFixed(2)}.png`) });
    }
  } else {
    const out = args[1] || path.join(BUILD, "video_noaudio.mp4");
    const fps = parseInt(args[2] || TL.fps, 10);
    const n = Math.round(TL.total * fps);
    const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-framerate", String(fps), "-i", "-",
      "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
      { stdio: ["pipe", "inherit", "inherit"] });
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      await page.evaluate(t => window.render(t), i / fps);
      const buf = await page.screenshot({ type: "jpeg", quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r));
      if (i % 150 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on("close", r));
    console.log("done", out);
  }
  await browser.close();
})();
