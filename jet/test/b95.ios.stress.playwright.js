// Build 95: iPhone Safari stress — stick stays visible, no page errors, 300+ frames.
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
  const mover = document.querySelector("#stick .stk-mover");
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      vis: cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.2,
      w: r.width, h: r.height, left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      filter: cs.filter, clip: cs.clipPath, overflow: cs.overflow,
      transform: cs.transform,
      onScreen: r.width > 40 && r.height > 40 && r.bottom > 0 && r.right > 0 && r.left < innerWidth && r.top < innerHeight,
    };
  };
  return { stick: box(stick), mover: box(mover), inGame: document.body.classList.contains("in-game") };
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

  await page.goto(`http://127.0.0.1:8765/jet/index.html?scene=island&craft=roadster&v=95s&nocache=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 90000 });
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 60000 });
  await page.evaluate(() => { window.__jet.game.dbg.skipOps?.(); window.__jet.game.dbg.holdFly?.(); window.__jet.game.dbg.setLives?.(99); });

  await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.setLives?.(99);
    for (let i = 0; i < 320; i++) {
      g.dbg.holdFly?.();
      g.dbg.setLives?.(99);
      g.advance?.(0.033);
    }
    g.setView?.("cockpit");
    g.dbg.holdFly?.();
    g.setView?.("chase");
    g.dbg.b93Msl?.();
    g.dbg.holdFly?.();
    g.render?.();
  });

  await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.skipOps?.();
    g.dbg.holdFly?.();
    g.dbg.setLives?.(99);
    document.body.classList.remove("eject-cine");
    g.pause?.();
  });
  const stick = await page.locator("#stick").boundingBox();
  assert.ok(stick, "stick missing");
  for (let i = 0; i < 18; i++) {
    const x = stick.x + stick.width * (0.55 + (i % 3) * 0.08);
    const y = stick.y + stick.height * (0.28 + (i % 3) * 0.08);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + ((i % 2) ? 14 : -12), y + ((i % 3) ? 10 : -8));
    await page.mouse.up();
    await page.evaluate(() => { window.__ubu.controls?._joy?.(null); window.__jet.game.dbg.holdFly?.(); });
    const snap = await page.evaluate(hotasSnap);
    assert.ok(snap.stick?.vis && snap.stick?.onScreen, "stick vanished during drag " + i + " " + JSON.stringify(snap.stick));
    assert.ok(snap.mover?.vis, "gloved stick mover vanished during drag " + i);
    assert.ok(snap.mover.w > 40 && snap.mover.w < 220 && snap.mover.h > 40 && snap.mover.h < 320, "stick mover exploded or collapsed: " + JSON.stringify(snap.mover));
    assert.ok(snap.mover.bottom > 0 && snap.mover.top < 844, "stick mover left the screen during drag " + i);
    assert.ok(!snap.mover?.filter || snap.mover.filter === "none", "stick mover still has CSS filter");
  }

  await page.evaluate(() => { window.__ubu.controls?._joy?.(null); window.__jet.game.dbg.holdFly?.(); window.__jet.game.resume?.(); window.__jet.game.dbg.holdFly?.(); });
  const after = await page.evaluate(hotasSnap);
  assert.ok(after.stick?.vis && after.stick?.onScreen, "stick missing after 300 frames: " + JSON.stringify(after.stick));
  assert.ok(after.mover?.vis, "mover missing after 300 frames");
  assert.ok(after.mover.w > 40 && after.mover.w < 220 && after.mover.bottom > 400, "mover offscreen after 300 frames: " + JSON.stringify(after.mover));
  assert.ok(after.stick.overflow !== "hidden", "stick overflow hidden clips the glove");

  const live = await page.evaluate(() => window.__ubu.state());
  assert.strictEqual(live, "playing", "game froze / left playing state");
  assert.deepStrictEqual(pageErrors, [], "pageerror: " + pageErrors.join(" | "));
  const realConsole = consoleErrors.filter((t) => !/Download the React DevTools|GPU stall/i.test(t));
  assert.deepStrictEqual(realConsole, [], "console error: " + realConsole.join(" | "));

  await browser.close();
  if (srv) srv.kill();
  console.log("b95 ios stress ok", { stick: after.stick, mover: after.mover });
}

main().catch((e) => { console.error(e); process.exit(1); });
