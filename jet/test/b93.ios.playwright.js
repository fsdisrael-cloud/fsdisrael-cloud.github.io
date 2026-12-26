// Build 93: mobile Safari-style viewport must boot, fly, and keep HOTAS visible with zero page/console errors.
import { spawn } from "child_process";
import http from "http";
import assert from "assert";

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

function hotasSnap() {
  const stick = document.querySelector("#stick");
  const thr = document.querySelector("#thr");
  const mover = document.querySelector("#stick .stk-mover");
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      vis: cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.2,
      w: r.width, h: r.height, left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      onScreen: r.width > 40 && r.height > 40 && r.bottom > 0 && r.right > 0 && r.left < innerWidth && r.top < innerHeight,
    };
  };
  return { stick: box(stick), thr: box(thr), mover: box(mover), inGame: document.body.classList.contains("in-game") };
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
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  });
  const pageErrors = [];
  const consoleErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e.message || e)));
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });

  await page.goto(`http://127.0.0.1:8765/jet/index.html?v=93c&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 60000 });
  await page.evaluate(() => { window.__jet.game.dbg.skipOps?.(); window.__jet.game.dbg.holdFly?.(); });
  await page.waitForTimeout(1200);

  const snap = await page.evaluate(hotasSnap);
  assert.ok(snap.inGame, "not in game");
  assert.ok(snap.stick?.vis && snap.stick?.onScreen, "right joystick missing: " + JSON.stringify(snap.stick));
  assert.ok(snap.thr?.vis && snap.thr?.onScreen, "throttle missing: " + JSON.stringify(snap.thr));
  assert.ok(snap.mover?.vis, "stick mover missing");

  await page.evaluate(() => {
    const stick = document.getElementById("stick");
    const r = stick.getBoundingClientRect();
    const x = r.left + r.width * 0.5, y = r.top + r.height * 0.45;
    const t = new Touch({ identifier: 7, target: stick, clientX: x, clientY: y });
    stick.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, cancelable: true, touches: [t], changedTouches: [t] }));
  });
  await page.waitForTimeout(200);
  const afterTouch = await page.evaluate(hotasSnap);
  assert.ok(afterTouch.stick?.vis && afterTouch.stick?.onScreen, "right joystick hidden after touchstart");
  assert.ok(afterTouch.thr?.vis && afterTouch.thr?.onScreen, "throttle hidden after touchstart");

  assert.deepStrictEqual(pageErrors, [], "pageerror: " + pageErrors.join(" | "));
  assert.deepStrictEqual(consoleErrors, [], "console error: " + consoleErrors.join(" | "));

  await browser.close();
  if (srv) srv.kill();
  console.log("b93 ios stability ok", { stick: snap.stick, thr: snap.thr, pageErrors, consoleErrors });
}

main().catch((e) => { console.error(e); process.exit(1); });
