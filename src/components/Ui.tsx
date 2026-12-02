// components/Ui.tsx — themed control kit: inline SVG icons (never emoji),
// glass surfaces, chips, buttons, search bars, cursor, toast.
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme, R, RGB, tint } from "../theme";

export type IconName =
  | "star" | "branch" | "eye" | "lock" | "key" | "search" | "bolt" | "code"
  | "terminal" | "check" | "arrowRight" | "copy" | "book" | "fork" | "play"
  | "shield" | "sparkle" | "chevronRight" | "globe" | "fire";

const PATHS: Record<IconName, React.ReactNode> = {
  star: <><path d="M12 3.6l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 10l6.1-.9z" /></>,
  branch: <><circle cx="6.5" cy="5.5" r="2.4" /><circle cx="6.5" cy="18.5" r="2.4" /><circle cx="17.5" cy="8.5" r="2.4" /><path d="M6.5 8v8M8.9 5.5h4.2a2.4 2.4 0 0 1 2.4 2.4v.1" /><path d="M17.5 11v1.5a3 3 0 0 1-3 3H8.9" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="9.5" rx="2.2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>,
  key: <><circle cx="8" cy="14" r="4" /><path d="M11 11l8-8M16 5l2.4 2.4M14.2 6.8l2.4 2.4" /></>,
  search: <><circle cx="11" cy="11" r="6.2" /><path d="M15.8 15.8L21 21" /></>,
  bolt: <><path d="M13.5 3L5.5 13H11l-.7 8 8-10.5H13z" /></>,
  code: <><path d="M8.5 8.5L4 12l4.5 3.5M15.5 8.5L20 12l-4.5 3.5M13.5 6.5l-3 11" /></>,
  terminal: <><rect x="3" y="4.5" width="18" height="15" rx="2.4" /><path d="M7 9.5l3 3-3 3M13 15.5h4" /></>,
  check: <><path d="M4.5 12.5l4.6 4.6L19.5 6.8" /></>,
  arrowRight: <><path d="M4 12h15M13 6l6 6-6 6" /></>,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2.2" /><path d="M5.5 15H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v.5" /></>,
  book: <><path d="M4 5.5A2 2 0 0 1 6 3.5h13v15H6a2 2 0 0 0-2 2z" /><path d="M4 20.5V5.5" /></>,
  fork: <><circle cx="6.5" cy="5.5" r="2.4" /><circle cx="6.5" cy="18.5" r="2.4" /><circle cx="17.5" cy="18.5" r="2.4" /><path d="M6.5 8v8M17.5 16v-3a3 3 0 0 0-3-3H8.9" /></>,
  play: <><path d="M8 5.5l11 6.5-11 6.5z" /></>,
  shield: <><path d="M12 3l7 3v5c0 4.4-3 7.8-7 10-4-2.2-7-5.6-7-10V6z" /><path d="M9 12l2 2 4-4.5" /></>,
  sparkle: <><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /></>,
  chevronRight: <><path d="M9.5 6l6 6-6 6" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.6 2.6 15.4 0 18M12 3c-2.6 2.6-2.6 15.4 0 18" /></>,
  fire: <><path d="M12 3s5 4.2 5 9a5 5 0 0 1-10 0c0-1.6.7-2.9 1.6-3.9.3 1.3 1.2 2 2.2 2C11.8 8.4 12 5.6 12 3z" /></>,
};

export const Icon: React.FC<{ name: IconName; size?: number; color?: string; stroke?: number; fill?: boolean; style?: React.CSSProperties }> = ({
  name,
  size = 26,
  color = "currentColor",
  stroke = 1.7,
  fill = false,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ display: "block", flexShrink: 0, ...style }}
    aria-hidden
  >
    {fill ? <g fill={color} stroke="none">{PATHS[name]}</g> : PATHS[name]}
  </svg>
);

