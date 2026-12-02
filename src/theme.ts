// theme.ts — single source of truth for colors, easings, springs, fonts.
// Skill rule 9: NEVER inline a hex color or easing inside a component.
import { Easing } from "remotion";

export const theme = {
  colors: {
    // Dark "developer" base with a subtle blue-green shift (GitHub dark inspired).
    bg: "#0A0E14",        // deep near-black base
    bgAlt: "#0E1620",     // secondary surface / panel base
    surface: "rgba(255, 255, 255, 0.045)", // glass fill
    surfaceStrong: "rgba(255, 255, 255, 0.075)",
    stroke: "rgba(255, 255, 255, 0.10)",   // glass hairline
    strokeSoft: "rgba(255, 255, 255, 0.06)",

    // THE hero color — "hack green". At most one glowing element per frame.
    primary: "#3FB950",
    primarySoft: "#56D364",
    primaryDeep: "#2EA043",

    // Accents used sparingly.
    accent: "#22D3EE",   // cyan
    accentSoft: "#67E8F9",
    warn: "#E3B341",     // amber — caution / merge conflict
    danger: "#F85149",   // red — "scam" exclusive

    text: "#F5F7FA",
    textDim: "rgba(245, 247, 250, 0.62)",
    textFaint: "rgba(245, 247, 250, 0.34)",
    ink: "#0A0E14",
    deepest: "#05080C",      // page floor, below bg
    inkOnPrimary: "#04140A", // type sitting on the hero green
    codeText: "rgba(245,247,250,0.86)", // plain source text in code panes

    // Language dots (GitHub's own language colors).
    langJs: "#F1E05A",
    langTs: "#3178C6",

    glow: "rgba(63, 185, 80, 0.45)",
    glowCyan: "rgba(34, 211, 238, 0.35)",
  },
  fonts: {
    // Self-hosted, bundled in public/fonts (no render-time network fetch).
    display: "'SpaceGrotesk', system-ui, sans-serif",
    body: "'SpaceGrotesk', system-ui, sans-serif",
    mono: "'JetBrainsMono', ui-monospace, monospace",
  },
  // THE easing curves. Linear is forbidden (skill rule 1).
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),      // easeOutExpo — entrances
    outBack: Easing.bezier(0.34, 1.56, 0.64, 1),
    inOut: Easing.bezier(0.83, 0, 0.17, 1),   // easeInOutQuint — moves
    in: Easing.bezier(0.7, 0, 0.84, 0),       // exits only
  },
  spring: {
    snappy: { damping: 14, stiffness: 160, mass: 0.6 }, // words, UI pops
    smooth: { damping: 20, stiffness: 90, mass: 1 },    // big blocks
    bouncy: { damping: 11, stiffness: 170, mass: 0.7 }, // playful accents
    gentle: { damping: 26, stiffness: 70, mass: 1.1 },  // camera / large panels
  },
} as const;

// Shared radii / spacing tokens.
export const R = {
  r: 26,
  rLg: 34,
  rSm: 16,
} as const;

/** Channel triplets for the palette, so translucent tints stay theme-driven. */
export const RGB = {
  primary: "63,185,80",
  primarySoft: "86,211,100",
  accent: "34,211,238",
  accentSoft: "103,232,249",
  warn: "227,179,65",
  danger: "248,81,73",
} as const;

/** rgba() built from a palette triplet + alpha (never a literal color). */
export const tint = (rgb: string, alpha: number) => `rgba(${rgb},${alpha})`;

export const BRAND = {
  channel: "DevByte",
  title: "3 GitHub Hacks",
  kicker: "GitHub tips the pros use",
  handle: "@devbyte",
} as const;
[exit code: 0]