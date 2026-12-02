#!/usr/bin/env node
/**
 * gen-sfx.js — synthesizes the whole sound-effect kit + music bed as
 * 16-bit mono WAVs. Zero npm dependencies (pure Node), fully deterministic.
 *
 *   node scripts/gen-sfx.js
 *
 * Output: public/audio/*.wav
 */

const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "..", "public", "audio", "sfx");
const SR = 44100;

// ---------------------------------------------------------------- utilities

// Deterministic PRNG (mulberry32) so every run produces identical files.
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Write a 16-bit PCM mono WAV file.
function writeWav(file, samples, sampleRate = SR) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    let s = samples[i];
    s = s > 1 ? 1 : s < -1 ? -1 : s;
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  fs.writeFileSync(file, buf);
  console.log(`  wrote ${path.basename(file)}  (${(buf.length / 1024).toFixed(0)} KB)`);
}

// Normalize a buffer so its peak sits at `peak`.
function normalize(samples, peak = 0.9) {
  let max = 0;
  for (const s of samples) max = Math.max(max, Math.abs(s));
  if (max === 0) return samples;
  const g = peak / max;
  for (let i = 0; i < samples.length; i++) samples[i] *= g;
  return samples;
}

// ------------------------------------------------------------------ sounds

// Noise whoosh: band-swept noise with a bell envelope. ~0.62s
function whoosh() {
  const dur = 0.62;
  const n = Math.floor(SR * dur);
  const out = new Float64Array(n);
  const rand = rng(12345);
  let lp = 0;
  let hp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const noise = rand() * 2 - 1;
    // cutoff sweeps up then down (bell)
    const a = 0.04 + 0.55 * Math.sin(Math.PI * t);
    lp += a * (noise - lp);
    hp = lp - (lp * 0.02 + hp * 0.98); // remove DC rumble
    const env = Math.pow(Math.sin(Math.PI * t), 1.6);
    out[i] = hp * env;
  }
  return normalize(out, 0.8);
}

// Glitch: bit-crushed gated noise bursts. ~0.5s
function glitch() {
  const dur = 0.5;
  const n = Math.floor(SR * dur);
  const out = new Float64Array(n);
  const rand = rng(777);
  let step = 0;
  let hold = 0;
  let cur = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    if (hold <= 0) {
      // new random burst every 8–30ms
      hold = Math.floor(SR * (0.008 + rand() * 0.022));
      cur = (Math.floor(rand() * 7) - 3) / 3; // stepped levels
      step = rand() > 0.5 ? 1 : -1;
    }
    hold--;
    const env = Math.pow(1 - t, 0.7);
    out[i] = cur * env * (step > 0 ? 1 : 0.7);
  }
  return normalize(out, 0.75);
}

// Riser: rising sine sweep + noise, ending in a soft impact. ~1.3s
function riser() {
  const dur = 1.3;
  const n = Math.floor(SR * dur);
  const out = new Float64Array(n);
  const rand = rng(4242);
  let phase = 0;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const freq = 170 * Math.exp(t * 2.4); // 170 -> ~1700 Hz
    phase += (2 * Math.PI * freq) / SR;
    const tone = Math.sin(phase);
    const noise = rand() * 2 - 1;
    lp += 0.02 + 0.4 * t * (noise - lp);
    const env = Math.pow(t, 2.1);
    out[i] = (tone * 0.55 + lp * 0.45) * env;
  }
  // small impact on the tail
  for (let i = Math.floor(n * 0.93); i < n; i++) {
    const t = (i - n * 0.93) / (n * 0.07);
    out[i] += Math.sin(2 * Math.PI * 90 * (i / SR)) * Math.exp(-t * 5) * 0.5;
  }
  return normalize(out, 0.85);
}

// Bass hit: pitch-dropping sine thump. ~0.55s
function bassHit() {
  const dur = 0.55;
  const n = Math.floor(SR * dur);
  const out = new Float64Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const freq = 42 + 78 * Math.exp(-t * 16); // 120 -> 42 Hz
    phase += (2 * Math.PI * freq) / SR;
    const env = Math.exp(-t * 6.5);
    out[i] = Math.sin(phase) * env;
    // sub layer
    out[i] += Math.sin(2 * Math.PI * 36 * (i / SR)) * Math.exp(-t * 5) * 0.55;
  }
  return normalize(out, 0.95);
}

