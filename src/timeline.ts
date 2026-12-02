// timeline.ts — the single source of truth for the video timeline.
// 1800 frames @ 30 fps = 60.0 s. One VO line sits at the start of every scene,
// so the narration is synced to the visuals by construction (no ffmpeg maths).
import { FPS, TOTAL_FRAMES, TOTAL_SECONDS } from "./constants";

export { TOTAL_FRAMES, TOTAL_SECONDS };

const s = (seconds: number) => Math.round(seconds * FPS);

/** Scene boundaries (frame where each scene starts). */
export const T = {
  hook: s(0),        // 0
  stars: s(5),       // 150
  code: s(17),       // 510
  vs: s(29),         // 870
  cli: s(41),        // 1230
  cta: s(53),        // 1590
  end: TOTAL_FRAMES, // 1800
} as const;

export interface SceneDef {
  id: string;
  name: string;
  from: number;
  duration: number;
}

const span = (from: number, next: number) => next - from;

export const SCENES: SceneDef[] = [
  { id: "hook",  name: "Hook — 3 hacks, 60 seconds", from: T.hook,  duration: span(T.hook, T.stars) },
  { id: "stars", name: "Hack 1 — Blazing fast search", from: T.stars, duration: span(T.stars, T.code) },
  { id: "code",  name: "Hack 2 — Jump into any code",  from: T.code,  duration: span(T.code, T.vs) },
  { id: "vs",    name: "Hack 3 — Copy from any repo",  from: T.vs,    duration: span(T.vs, T.cli) },
  { id: "cli",   name: "Pro move — gh CLI",            from: T.cli,   duration: span(T.cli, T.cta) },
  { id: "cta",   name: "CTA — Save & follow",          from: T.cta,   duration: span(T.cta, T.end) },
];
[exit code: 0]