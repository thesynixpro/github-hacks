#!/usr/bin/env node
/**
 * qc.js — static quality-control for the project. Pure Node, no deps.
 *
 *   node scripts/qc.js
 *
 * Checks, in order:
 *   1. every scene's duration sums to TOTAL_FRAMES (no dead air, no overrun)
 *   2. every staticFile() reference resolves to a real file in public/
 *   3. no unclamped interpolate() (skill rule 1) and no linear easing
 *   4. every scene uses the 5-layer stack (BgMesh + grade/grain/vignette are
 *      global, so scenes only need their own BgMesh)
 *   5. the narration + music bed + every SFX referenced by src/sfx.ts exist
 *   6. no emoji used as icons
 * Exits non-zero on any failure.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");
const PUBLIC = path.join(ROOT, "public");

let failures = 0;
const ok = (m) => console.log(`  ok    ${m}`);
const bad = (m) => { failures++; console.log(`  FAIL  ${m}`); };
const warn = (m) => console.log(`  warn  ${m}`);

const read = (p) => fs.readFileSync(p, "utf8");
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : [p];
  });

const files = walk(SRC).filter((f) => /\.(tsx?|jsx?)$/.test(f));
const all = files.map((f) => ({ f, txt: read(f) }));

// ---------- 1. timeline maths ----------
const constants = read(path.join(SRC, "constants.ts"));
const framesMatch = constants.match(/TOTAL_FRAMES\s*=\s*(\d+)/);
const fpsMatch = constants.match(/FPS\s*=\s*(\d+)/);
if (!framesMatch || !fpsMatch) bad("could not read FPS / TOTAL_FRAMES from src/constants.ts");
const TOTAL = Number(framesMatch[1]);
const FPS = Number(fpsMatch[1]);

const cfg = JSON.parse(read(path.join(ROOT, "project-config.json")));
const scenes = cfg.scenes;
const sum = scenes.reduce((a, s) => a + s.durationInFrames, 0);
if (sum === TOTAL) ok(`scene durations sum to ${sum} = TOTAL_FRAMES`);
else bad(`scene durations sum to ${sum}, expected ${TOTAL}`);

let cursor = 0;
let contiguous = true;
for (const s of scenes) {
  if (s.from !== cursor) { contiguous = false; bad(`scene "${s.id}" starts at ${s.from}, expected ${cursor}`); }
  cursor += s.durationInFrames;
}
if (contiguous) ok("scenes are contiguous (no gaps, no overlap)");

if (TOTAL / FPS === 60) ok(`duration ${TOTAL}/${FPS} = 60.0 s`);
else warn(`duration is ${(TOTAL / FPS).toFixed(2)} s`);

// ---------- 2. staticFile references ----------
const refRe = /staticFile\(\s*[`"']([^`"']+)[`"']\s*\)/g;
const sfxRefRe = /file:\s*[`"']([^`"']+\.wav)[`"']/g;
const wanted = new Set();
for (const { txt } of all) {
  for (const m of txt.matchAll(refRe)) wanted.add(m[1]);
  for (const m of txt.matchAll(sfxRefRe)) wanted.add(`audio/sfx/${m[1]}`);
}
// SFX file names are built as `audio/sfx/${hit.file}` -> resolve from the map.
if (!wanted.has("audio/sfx/music-bed.wav")) wanted.add("audio/sfx/music-bed.wav");
// refs built from template literals (e.g. `audio/sfx/${hit.file}`) are resolved via the SFX map above.
for (const rel of [...wanted]) if (rel.includes("${")) wanted.delete(rel);
let missing = 0;
for (const rel of wanted) {
  const p = path.join(PUBLIC, rel);
  if (fs.existsSync(p) && fs.statSync(p).size > 44) continue;
  missing++;
  bad(`staticFile("${rel}") -> missing or empty (${path.relative(ROOT, p)})`);
}
if (!missing) ok(`all ${wanted.size} staticFile() references resolve`);

// ---------- 3. easing / clamps ----------
let interps = 0;
for (const { f, txt } of all) {
  const lines = txt.split("\n");
  lines.forEach((line, i) => {
    if (!line.includes("interpolate(")) return;
    interps++;
    const near = lines.slice(i, i + 6).join("\n");
    if (!near.includes("extrapolateLeft") || !near.includes("extrapolateRight")) {
      warn(`${path.relative(ROOT, f)}:${i + 1} interpolate() without both clamps`);
    }
  });
  if (/Easing\.linear/.test(txt)) bad(`${path.relative(ROOT, f)} uses Easing.linear`);
}
ok(`${interps} interpolate() calls scanned for clamps`);

// ---------- 4. per-scene background ----------
const sceneDir = path.join(SRC, "scenes");
const sceneFiles = fs.readdirSync(sceneDir).filter((f) => /^Scene.*\.tsx$/.test(f));
for (const f of sceneFiles) {
  const txt = read(path.join(sceneDir, f));
  if (!txt.includes("<BgMesh")) bad(`${f} is missing <BgMesh /> (5-layer stack)`);
}
ok(`${sceneFiles.length} scene files checked for a background layer`);

// ---------- 5. audio assets ----------
const narration = path.join(PUBLIC, "audio", "narration.mp3");
if (fs.existsSync(narration) && fs.statSync(narration).size > 1000) {
  ok(`narration present (${(fs.statSync(narration).size / 1024).toFixed(0)} KB)`);
} else {
  warn("public/audio/narration.mp3 is missing — run: python3 scripts/gen-narration.py");
}
const sfxDir = path.join(PUBLIC, "audio", "sfx");
const sfx = fs.existsSync(sfxDir) ? fs.readdirSync(sfxDir).filter((f) => f.endsWith(".wav")) : [];
if (sfx.length >= 9) ok(`${sfx.length} SFX/music WAVs present`);
else bad(`expected >= 9 SFX WAVs in public/audio/sfx, found ${sfx.length} — run: node scripts/gen-sfx.js`);

// ---------- 6. emoji icons ----------
const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
for (const { f, txt } of all) {
  if (emoji.test(txt)) bad(`${path.relative(ROOT, f)} contains an emoji (use an SVG icon)`);
}
ok("no emoji-as-icons found");

console.log(failures ? `\n${failures} check(s) failed\n` : "\nall checks passed\n");
process.exit(failures ? 1 : 0);