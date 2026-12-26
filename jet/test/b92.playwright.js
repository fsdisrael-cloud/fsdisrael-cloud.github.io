// Build 92 verification: storm carrier cinema, clean HUD stacks, stealth jet cockpit.
import { spawn } from "child_process";
import http from "http";
import fs from "fs";
import assert from "assert";

const ART = "/opt/cursor/artifacts";
fs.mkdirSync(ART, { recursive: true });

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => resolve({ code: res.statusCode, body: d }));
    }).on("error", reject);
  });
}

async function ensureServer() {
  try {
    const r = await get("http://127.0.0.1:8765/jet/index.html");
    if (r.code === 200) return null;
  } catch { /* start */ }
  const srv = spawn("python3", ["-m", "http.server", "8765"], { cwd: new URL("../..", import.meta.url).pathname, stdio: "ignore" });
  for (let i = 0; i < 40; i++) {
    try {
      const r = await get("http://127.0.0.1:8765/jet/index.html");
      if (r.body.includes("X-JET")) return srv;
    } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  srv.kill();
  throw new Error("server failed");
}

async function boot(page, scene, extra = "") {
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=92a&nocache=${Date.now()}${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 60000 });
  await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.skipOps?.(); g.dbg.holdFly?.();
  });
}

function boxesOverlap(a, b) {
  if (!a || !b) return false;
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function boxOf(el) {
  const r = el?.getBoundingClientRect();
  return r && r.width > 1 && r.height > 1 ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height } : null;
}

async function hudBoxes(page) {
  return page.evaluate(() => {
    const box = (sel) => {
      const el = document.querySelector(sel);
      const r = el?.getBoundingClientRect();
      const cs = el ? getComputedStyle(el) : null;
      const vis = !!(el && cs && cs.display !== "none" && cs.visibility !== "hidden" && +cs.opacity > 0.05 && r && r.width > 1 && r.height > 1);
      return vis ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height } : null;
    };
    return {
      exit: box("#btn-exit"),
      cam: box("#btn-cam"),
      autoland: box("#btn-autoland"),
      radar: box("#radar"),
      thr: box("#thr"),
      stick: box("#stick"),
    };
  });
}

function assertCleanHud(snap, label) {
  const keys = ["exit", "cam", "autoland", "radar", "thr", "stick"];
  for (const k of keys) assert.ok(snap[k], `${label}: missing ${k}`);
  assert.ok(snap.cam.top >= snap.exit.bottom + 10, `${label}: CAM not >=10px below X (cam.top=${snap.cam.top} exit.bottom=${snap.exit.bottom})`);
  const pairs = [
    ["exit", "cam"], ["exit", "autoland"], ["exit", "radar"], ["exit", "thr"], ["exit", "stick"],
    ["cam", "autoland"], ["cam", "radar"], ["cam", "thr"], ["cam", "stick"],
    ["autoland", "radar"], ["autoland", "thr"], ["autoland", "stick"],
    ["radar", "thr"], ["radar", "stick"],
    ["thr", "stick"],
  ];
  for (const [a, b] of pairs) {
    assert.ok(!boxesOverlap(snap[a], snap[b]), `${label}: ${a} overlaps ${b} ${JSON.stringify({ a: snap[a], b: snap[b] })}`);
  }
}

async function main() {
  const srv = await ensureServer();
  let chromium;
  try { ({ chromium } = await import("playwright")); }
  catch { const pw = await import("/tmp/pw/node_modules/playwright/index.js"); chromium = pw.chromium || pw.default?.chromium; }
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--use-gl=angle", "--use-angle=swiftshader"],
  });
  const report = {};

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "carrier");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      const s = g.dbg.b92Storm?.();
      g.advance(0.12);
      g.dbg.b92Storm?.();
      g.render?.();
      window.__ubu.hud.draw(g.hudState(), 0.016);
      return s;
    });
    await page.evaluate(() => { window.__jet.game.dbg.b92Storm?.(); window.__jet.game.render?.(); window.__ubu.hud.draw(window.__jet.game.hudState(), 0.016); });
    assert.ok(snap?.carrier, "storm carrier missing");
    assert.ok(snap.lights >= 2, "searchlights missing");
    assert.ok(snap.meatball, "meatball missing");
    assert.ok(snap.bolts >= 1, "lightning bolt missing");
    assert.strictEqual(snap.weather, "storm", "storm weather missing");
    await page.screenshot({ path: `${ART}/b92_storm_carrier_searchlights.png`, type: "png" });
    report.storm = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      g.render?.();
      window.__ubu.hud.draw(g.hudState(), 0.016);
    });
    const snap = await hudBoxes(page);
    assertCleanHud(snap, "portrait");
    const fit = await page.evaluate(() => {
      const box = (sel) => {
        const el = document.querySelector(sel);
        const r = el?.getBoundingClientRect();
        return r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null;
      };
      const canvas = document.getElementById("game-canvas")?.getBoundingClientRect();
      return {
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
        innerH: window.innerHeight,
        canvas: canvas ? { left: canvas.left, top: canvas.top, right: canvas.right, bottom: canvas.bottom, w: canvas.width, h: canvas.height } : null,
        wcam: box("#wcam"),
        brake: box(".a-brake"),
        flares: box(".a-flare"),
        stick: box("#stick"),
      };
    });
    assert.ok(fit.scrollW <= fit.innerW, `portrait scrollWidth ${fit.scrollW} > innerWidth ${fit.innerW}`);
    assert.ok(fit.canvas && fit.canvas.left <= 0.5 && fit.canvas.top <= 0.5 && fit.canvas.right >= fit.innerW - 0.5 && fit.canvas.bottom >= fit.innerH - 0.5, "canvas does not cover the viewport: " + JSON.stringify(fit.canvas));
    for (const k of ["wcam", "brake", "flares", "stick"]) {
      assert.ok(fit[k], `portrait missing ${k}`);
      assert.ok(fit[k].right <= fit.innerW + 0.5, `${k} clips past right edge ${fit[k].right} > ${fit.innerW}`);
      assert.ok(fit[k].left >= -0.5, `${k} clips past left edge`);
    }
    await page.screenshot({ path: `${ART}/b92_portrait_clean_hud.png`, type: "png" });
    report.portrait = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      g.render?.();
      window.__ubu.hud.draw(g.hudState(), 0.016);
    });
    const snap = await hudBoxes(page);
    assertCleanHud(snap, "landscape");
    await page.screenshot({ path: `${ART}/b92_landscape_clean_hud.png`, type: "png" });
    report.landscape = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island", "&craft=jet");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      const s = g.dbg.b92Cockpit?.();
      g.advance(0.08);
      g.render?.();
      window.__ubu.hud.draw(g.hudState(), 0.016);
      return { ...s, cockpit: document.body.classList.contains("cockpit"), canopy: getComputedStyle(document.getElementById("canopy-glass")).display !== "none" };
    });
    await page.evaluate(() => { window.__jet.game.dbg.b92Cockpit?.(); window.__jet.game.render?.(); window.__ubu.hud.draw(window.__jet.game.hudState(), 0.016); });
    assert.strictEqual(snap.view, "cockpit");
    assert.strictEqual(snap.craft, "jet");
    assert.ok(snap.cockpit, "cockpit body class missing");
    assert.ok(snap.canopy, "canopy glass hidden");
    await page.screenshot({ path: `${ART}/b92_jet_cockpit.png`, type: "png" });
    report.cockpit = snap;
    await page.close();
  }

  fs.writeFileSync("/tmp/b92-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b92 verification ok", report);
}

main().catch((e) => { console.error(e); process.exit(1); });
