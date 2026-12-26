// Build 89 verification: terrains, targets, dogfight/gifts, cinematic eject.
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

async function boot(page, scene) {
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=89n&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 60000 });
  await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.skipOps?.(); g.dbg.holdFly?.();
  });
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

  // CITY
  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "city");
    await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.b89Goto?.("city");
      g.dbg.stage?.();
      g.advance(0.15);
    });
    await page.evaluate(() => window.__jet.game.render?.());
    await page.waitForTimeout(180);
    const seat = await page.evaluate(() => window.__jet.game.dbg.b89Seat?.() || []);
    const buried = seat.filter((s) => s.buried);
    assert.ok(seat.length > 0, "city spawned no ground/sea targets");
    assert.strictEqual(buried.length, 0, "city buried targets " + JSON.stringify(buried));
    await page.evaluate(() => window.__jet.game.render?.());
    await page.screenshot({ path: `${ART}/b89_city_bombing.png`, type: "png" });
    report.city = { targets: seat.length, buried: buried.length };
    await page.close();
  }

  // DESERT
  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "desert");
    await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.b89Goto?.("desert");
      g.advance(0.35);
    });
    await page.evaluate(() => window.__jet.game.render?.());
    await page.waitForTimeout(180);
    const seat = await page.evaluate(() => window.__jet.game.dbg.b89Seat?.() || []);
    const buried = seat.filter((s) => s.buried);
    assert.ok(seat.length > 0, "desert spawned no ground/sea targets");
    assert.strictEqual(buried.length, 0, "desert buried targets " + JSON.stringify(buried));
    await page.evaluate(() => window.__jet.game.render?.());
    await page.screenshot({ path: `${ART}/b89_desert_oasis.png`, type: "png" });
    report.desert = { targets: seat.length, buried: buried.length };
    await page.close();
  }

  // DOGFIGHT + GIFTS
  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      const s = g.dbg.b89Dogfight?.();
      g.advance(0.08);
      g.render?.();
      return s;
    });
    await page.evaluate(() => window.__jet.game.render?.());
    await page.waitForTimeout(120);
    assert.ok(snap && snap.jets >= 1, "dogfight missing enemy jet");
    assert.ok(snap.gifts >= 1, "dogfight missing gift");
    await page.screenshot({ path: `${ART}/b89_dogfight_gifts.png`, type: "png" });
    report.dogfight = snap;
    await page.close();
  }

  // EJECT ROCKETS
  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "city");
    await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      g.dbg.eject?.();
      g.advance(0.55);
      g.dbg.b89EjectCam?.("rockets");
      g.render?.();
    });
    await page.evaluate(() => { window.__jet.game.dbg.b89EjectCam?.("rockets"); window.__jet.game.render?.(); });
    await page.waitForTimeout(80);
    await page.screenshot({ path: `${ART}/b89_eject_rockets.png`, type: "png" });
    const t = await page.evaluate(() => window.__jet.game.dbg.crashT?.());
    report.ejectRockets = { t };
    await page.close();
  }

  // EJECT PARACHUTE
  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "desert");
    await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      g.dbg.eject?.();
      g.advance(4.4);
      g.dbg.b89EjectCam?.("chute");
      g.render?.();
    });
    await page.evaluate(() => { window.__jet.game.dbg.b89EjectCam?.("chute"); window.__jet.game.render?.(); });
    await page.waitForTimeout(80);
    await page.screenshot({ path: `${ART}/b89_eject_parachute.png`, type: "png" });
    const t = await page.evaluate(() => window.__jet.game.dbg.crashT?.());
    report.ejectChute = { t };
    await page.close();
  }

  fs.writeFileSync("/tmp/b89-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b89 verification ok", report);
}

main().catch((e) => { console.error(e); process.exit(1); });