/** Translucent glass surface. */
export const Glass: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  strong?: boolean;
  radius?: number;
  glow?: boolean;
}> = ({ children, style, strong = false, radius = R.r, glow = false }) => (
  <div
    style={{
      background: strong ? theme.colors.surfaceStrong : theme.colors.surface,
      border: `1px solid ${theme.colors.stroke}`,
      borderRadius: radius,
      backdropFilter: "blur(12px)",
      boxShadow: glow
        ? `0 30px 70px -30px rgba(0,0,0,0.7), 0 0 50px -14px ${theme.colors.glow}`
        : "0 24px 60px -34px rgba(0,0,0,0.65)",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Pill label. */
export const Chip: React.FC<{ children: React.ReactNode; tone?: "green" | "cyan" | "amber" | "red" | "ghost"; style?: React.CSSProperties }> = ({
  children,
  tone = "ghost",
  style,
}) => {
  const map = {
    green: { bg: tint(RGB.primary, 0.16), bd: tint(RGB.primarySoft, 0.5), fg: theme.colors.primarySoft },
    cyan: { bg: tint(RGB.accent, 0.14), bd: tint(RGB.accentSoft, 0.45), fg: theme.colors.accentSoft },
    amber: { bg: tint(RGB.warn, 0.14), bd: tint(RGB.warn, 0.5), fg: theme.colors.warn },
    red: { bg: tint(RGB.danger, 0.14), bd: tint(RGB.danger, 0.5), fg: theme.colors.danger },
    ghost: { bg: theme.colors.surface, bd: theme.colors.stroke, fg: theme.colors.textDim },
  }[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: "9px 18px",
        borderRadius: 999,
        background: map.bg,
        border: `1px solid ${map.bd}`,
        color: map.fg,
        fontFamily: theme.fonts.body,
        fontSize: 20,
        fontWeight: 600,
        ...style,
      }}
    >
      {children}
    </span>
  );
};

/** Primary / ghost pill button with press animation. */
export const Button: React.FC<{
  label: string;
  delay?: number;
  pressedAt?: number;
  tone?: "primary" | "ghost";
  icon?: IconName;
  glow?: boolean;
  style?: React.CSSProperties;
}> = ({ label, delay = 0, pressedAt, tone = "primary", icon, glow = false, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: theme.spring.snappy });
  const press = pressedAt !== undefined ? spring({ frame: frame - pressedAt, fps, config: theme.spring.bouncy }) : 0;
  const pulse = glow ? 1 + Math.sin(frame / 12) * 0.02 : 1;
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [22, 0])}px) scale(${(1 - press * 0.06) * pulse})`,
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        padding: "17px 34px",
        borderRadius: 999,
        fontFamily: theme.fonts.body,
        fontSize: 24,
        fontWeight: 700,
        color: tone === "primary" ? theme.colors.inkOnPrimary : theme.colors.text,
        background:
          tone === "primary"
            ? `linear-gradient(140deg, ${theme.colors.primarySoft}, ${theme.colors.primary})`
            : theme.colors.surface,
        border: `1px solid ${tone === "primary" ? "rgba(255,255,255,0.22)" : theme.colors.stroke}`,
        boxShadow: tone === "primary" ? `0 18px 45px -18px ${theme.colors.glow}, 0 0 40px -12px ${theme.colors.glow}` : "none",
        ...style,
      }}
    >
      {icon ? <Icon name={icon} size={24} color="currentColor" /> : null}
      {label}
    </div>
  );
};

/** Search field with an animated typed query + blinking caret. */
export const SearchBar: React.FC<{
  query: string;
  typedChars?: number;
  active?: number;
  caret?: boolean;
  delay?: number;
  width?: number;
  style?: React.CSSProperties;
}> = ({ query, typedChars = query.length, active = 0, caret = true, delay = 0, width = 820, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: theme.spring.smooth });
  const shown = query.slice(0, Math.max(0, Math.floor(typedChars)));
  const blink = caret && Math.floor(frame / 15) % 2 === 0;
  return (
    <div
      style={{
        width,
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [30, 0])}px) scale(${interpolate(p, [0, 1], [0.96, 1])})`,
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "20px 26px",
        borderRadius: R.r,
        background: "rgba(6,10,15,0.72)",
        border: `1.5px solid rgba(${63 + active * 30}, ${185 + active * 30}, ${80 + active * 40}, ${0.2 + active * 0.6})`,
        boxShadow: active > 0.05 ? `0 0 ${46 * active}px -8px ${theme.colors.glow}` : "0 24px 60px -34px rgba(0,0,0,0.7)",
        ...style,
      }}
    >
      <Icon name="search" size={30} color={active > 0.3 ? theme.colors.primarySoft : theme.colors.textDim} stroke={2} />
      <div style={{ flex: 1, fontFamily: theme.fonts.mono, fontSize: 30, color: theme.colors.text, whiteSpace: "nowrap", overflow: "hidden" }}>
        {shown}
        {blink ? <span style={{ color: theme.colors.primarySoft }}>|</span> : null}
      </div>
    </div>
  );
};

