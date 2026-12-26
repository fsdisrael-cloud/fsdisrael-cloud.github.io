// Build 93 verification screenshots and UI checks.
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
  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=${scene}&v=93a&nocache=${Date.now()}${extra}`, { waitUntil: "domcontentloaded", timeout: 60000 });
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
  await page.screenshot({ path: tmp, type: "png" });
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
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "carrier", "&tod=night");
    await page.evaluate(() => { window.__jet.game.dbg.b92Storm?.(); window.__jet.game.render?.(); });
    await shot(page, "b93_storm_carrier_clouds.png", "b92Storm");
    report.storm = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island", "&craft=jet");
    const snap = await page.evaluate(() => window.__jet.game.dbg.b93Cockpit?.());
    assert.strictEqual(snap.view, "cockpit");
    await shot(page, "b93_clean_jet_cockpit.png");
    report.cockpit = snap;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "city", "&tod=day");
    await page.evaluate(() => { window.__jet.game.dbg.b90City?.(); window.__jet.game.dbg.b93Ccip?.(); });
    await shot(page, "b93_ccip_bombing.png");
    await shot(page, "b93_city_daylight.png");
    report.cityDay = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "city", "&tod=night");
    await page.evaluate(() => { window.__jet.game.dbg.b90City?.(); });
    await shot(page, "b93_city_night.png");
    report.cityNight = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "desert");
    await page.evaluate(() => { window.__jet.game.dbg.b93Moab?.(); window.__jet.game.advance?.(1.1); });
    await shot(page, "b93_moab_mushroom.png", "b93MoabCam");
    report.moab = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    await shot(page, "b93_portrait_bottom_controls.png");
    const boxes = await page.evaluate(() => {
      const box = (sel) => {
        const el = document.querySelector(sel);
        const r = el?.getBoundingClientRect();
        return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null;
      };
      return { weapons: box("#weapons"), eject: box("#eject-handles"), aux: box("#aux"), thr: box("#thr"), stick: box("#stick") };
    });
    assert.ok(boxes.weapons && boxes.weapons.bottom > 780, "weapon bar not near bottom");
    report.portrait = boxes;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    await page.evaluate(() => { window.__jet.game.dbg.b93Msl?.(); window.__jet.game.render?.(); });
    await page.waitForTimeout(400);
    await shot(page, "b93_msl_cam_green_flir.png");
    report.msl = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island", "&craft=roadster");
    await page.evaluate(() => { window.__jet.game.dbg.b93Roadster?.(); });
    await shot(page, "b93_roadster_redesigned.png", "b93Roadster");
    report.roadster = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await boot(page, "island");
    await page.evaluate(() => { window.__jet.game.dbg.b93Eject?.(); window.__jet.game.render?.(); });
    await shot(page, "b93_eject_pilot_redesigned.png", "b93Eject");
    report.eject = true;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=93b&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.waitForTimeout(1200);
    const opening = await page.evaluate(() => {
      const box = (sel) => {
        const el = document.querySelector(sel);
        const r = el?.getBoundingClientRect();
        return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: r.width, h: r.height } : null;
      };
      return {
        plate: box(".t26-plate"),
        reroll: box("#btn-reroll"),
        settings: box("#btn-settings"),
        settingsLabel: document.querySelector("#btn-settings span")?.textContent || "",
        gear: !!document.querySelector("#btn-settings .gear-ico"),
        tap: box("#tap-fly"),
        levels: box("#sec-links .slink:last-child") || box("#sec-links button:last-child"),
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
        bronze: getComputedStyle(document.querySelector("#btn-reroll")).borderColor,
        ver: document.getElementById("t32-ver")?.textContent || "",
      };
    });
    assert.ok(opening.plate && opening.reroll, "opening logo or SCENE & JET missing");
    assert.ok(opening.reroll.top - opening.plate.bottom >= 12, "SCENE & JET overlaps the X-JET logo");
    assert.ok(opening.plate.top < 90, "X-JET logo is not raised under the top bar");
    assert.ok(/SETTINGS/.test(opening.settingsLabel), "SETTINGS label missing");
    assert.ok(opening.gear, "mechanical gear icon missing");
    assert.ok(opening.levels && opening.settings, "LEVELS or SETTINGS missing");
    assert.ok(opening.settings.left - opening.levels.right >= 8, "LEVELS overlaps SETTINGS");
    assert.ok(opening.scrollW <= opening.innerW + 0.5, "opening screen overflows right edge");
    assert.ok(/2\.03|103/.test(opening.ver), "version badge is not V 2.03");
    await shot(page, "b93_opening_screen.png");
    report.opening = opening;
    await page.close();
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await page.goto(`http://127.0.0.1:8765/jet/index.html?v=93a&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
    await page.evaluate(() => window.__openSceneJet?.());
    await page.waitForSelector("#menu-back", { timeout: 10000 });
    const back = await page.evaluate(() => {
      const inner = document.getElementById("era-back");
      const home = document.getElementById("menu-home");
      const navBack = document.getElementById("menu-back");
      const hr = home?.getBoundingClientRect();
      const nr = navBack?.getBoundingClientRect();
      return {
        inner: !!inner,
        text: navBack?.textContent || "", top: nr?.top, left: nr?.left, visible: !!(nr && nr.width > 20 && nr.height > 16),
        home: home ? { text: home.textContent, visible: hr.width > 20 && hr.height > 16, left: hr.left } : null,
        navBack: navBack ? { text: navBack.textContent, visible: nr.width > 20 && nr.height > 16, left: nr.left } : null,
      };
    });
    assert.ok(!back.inner, "duplicate inner BACK still present");
    assert.ok(back.visible, "BACK button missing");
    assert.ok(/BACK/.test(back.text), "BACK label missing");
    assert.ok(back.navBack?.visible, "top-left BACK missing");
    assert.ok(back.home?.visible, "top-left HOME missing");
    assert.ok(/HOME/.test(back.home.text), "HOME label missing");
    await page.click("#menu-back");
    const closed = await page.evaluate(() => document.getElementById("panel").classList.contains("hidden"));
    assert.ok(closed, "BACK did not close SCENE & JET");
    report.back = back;
    await page.close();
  }

  fs.writeFileSync("/tmp/b93-ok.json", JSON.stringify(report, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("b93 verification ok", report);
}

main().catch((e) => { console.error(e); process.exit(1); });
