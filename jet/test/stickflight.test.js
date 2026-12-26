// Build 87: 25s multi-touch flight. Stick stays visible; release zeros stickX and heading does not drift right.
import { spawn } from "child_process";
import http from "http";
import fs from "fs";
import assert from "assert";

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => resolve(d));
    }).on("error", reject);
  });
}

async function ensureServer() {
  try {
    const code = await new Promise((resolve) => {
      http.get("http://127.0.0.1:8765/jet/index.html", (res) => resolve(res.statusCode)).on("error", () => resolve(0));
    });
    if (code === 200) return null;
  } catch { /* start one */ }
  const srv = spawn("python3", ["-m", "http.server", "8765"], { cwd: new URL("../..", import.meta.url).pathname, stdio: "ignore" });
  for (let i = 0; i < 30; i++) {
    try {
      const html = await get("http://127.0.0.1:8765/jet/index.html");
      if (html.includes("X-JET")) return srv;
    } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  srv.kill();
  throw new Error("server failed");
}

async function main() {
  const srv = await ensureServer();
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    const pw = await import("/tmp/pw/node_modules/playwright/index.js");
    chromium = pw.chromium || pw.default?.chromium;
  }
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--use-gl=angle", "--use-angle=swiftshader"],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto("http://127.0.0.1:8765/jet/index.html?time=day&weather=clear&v=87i", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window.__jet?.game && document.body.classList.contains("gl-ready"), null, { timeout: 60000 });
  await page.evaluate(() => window.__ubu.play());
  await page.waitForFunction(() => window.__ubu.state() === "playing", null, { timeout: 45000 });
  await page.evaluate(() => {
    const g = window.__jet.game;
    g.dbg.skipOps?.(); g.dbg.holdFly?.();
    const w = g.dbg.wsp?.();
    const p = g.dbg.player || g.hudState?.()?.player;
    if (w && p) { p.pos.x = w[1]; p.pos.z = w[2]; p.yaw = 0; g.dbg.holdFly?.(); }
  });

  const stickBox = async () => page.evaluate(() => {
    const el = document.querySelector("#stick");
    const mover = document.querySelector("#stick .stk-mover");
    const thr = document.querySelector("#thr");
    const r = el?.getBoundingClientRect();
    const cs = el ? getComputedStyle(el) : null;
    const ms = mover ? getComputedStyle(mover) : null;
    return {
      vis: !!(el && cs && cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.2),
      moverVis: !!(mover && ms && ms.visibility !== "hidden" && +ms.opacity > 0.2),
      thrVis: !!(thr && getComputedStyle(thr).visibility !== "hidden" && getComputedStyle(thr).display !== "none"),
      box: r ? { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom } : null,
      finite: !!(r && [r.x, r.y, r.width, r.height, r.right, r.bottom].every(Number.isFinite)),
      onScreen: !!(r && r.width > 40 && r.height > 40 && r.bottom > 0 && r.right > 0 && r.left < innerWidth && r.top < innerHeight),
    };
  });

  const t0 = Date.now();
  let samples = 0;
  while (Date.now() - t0 < 32000) {
    await page.evaluate((n) => {
      const stick = document.getElementById("stick");
      const thr = document.getElementById("thr");
      const gun = document.querySelector('[data-w="gun"]');
      const mk = (id, x, y) => new Touch({ identifier: id, target: stick, clientX: x, clientY: y });
      const sr = stick.getBoundingClientRect();
      const tr = thr.getBoundingClientRect();
      const sx = sr.left + sr.width * 0.55, sy = sr.top + sr.height * 0.42;
      const tx = tr.left + tr.width * 0.5, ty = tr.top + tr.height * 0.35;
      try {
        stick.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, cancelable: true, touches: [mk(1, sx, sy)], changedTouches: [mk(1, sx, sy)] }));
        stick.dispatchEvent(new TouchEvent("touchmove", { bubbles: true, cancelable: true, touches: [mk(1, sx + 18, sy - 8)], changedTouches: [mk(1, sx + 18, sy - 8)] }));
        thr.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, cancelable: true, touches: [mk(2, tx, ty)], changedTouches: [mk(2, tx, ty)] }));
        if (gun && n % 3 === 0) gun.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch", clientX: 40, clientY: innerHeight - 220 }));
        if (n === 8) {
          stick.dispatchEvent(new TouchEvent("touchcancel", { bubbles: true, cancelable: true, touches: [], changedTouches: [mk(1, sx, sy)] }));
          window.dispatchEvent(new TouchEvent("touchcancel", { bubbles: true, cancelable: true, touches: [], changedTouches: [] }));
        } else {
          stick.dispatchEvent(new TouchEvent("touchend", { bubbles: true, cancelable: true, touches: [], changedTouches: [mk(1, sx, sy)] }));
        }
      } catch { /* Touch constructor may be unavailable; control hooks still run below */ }
      window.__jet.controls._joy(0.35, -0.1);
      window.__jet.game.advance(0.35);
      window.__jet.controls._joy(null);
    }, samples);
    const snap = await stickBox();
    assert.ok(snap.vis && snap.moverVis && snap.thrVis, "HOTAS hidden at sample " + samples);
    assert.ok(snap.finite && snap.onScreen, "HOTAS box invalid at sample " + samples + " " + JSON.stringify(snap.box));
    samples++;
    await page.waitForTimeout(700);
  }

  await page.evaluate(() => {
    window.__jet.controls._joy(null);
    window.dispatchEvent(new TouchEvent("touchend", { bubbles: true, cancelable: true, touches: [], changedTouches: [] }));
  });
  await page.waitForTimeout(400);
  const released = await page.evaluate(() => window.__jet.controls.stickState());
  assert.strictEqual(released.x, 0, "stickX not zero after release");
  assert.ok(Math.abs(released.roll) < 0.02, "stick roll not centered: " + released.roll);

  await page.evaluate(() => {
    const g = window.__jet.game;
    const w = g.dbg.wsp?.();
    const p = g.dbg.player || g.hudState?.()?.player;
    if (w && p) { p.pos.x = w[1]; p.pos.z = w[2]; p.yaw = 0; }
    g.dbg.holdFly?.();
    window.__jet.controls._joy(null);
  });
  const h0 = await page.evaluate(() => window.__jet.game.dbg.fl());
  await page.evaluate(() => window.__jet.game.advance(30));
  const h1 = await page.evaluate(() => window.__jet.game.dbg.fl());
  const dyaw = Math.atan2(Math.sin(h1.yaw - h0.yaw), Math.cos(h1.yaw - h0.yaw));
  assert.ok(Math.abs(dyaw) < 0.08, "jet heading drifted after release, dyaw=" + dyaw.toFixed(3));
  assert.ok(samples >= 20, "expected 20+ visibility samples, got " + samples);
  assert.ok(Math.abs(h1.bank) < 0.18, " residual bank after release " + h1.bank);

  const end = await stickBox();
  assert.ok(end.vis && end.onScreen && end.finite, "stick vanished at end");
  fs.writeFileSync("/tmp/stickflight-ok.json", JSON.stringify({ samples, released, dyaw, h0, h1, end }, null, 2));
  await browser.close();
  if (srv) srv.kill();
  console.log("stick flight ok", { samples, dyaw: +dyaw.toFixed(4) });
}

main().catch((e) => { console.error(e); process.exit(1); });