/** A soft glowing cursor pointer that glides to a target. */
export const Cursor: React.FC<{
  x: number;
  y: number;
  at?: number;       // frame when the clicks happen
  pulse?: boolean;
  scale?: number;
}> = ({ x, y, at, pulse = false, scale = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - (at ?? 0), fps, config: theme.spring.bouncy });
  const click = at !== undefined && frame >= at ? 1 + Math.max(0, Math.sin((frame - at) / 3)) * 0.12 : 1;
  const float = pulse ? Math.sin(frame / 16) * 3 : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y + float, transform: `scale(${scale * click})`, filter: `drop-shadow(0 0 14px ${theme.colors.glow})`, opacity: pop }}>
      <svg width={44} height={44} viewBox="0 0 24 24" fill={theme.colors.text} stroke={theme.colors.ink} strokeWidth={1.2}>
        <path d="M5 3l9.5 9.5-4.2.6 2.4 5-2.2 1-2.3-5-3.2 3z" />
      </svg>
    </div>
  );
};

/** Success toast with a check burst. */
export const Toast: React.FC<{ text: string; at: number; style?: React.CSSProperties }> = ({ text, at, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const p = spring({ frame: frame - at, fps, config: theme.spring.bouncy });
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 16,
        padding: "18px 30px",
        borderRadius: 999,
        background: `linear-gradient(140deg, ${theme.colors.primary}, ${theme.colors.primaryDeep})`,
        color: theme.colors.inkOnPrimary,
        fontFamily: theme.fonts.body,
        fontSize: 24,
        fontWeight: 700,
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [28, 0])}px) scale(${interpolate(p, [0, 1], [0.7, 1])})`,
        boxShadow: `0 24px 60px -18px ${theme.colors.glow}`,
        ...style,
      }}
    >
      <span style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(4,20,10,0.18)", display: "grid", placeItems: "center" }}>
        <Icon name="check" size={22} color={theme.colors.inkOnPrimary} stroke={2.6} />
      </span>
      {text}
    </div>
  );
};

/** Continuous slow camera pan/zoom (Ken Burns for composed scenes). */
export const Camera: React.FC<{
  children: React.ReactNode;
  zoomFrom?: number;
  zoomTo?: number;
  panX?: number;
  panY?: number;
  durationFrames?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ children, zoomFrom = 1.0, zoomTo = 1.06, panX = 0, panY = 0, durationFrames = 150, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const z = interpolate(frame - delay, [0, durationFrames], [zoomFrom, zoomTo], { easing: theme.ease.inOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const x = interpolate(frame - delay, [0, durationFrames], [0, panX], { easing: theme.ease.inOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const y = interpolate(frame - delay, [0, durationFrames], [0, panY], { easing: theme.ease.inOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <div style={{ width: "100%", height: "100%", transform: `scale(${z}) translate(${x}px, ${y}px)`, ...style }}>{children}</div>;
};
[exit code: 0]