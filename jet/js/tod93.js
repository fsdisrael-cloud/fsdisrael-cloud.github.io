// Build 93: remembered DAY / NIGHT flight lighting for every scene.
const KEY = "jet-tod-v93";

export function readTod() {
  try {
    const q = new URLSearchParams(location.search).get("tod") || new URLSearchParams(location.search).get("time");
    if (q === "night" || q === "day") return q;
  } catch { /* ignore */ }
  try {
    const s = localStorage.getItem(KEY);
    if (s === "night" || s === "day") return s;
  } catch { /* ignore */ }
  return "day";
}

export function writeTod(tod) {
  const v = tod === "night" ? "night" : "day";
  try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  try { document.body.classList.toggle("tod-night", v === "night"); document.body.classList.toggle("tod-day", v === "day"); } catch { /* ignore */ }
  return v;
}

export function applyTodToRun(run, sceneId) {
  if (!run) return run;
  const tod = readTod();
  if (sceneId === "carrier") {
    run.time = "night";
    run.weather = "storm";
    return run;
  }
  if (sceneId === "citynight") {
    run.time = "night";
    if (run.weather !== "storm") run.weather = "clear";
    return run;
  }
  if (sceneId === "city" || sceneId === "xitropolin") {
    run.time = tod === "night" ? "night" : "day";
    if (run.weather !== "storm") run.weather = "clear";
    return run;
  }
  run.time = tod === "night" ? "night" : "day";
  if (run.weather !== "storm") run.weather = "clear";
  return run;
}