// Pop: quick pitch-drop blip with a click transient. ~0.28s
function pop() {
  const dur = 0.28;
  const n = Math.floor(SR * dur);
  const out = new Float64Array(n);
  const rand = rng(999);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const freq = 150 + 520 * Math.exp(-t * 16);
    phase += (2 * Math.PI * freq) / SR;
    const env = Math.exp(-t * 13);
    out[i] = Math.sin(phase) * env;
    if (t < 0.006) out[i] += (rand() * 2 - 1) * 0.6 * (1 - t / 0.006);
  }
  return normalize(out, 0.85);
}

// Click: ultra-short UI tick. ~0.09s
function click() {
  const dur = 0.09;
  const n = Math.floor(SR * dur);
  const out = new Float64Array(n);
  const rand = rng(31337);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] =
      Math.sin(2 * Math.PI * 2400 * t) * Math.exp(-t * 70) * 0.6 +
      (rand() * 2 - 1) * Math.exp(-t * 150) * 0.4;
  }
  return normalize(out, 0.7);
}

// Tick: soft counter tick. ~0.12s
function tick() {
  const dur = 0.12;
  const n = Math.floor(SR * dur);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = Math.sin(2 * Math.PI * 1500 * t) * Math.exp(-t * 55) * 0.5;
  }
  return normalize(out, 0.55);
}

// Shimmer: high sparkle cluster. ~0.9s
function shimmer() {
  const dur = 0.9;
  const n = Math.floor(SR * dur);
  const out = new Float64Array(n);
  const partials = [2100, 2650, 3300, 4150, 5200];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let s = 0;
    for (let p = 0; p < partials.length; p++) {
      const f = partials[p] * (1 + 0.002 * Math.sin(2 * Math.PI * (0.7 + p) * t));
      s += Math.sin(2 * Math.PI * f * t) / (p + 1.4);
    }
    const env = Math.exp(-t * 3.2) * (1 + 0.25 * Math.sin(2 * Math.PI * 5 * t));
    out[i] = s * env * 0.35;
  }
  return normalize(out, 0.6);
}

// Music bed: warm minor pad + slow pulse, 60s, loops seamlessly-ish. Low volume.
function musicBed() {
  const dur = 60;
  const n = Math.floor(SR * dur);
  const out = new Float64Array(n);
  // A minor add9 voicing
  const chord = [110.0, 164.81, 220.0, 261.63, 329.63, 493.88];
  const phases = chord.map(() => 0);
  const detPhases = chord.map(() => 0);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let s = 0;
    for (let c = 0; c < chord.length; c++) {
      const f = chord[c];
      phases[c] += (2 * Math.PI * f) / SR;
      detPhases[c] += (2 * Math.PI * f * 1.004) / SR;
      const w = 1 / (1 + c * 0.55);
      s += (Math.sin(phases[c]) + Math.sin(detPhases[c]) * 0.7) * w;
    }
    // slow amplitude breathing (8s cycle)
    const lfo = 0.72 + 0.28 * Math.sin((2 * Math.PI * t) / 8);
    // soft low pulse (heartbeat-ish, 0.5 Hz)
    const pulse = 0.85 + 0.15 * Math.sin(2 * Math.PI * 0.5 * t);
    out[i] = s * lfo * pulse * 0.06;
    // gentle warm sub
    out[i] += Math.sin(2 * Math.PI * 55 * t) * 0.02 * lfo;
  }
  // fade in / out to avoid clicks at the edges
  const fade = Math.floor(SR * 1.5);
  for (let i = 0; i < fade; i++) {
    out[i] *= i / fade;
    out[n - 1 - i] *= i / fade;
  }
  return normalize(out, 0.28);
}

// --------------------------------------------------------------------- main

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  console.log(`Generating SFX kit into ${OUT} ...`);

  const kit = [
    ["whoosh.wav", whoosh],
    ["glitch.wav", glitch],
    ["riser.wav", riser],
    ["bass-hit.wav", bassHit],
    ["pop.wav", pop],
    ["click.wav", click],
    ["tick.wav", tick],
    ["shimmer.wav", shimmer],
    ["music-bed.wav", musicBed],
  ];

  for (const [name, fn] of kit) {
    writeWav(path.join(OUT, name), fn());
  }

  console.log("Done.");
}

main();
[exit code: 0]