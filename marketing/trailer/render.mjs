// Renders the SNOB trailer: steps window.renderFrame(t) at 30 fps in headless Chromium, pipes
// JPEG frames into ffmpeg, then muxes the score loudness-normalised to −14 LUFS / −1 dBTP.
//
//   node marketing/trailer/render.mjs                 full render → public/trailer/snob-trailer.mp4
//   node marketing/trailer/render.mjs --stills 0,5.5  PNG stills → marketing/trailer/build/stills/
//
// Needs the repo root served on PORT (default 3210):  python3 -m http.server 3210
// and the score built first:                           python3 marketing/trailer/score.py
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // preinstalled globally
import { spawn } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const BUILD = join(HERE, "build");
const PORT = process.env.PORT || 3210;
const URL = `http://127.0.0.1:${PORT}/marketing/trailer/index.html`;
const args = process.argv.slice(2);
const stillsArg = args.includes("--stills") ? args[args.indexOf("--stills") + 1] : null;
const fromArg = args.includes("--from") ? parseFloat(args[args.indexOf("--from") + 1]) : 0;
const toArg = args.includes("--to") ? parseFloat(args[args.indexOf("--to") + 1]) : null;

/** Integrated loudness and true peak via ffmpeg's EBU R128 meter. */
function ebur(file) {
  return new Promise((resolve, reject) => {
    const p = spawn("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]);
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("close", () => {
      const sum = err.slice(err.lastIndexOf("Summary:"));
      const I = parseFloat((sum.match(/I:\s+(-?[\d.]+) LUFS/) || [])[1]);
      const TP = parseFloat((sum.match(/Peak:\s+(-?[\d.]+|-inf) dBFS/) || [])[1]);
      if (Number.isFinite(I)) resolve({ I, TP });
      else reject(new Error("ebur128 parse failed"));
    });
  });
}

function run(cmd, argv, opts = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, argv, { stdio: ["pipe", "inherit", "inherit"], ...opts });
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))));
  });
}

const browser = await chromium.launch({ args: ["--font-render-hinting=none", "--disable-lcd-text"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(URL, { waitUntil: "networkidle" });
await page.evaluate(() => window.ready);
const { FPS, DUR } = await page.evaluate(() => window.TRAILER);
const stage = await page.$("#stage");

if (stillsArg) {
  const dir = join(BUILD, "stills");
  mkdirSync(dir, { recursive: true });
  for (const s of stillsArg.split(",")) {
    const t = parseFloat(s);
    await page.evaluate((t) => window.renderFrame(t), t);
    await stage.screenshot({ path: join(dir, `t${t.toFixed(2).padStart(5, "0")}.png`) });
  }
  console.log(`stills → ${dir}`);
} else {
  mkdirSync(BUILD, { recursive: true });
  const silent = join(BUILD, "picture.mp4");
  const ff = spawn("ffmpeg", [
    "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-maxrate", "14M", "-bufsize", "28M", "-pix_fmt", "yuv420p",
    "-profile:v", "high", "-level", "4.2", "-x264-params", "keyint=60:min-keyint=30", "-movflags", "+faststart", silent,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ${c}`)))));
  const first = Math.round(fromArg * FPS), last = Math.round((toArg ?? DUR) * FPS);
  const t0 = Date.now();
  for (let f = first; f < last; f++) {
    await page.evaluate((t) => window.renderFrame(t), f / FPS);
    const buf = await stage.screenshot({ type: "jpeg", quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if (f % 60 === 0) process.stdout.write(`\rframe ${f}/${last}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await done;
  console.log(`\npicture → ${silent}`);

  const score = join(BUILD, "score.wav");
  if (!existsSync(score)) throw new Error("build/score.wav missing — run score.py first");
  const outDir = join(ROOT, "public", "trailer");
  mkdirSync(outDir, { recursive: true });
  const out = join(outDir, "snob-trailer.mp4");
  // Master: gain → 4× oversampled limiter (≈ true-peak) → measure, iterating until −14 LUFS; then
  // check the AAC mux itself, because the encoder adds overshoot, and tighten the ceiling if needed.
  const master = join(BUILD, "score-master.wav");
  let ceiling = -2.0, gain = 0, stats;
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < 4; i++) {
      await run("ffmpeg", ["-y", "-loglevel", "error", "-i", score, "-af",
        `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=${Math.pow(10, ceiling / 20).toFixed(4)}:attack=1:release=60:level=0:latency=1,aresample=48000`,
        "-c:a", "pcm_s24le", master]);
      const m = await ebur(master);
      if (Math.abs(m.I + 14) < 0.15) break;
      gain += -14 - m.I;
    }
    await run("ffmpeg", [
      "-y", "-loglevel", "error", "-i", silent, "-i", master, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
      "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", out,
    ]);
    stats = await ebur(out);
    console.log(`master pass ${pass}: gain ${gain.toFixed(2)} dB, ceiling ${ceiling} dBFS → ${stats.I} LUFS, ${stats.TP} dBTP`);
    if (stats.TP <= -1.1 && Math.abs(stats.I + 14) <= 0.5) break;
    ceiling -= 0.4;
  }
  await run("ffmpeg", ["-y", "-loglevel", "error", "-ss", "29.9", "-i", out, "-frames:v", "1", "-q:v", "2", join(outDir, "snob-trailer-poster.jpg")]);
  console.log(`trailer → ${out}`);
}
if (errors.length) { console.error("page errors:\n" + errors.join("\n")); process.exitCode = 1; }
await browser.close();
