// Build 94 verification screenshots: bronze-gold UI, karst islands, cockpit, Roadster, night, eject.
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
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=94a&nocache=${Date.now()}${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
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
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=94a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.waitForTimeout(1400);
    const opening = await page.evaluate(() => {
      const box = (sel) => {
        const el = document.querySelector(sel);
        const r = el?.getBoundingClientRect();
        return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null;
      };
      const links = [...document.querySelectorAll("#sec-links .slink, #sec-links button")];
      const levels = links.find((b) => /LEVELS/.test(b.textContent || ""));
      const lr = levels?.getBoundingClientRect();
      return {
        settings: box("#btn-settings"),
        levels: lr ? { left: lr.left, right: lr.right, top: lr.top, bottom: lr.bottom } : null,
        ver: document.getElementById("t32-ver")?.textContent || "",
        border: getComputedStyle(document.querySelector("#btn-reroll")).borderTopColor,
        scrollW: document.documentElement.scrollWidth,
        innerW: innerWidth,
      };
    });
    assert.ok(/V 1\.97/.test(opening.ver), "badge " + opening.ver);
    assert.ok(opening.levels && opening.settings, "LEVELS/SETTINGS missing");
    assert.ok(opening.settings.left - opening.levels.right >= 8, `LEVELS/SETTINGS gap ${opening.settings.left - opening.levels.right}`);
    assert.ok(opening.scrollW <= opening.innerW + 0.5, "right-edge overflow");
    await page.screenshot({ path: `${ART}/b94_opening_bronze_gold.png`, type: "png", timeout: 90000 });
    report.opening = opening;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=94b&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.evaluate(() => window.__openSceneJet?.());
    await page.waitForSelector("#menu-back", { timeout: 10000 });
    await page.waitForTimeout(400);
    const nav = await page.evaluate(() => {
      const back = document.getElementById("menu-back");
      const home = document.getElementById("menu-home");
      const br = back.getBoundingClientRect();
      const hr = home.getBoundingClientRect();
      return {
        back: { text: back.textContent, visible: br.width > 20 && br.left < 80 },
        home: { text: home.textContent, visible: hr.width > 20 },
      };
    });
    assert.ok(nav.back.visible && /BACK/.test(nav.back.text), "BACK missing");
    assert.ok(nav.home.visible && /HOME/.test(nav.home.text), "HOME missing");
    await page.screenshot({ path: `${ART}/b94_menu_back_home.png`, type: "png", timeout: 90000 });
    report.nav = nav;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    await shot(page, "b94_krabi_karst_islands.png", "b94Karst");
    report.karst = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island", "&craft=jet");
    const snap = await page.evaluate(() => {
      const s = window.__jet.game.dbg.b93Cockpit?.();
      const planeVisible = !!window.__jet.game.dbg.planeVisible?.();
      return { ...s, planeVisible };
    });
    assert.strictEqual(snap.view, "cockpit");
    await shot(page, "b94_clean_cockpit.png");
    report.cockpit = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island", "&craft=roadster");
    await page.evaluate(() => { window.__jet.game.dbg.b93Roadster?.(); });
    await shot(page, "b94_roadster2_clean.png", "b93Roadster");
    report.roadster = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "city", "&tod=night");
    await page.evaluate(() => { window.__jet.game.dbg.b90City?.(); });
    await shot(page, "b94_city_true_night.png");
    report.cityNight = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    await page.evaluate(() => { window.__jet.game.dbg.b93Eject?.(); window.__jet.game.render?.(); });
    await shot(page, "b94_eject_clean_cords.png", "b93Eject");
    report.eject = true;
    await page.close();
  }

  fs.writeFileSync("/tmp/b94-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b94 verification ok", report);
}

main().catch((e) => { console.error(e); process.exit(1); });
