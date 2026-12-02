// components/Motion.tsx — reusable motion primitives (skill §1–3, §11–13).
import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { theme } from "../theme";

type SpringCfg = { damping: number; stiffness: number; mass: number };

/** Premium entrance: opacity + translateY + scale together (rule 2). */
export const Entrance: React.FC<{
  delay?: number;
  y?: number;
  scaleFrom?: number;
  blur?: boolean;
  config?: SpringCfg;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ delay = 0, y = 42, scaleFrom = 0.94, blur = false, config = theme.spring.smooth, children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config });
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [y, 0])}px) scale(${interpolate(p, [0, 1], [scaleFrom, 1])})`,
        filter: blur ? `blur(${interpolate(p, [0, 1], [10, 0])}px)` : undefined,
        willChange: "transform, opacity",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Staggered list: children rendered with 3–6 frame offsets (rule 3). */
export const Stagger: React.FC<{
  start?: number;
  per?: number;
  y?: number;
  config?: SpringCfg;
  children: React.ReactNode[];
}> = ({ start = 0, per = 5, y = 36, config = theme.spring.snappy, children }) => (
  <>
    {React.Children.toArray(children).map((child, i) => (
      <Entrance key={i} delay={start + i * per} y={y} config={config}>
        {child}
      </Entrance>
    ))}
  </>
);

/** Word-by-word reveal. Splits on spaces; "\n" forces a line break. */
export const WordReveal: React.FC<{
  text: string;
  delay?: number;
  per?: number;
  lineGap?: number;
  justify?: React.CSSProperties["justifyContent"];
  style?: React.CSSProperties;
  wordStyle?: React.CSSProperties;
  highlight?: string[]; // words painted with the hero color
}> = ({ text, delay = 0, per = 3, lineGap = 18, justify = "center", style, wordStyle, highlight = [] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = text.split("\n");
  let idx = 0;
  const hi = new Set(highlight.map((w) => w.toLowerCase()));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: lineGap, alignItems: justify === "center" ? "center" : "flex-start", ...style }}>
      {lines.map((line, li) => (
        <div key={li} style={{ display: "flex", flexWrap: "wrap", gap: "0.28em", justifyContent: justify }}>
          {line.split(" ").filter(Boolean).map((word) => {
            const i = idx++;
            const p = spring({ frame: frame - delay - i * per, fps, config: theme.spring.snappy });
            const isHi = hi.has(word.toLowerCase().replace(/[.,!?]/g, ""));
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  opacity: p,
                  color: isHi ? theme.colors.primarySoft : undefined,
                  transform: `translateY(${interpolate(p, [0, 1], [34, 0])}px)`,
                  ...wordStyle,
                }}
              >
                {word}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/** Scene-level exit: faster than the entrance (rule 4). */
export const useExit = (durationInFrames: number, len = 12) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [durationInFrames - len, durationInFrames - 2], [1, 0], {
    easing: theme.ease.in,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const y = interpolate(frame, [durationInFrames - len, durationInFrames - 2], [0, -40], {
    easing: theme.ease.in,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return { opacity: o, transform: `translateY(${y}px)` };
};

/** Idle breathing / float for elements on screen longer than 2 s (rule 7). */
export const useBreathe = (amp = 0.012, speed = 24) => {
  const frame = useCurrentFrame();
  return 1 + Math.sin(frame / speed) * amp;
};
export const useFloat = (amp = 3, speed = 30) => {
  const frame = useCurrentFrame();
  return Math.sin(frame / speed) * amp;
};

/** Scene wrapper applying a smooth exit to everything inside. */
export const SceneExit: React.FC<{ durationInFrames: number; len?: number; children: React.ReactNode }> = ({
  durationInFrames,
  len = 12,
  children,
}) => {
  const style = useExit(durationInFrames, len);
  return <AbsoluteFill style={style as React.CSSProperties}>{children}</AbsoluteFill>;
};
[exit code: 0]