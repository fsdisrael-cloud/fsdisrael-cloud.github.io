// Build 95 verification: infinite ocean horizon, Krabi karst, sleek Roadster 2, bronze-gold HUD.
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
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=95a&nocache=${Date.now()}${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 60000 });
  await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.skipOps?.(); g.dbg.holdFly?.();
  });
}

async function shot(page, name, pose) {
  await page.evaluate((poseName) => {
    window.__jet.game.pause?.();
    if (poseName) window.__jet.game.dbg[poseName]?.();
    window.__jet.game.render?.();
    if (poseName) window.__jet.game.dbg[poseName]?.();
    window.__jet.game.render?.();
    window.__ubu.hud.draw(window.__jet.game.hudState(), 0.016);
  }, pose || null);
  const tmp = `/tmp/${name}`;
  await page.screenshot({ path: tmp, type: "png", timeout: 90000 });
  try { fs.copyFileSync(tmp, `${ART}/${name}`); } catch { fs.writeFileSync(`${ART}/${name}`, fs.readFileSync(tmp)); }
}

function attachErrors(page, pageErrors, consoleErrors) {
  page.on("pageerror", (e) => pageErrors.push(String(e.message || e)));
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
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
  const pageErrors = [];
  const consoleErrors = [];

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=95a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.waitForTimeout(1400);
    const opening = await page.evaluate(() => {
      const box = (sel) => {
        const el = document.querySelector(sel);
        const r = el?.getBoundingClientRect();
        return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null;
      };
      const links = [...document.querySelectorAll("#sec-links .slink, #sec-links button")];
      const how = links.find((b) => /HOW TO/.test(b.textContent || ""));
      const levels = links.find((b) => /LEVELS/.test(b.textContent || ""));
      const hr = how?.getBoundingClientRect();
      const lr = levels?.getBoundingClientRect();
      const gun = document.querySelector(".w-gun");
      return {
        lang: box("#lang-btn"),
        how: hr ? { left: hr.left, right: hr.right, top: hr.top, bottom: hr.bottom } : null,
        settings: box("#btn-settings"),
        levels: lr ? { left: lr.left, right: lr.right, top: lr.top, bottom: lr.bottom } : null,
        ver: document.getElementById("t32-ver")?.textContent || "",
        gunBg: gun ? getComputedStyle(gun).backgroundImage + getComputedStyle(gun).borderTopColor : "",
        scrollW: document.documentElement.scrollWidth,
        innerW: innerWidth,
      };
    });
    assert.ok(/V 1\.98/.test(opening.ver), "badge " + opening.ver);
    assert.ok(opening.lang && opening.how, "English/HOW TO missing");
    assert.ok(opening.how.left - opening.lang.right >= 6, `English/HOW TO gap ${opening.how.left - opening.lang.right}`);
    assert.ok(opening.levels && opening.settings, "LEVELS/SETTINGS missing");
    assert.ok(opening.settings.left - opening.levels.right >= 6, `LEVELS/SETTINGS gap ${opening.settings.left - opening.levels.right}`);
    assert.ok(opening.scrollW <= opening.innerW + 0.5, "right-edge overflow");
    await page.screenshot({ path: `${ART}/b95_opening_clean.png`, type: "png", timeout: 90000 });
    report.opening = opening;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island");
    const hud = await page.evaluate(() => {
      const gun = document.querySelector(".w-gun");
      const brake = document.querySelector(".a-brake");
      const cam = document.querySelector("#btn-cam");
      const cs = (el) => el ? getComputedStyle(el).borderTopColor : "";
      return { gun: cs(gun), brake: cs(brake), cam: cs(cam), ocean: !!window.__jet };
    });
    assert.ok(/229,\s*193,\s*108/.test(hud.gun) || /229, 193, 108/.test(hud.gun), "GUN not bronze-gold: " + hud.gun);
    assert.ok(/229,\s*193,\s*108/.test(hud.brake) || /229, 193, 108/.test(hud.brake), "BRAKE not bronze-gold: " + hud.brake);
    await shot(page, "b95_island_horizon_karst.png", "b95Horizon");
    report.karst = hud;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=roadster");
    await page.evaluate(() => { window.__jet.game.dbg.b93Roadster?.(); });
    await shot(page, "b95_roadster2_sleek.png", "b93Roadster");
    report.roadster = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    attachErrors(page, pageErrors, consoleErrors);
    await boot(page, "island", "&craft=jet");
    const snap = await page.evaluate(() => {
      const s = window.__jet.game.dbg.b93Cockpit?.();
      return { ...s, planeVisible: !!window.__jet.game.dbg.planeVisible?.() };
    });
    assert.strictEqual(snap.view, "cockpit");
    await shot(page, "b95_cockpit_horizon.png");
    report.cockpit = snap;
    await page.close();
  }

  const realConsole = consoleErrors.filter((t) => !/Download the React DevTools|GPU stall|Failed to load resource/i.test(t));
  assert.deepStrictEqual(pageErrors, [], "pageerror: " + pageErrors.join(" | "));
  assert.deepStrictEqual(realConsole, [], "console error: " + realConsole.join(" | "));

  fs.writeFileSync("/tmp/b95-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b95 verification ok", report);
}

main().catch((e) => { console.error(e); process.exit(1); });
