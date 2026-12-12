// Render tutorial.html frame-by-frame with Playwright.
//   node src/render.js stills 3.0,20.5,...   -> build/stills/t<sec>.png
//   node src/render.js video [out.mp4] [fpsOverride]
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const TL = JSON.parse(fs.readFileSync(path.join(ROOT, "build/timeline.json"), "utf8"));

async function open() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: TL.width, height: TL.height }, deviceScaleFactor: 1 });
  await page.addInitScript(tl => { window.TIMELINE = tl; }, TL);
  await page.goto("file://" + path.join(ROOT, "src/tutorial.html"));
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.render(0));
  await page.waitForTimeout(300);
  fs.writeFileSync(path.join(ROOT, "build/taps.json"), JSON.stringify(await page.evaluate(() => window.TAP_TIMES)));
  return { browser, page };
}

(async () => {
  const mode = process.argv[2] || "stills";
  const { browser, page } = await open();
  if (mode === "stills") {
    const dir = path.join(ROOT, "build/stills");
    fs.mkdirSync(dir, { recursive: true });
    for (const s of (process.argv[3] || "").split(",").filter(Boolean)) {
      const t = parseFloat(s);
      await page.evaluate(t => window.render(t), t);
      await page.screenshot({ path: path.join(dir, `t${t.toFixed(2)}.png`) });
    }
  } else {
    const out = process.argv[3] || path.join(ROOT, "build/video_noaudio.mp4");
    const fps = parseInt(process.argv[4] || TL.fps, 10);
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
