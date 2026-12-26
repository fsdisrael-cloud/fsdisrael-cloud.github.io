/* X-BASS 4.9.6 chrome: mechanical click, black navigation veil, labeled BACK/HOME. */
(function () {
  "use strict";
  var clickCtx = null;
  var veilTimer = 0;

  function safeResume(ctx) {
    try {
      if (window.XBassAudioUnlock && XBassAudioUnlock.session) XBassAudioUnlock.session();
      else if ("audioSession" in navigator) { try { navigator.audioSession.type = "playback"; } catch (e) {} }
      if (ctx && (ctx.state === "suspended" || ctx.state === "interrupted")) {
        var p = ctx.resume();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }

  function clickSound() {
    try {
      if (window.XBassSynth40 && XBassSynth40.unlock) try { XBassSynth40.unlock(); } catch (e) {}
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (window.XBassAudioUnlock && XBassAudioUnlock.session) XBassAudioUnlock.session();
      else if ("audioSession" in navigator) { try { navigator.audioSession.type = "playback"; } catch (err) {} }
      if (!clickCtx) clickCtx = new Ctx();
      var ctx = clickCtx;
      safeResume(ctx);
      var t0 = ctx.currentTime;
      var n = Math.max(1, Math.floor(ctx.sampleRate * 0.028));
      var buf = ctx.createBuffer(1, n, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < n; i++) {
        var env = Math.pow(1 - i / n, 3.2);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1850, t0);
      bp.Q.value = 1.15;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.03);
      src.connect(bp); bp.connect(g); g.connect(ctx.destination);
      src.start(t0); src.stop(t0 + 0.032);
      var o = ctx.createOscillator();
      var og = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(420, t0);
      o.frequency.exponentialRampToValueAtTime(180, t0 + 0.025);
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(0.08, t0 + 0.002);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.028);
      o.connect(og); og.connect(ctx.destination);
      o.start(t0); o.stop(t0 + 0.03);
    } catch (e) {}
  }

  function veilEl() {
    var el = document.getElementById("xbass-veil");
    if (el) return el;
    el = document.createElement("div");
    el.id = "xbass-veil";
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
    return el;
  }

  function showVeil() {
    try {
      var el = veilEl();
      el.classList.add("on");
      clearTimeout(veilTimer);
      veilTimer = setTimeout(hideVeil, 420);
    } catch (e) {}
  }
  function hideVeil() {
    try {
      var el = document.getElementById("xbass-veil");
      if (el) el.classList.remove("on");
    } catch (e) {}
  }

  function labelNav(btn) {
    if (!btn || btn.dataset.navLabeled === "1") return;
    var nav = btn.getAttribute("data-nav") || btn.getAttribute("data-tsnav") || "";
    var aria = (btn.getAttribute("aria-label") || "").toLowerCase();
    var isBack = nav === "back" || aria === "back" || btn.classList.contains("s3-back");
    var isHome = nav === "home" || aria === "home";
    if (!isBack && !isHome) return;
    btn.dataset.navLabeled = "1";
    btn.classList.add("nav-chip");
    if (btn.classList.contains("icon-chip")) {
      btn.innerHTML = isBack ? "<span>←</span>" : "<span>⌂</span>";
    } else {
      btn.innerHTML = isBack ? "<span>← BACK</span>" : "<span>⌂ HOME</span>";
    }
    btn.setAttribute("aria-label", isBack ? "Back" : "Home");
  }

  function ensureSettingsNav() {
    var head = document.querySelector("#set33 .s3-head");
    if (!head || head.querySelector("[data-nav=home]")) return;
    var home = document.createElement("button");
    home.type = "button";
    home.className = "nav-btn nav-chip";
    home.setAttribute("data-nav", "home");
    home.setAttribute("aria-label", "Home");
    home.innerHTML = "<span>⌂ HOME</span>";
    home.dataset.navLabeled = "1";
    home.addEventListener("click", function () {
      try { if (window.XBassSettings33) XBassSettings33.close(); } catch (e) {}
      try { if (window.XBass) XBass.open("home"); } catch (e) {}
    });
    var back = head.querySelector(".s3-back");
    if (back) {
      back.classList.add("nav-btn");
      back.setAttribute("data-nav", "back");
      labelNav(back);
      head.insertBefore(home, back.nextSibling);
    } else {
      head.insertBefore(home, head.firstChild);
    }
  }

  function paintNav() {
    document.querySelectorAll("[data-nav=back], [data-nav=home], [data-tsnav=back], [data-tsnav=home], .s3-back").forEach(labelNav);
    ensureSettingsNav();
  }

  function isNavControl(el) {
    if (!el || !el.closest) return false;
    return !!(el.closest("[data-nav], [data-tsnav], .hit, .s3-back, .s3-done, .play-go, .song-card, .recent, #btn-song"));
  }

  function boot() {
    veilEl();
    paintNav();
    document.addEventListener("pointerdown", function (e) {
      var btn = e.target && e.target.closest && e.target.closest("button, .hit, .song-card, .recent");
      if (!btn) return;
      clickSound();
      if (isNavControl(btn)) showVeil();
    }, true);
    document.addEventListener("click", function () {
      setTimeout(hideVeil, 40);
      paintNav();
    }, true);
    var mo = new MutationObserver(function () { paintNav(); });
    mo.observe(document.body, { childList: true, subtree: true });
    window.XBassUI496 = { click: clickSound, veil: showVeil, hide: hideVeil, paintNav: paintNav };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
