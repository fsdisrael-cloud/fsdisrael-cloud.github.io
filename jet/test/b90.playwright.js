// Build 90 verification: cinema boom, Red Ace, Mach cone, city strike, eject rockets v2.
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
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=90a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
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

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      const s = g.dbg.b90Boom?.();
      g.advance(0.12);
      g.render?.();
      const hs = g.hudState?.() || {};
      return { ...s, wc: g.dbg.wcState?.(), mission: hs.missionName, combo: hs.combo };
    });
    await page.evaluate(() => { window.__jet.game.dbg.b90Boom?.(); window.__jet.game.render?.(); });
    assert.ok(snap && snap.boom >= 1, "cinema boom missing");
    await page.screenshot({ path: `${ART}/b90_explosion_combo.png`, type: "png" });
    report.boom = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      const s = g.dbg.b90Ace?.();
      g.advance(0.08);
      g.dbg.b90Ace?.();
      g.render?.();
      const hs = g.hudState?.() || {};
      return { ace: !!s?.ace, hp: s?.hp, mission: hs.missionName, obj: hs.missionObj, locked: !!hs.redAce };
    });
    await page.evaluate(() => { window.__jet.game.dbg.b90Ace?.(); window.__jet.game.render?.(); });
    assert.ok(snap?.ace, "red ace missing");
    assert.strictEqual(snap.mission, "ISLAND ASSAULT");
    await page.screenshot({ path: `${ART}/b90_boss_ace.png`, type: "png" });
    report.ace = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.holdFly?.();
      g.setThrottle?.(0.98);
      const s = g.dbg.b90Mach?.();
      g.advance(0.2);
      g.render?.();
      return s;
    });
    await page.evaluate(() => { window.__jet.game.dbg.b90Mach?.(); window.__jet.game.render?.(); });
    assert.ok(snap && snap.throttle >= 0.9, "throttle not in afterburner");
    await page.screenshot({ path: `${ART}/b90_mach_cone.png`, type: "png" });
    report.mach = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "city");
    const snap = await page.evaluate(() => {
      const g = window.__jet.game;
      g.dbg.b90City?.();
      g.advance(0.12);
      g.render?.();
      return { mission: g.hudState?.().missionName, obj: g.hudState?.().missionObj };
    });
    await page.evaluate(() => { window.__jet.game.dbg.b90City?.(); window.__jet.game.render?.(); });
    assert.strictEqual(snap.mission, "CITY STRIKE");
    assert.ok(String(snap.obj || "").includes("ROOFTOP"), "city objective mismatch " + snap.obj);
    await page.screenshot({ path: `${ART}/b90_city_strike.png`, type: "png" });
    report.city = snap;
    await page.close();
  }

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
    await page.screenshot({ path: `${ART}/b90_eject_rockets_v2.png`, type: "png" });
    const t = await page.evaluate(() => window.__jet.game.dbg.crashT?.());
    report.eject = { t };
    await page.close();
  }

  fs.writeFileSync("/tmp/b90-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b90 verification ok", report);
}

main().catch((e) => { console.error(e); process.exit(1); });
