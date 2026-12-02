// components/Background.tsx — layers 1 and 4/5 of the 5-layer stack:
// bg mesh (bottom), grade, grain, vignette (top). Portraits: 1080x1920.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../theme";

export const BgMesh: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const d1 = Math.sin(frame / 90) * 60;
  const d2 = Math.cos(frame / 110) * 70;
  const d3 = Math.sin(frame / 140) * 50;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(130% 120% at 50% 0%, ${theme.colors.bgAlt} 0%, ${theme.colors.bg} 55%, ${theme.colors.deepest} 100%)` }}>
      {/* hero green glow — top */}
      <div
        style={{
          position: "absolute",
          width: 1200,
          height: 1200,
          borderRadius: "50%",
          top: -520 + d1 * 0.4,
          left: 120 + d1,
          filter: "blur(90px)",
          background: `radial-gradient(circle, ${theme.colors.primary}2E, transparent 62%)`,
        }}
      />
      {/* cyan accent glow — bottom */}
      <div
        style={{
          position: "absolute",
          width: 1000,
          height: 1000,
          borderRadius: "50%",
          bottom: -480 - d2 * 0.3,
          right: -180 + d2,
          filter: "blur(100px)",
          background: `radial-gradient(circle, ${theme.colors.accent}22, transparent 65%)`,
        }}
      />
      {/* slow green sheen — mid right */}
      <div
        style={{
          position: "absolute",
          width: 760,
          height: 760,
          borderRadius: "50%",
          top: 620,
          right: -220 + d3,
          filter: "blur(120px)",
          background: `radial-gradient(circle, ${theme.colors.primarySoft}1A, transparent 66%)`,
        }}
      />
      {/* faint engineering grid for the tech feel */}
      <AbsoluteFill
        style={{
          opacity: 0.05,
          backgroundImage: `linear-gradient(${theme.colors.text}22 1px, transparent 1px), linear-gradient(90deg, ${theme.colors.text}22 1px, transparent 1px)`,
          backgroundSize: `${width / 9}px ${width / 9}px`,
          maskImage: "radial-gradient(120% 90% at 50% 42%, #000 30%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(120% 90% at 50% 42%, #000 30%, transparent 80%)",
        }}
      />
    </AbsoluteFill>
  );
};

/** Color grade — renders above content, below grain (skill §5). */
export const Grade: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ backgroundColor: theme.colors.primary, mixBlendMode: "soft-light", opacity: 0.12 }} />
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, rgba(0,0,0,0.30), transparent 26%, transparent 68%, rgba(0,0,0,0.44))",
      }}
    />
  </AbsoluteFill>
);

/** Procedural grain, zero asset files (skill §6). */
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const noise = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E")`;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        backgroundImage: noise,
        backgroundSize: "220px",
        backgroundPosition: `${(frame * 7) % 220}px ${(frame * 13) % 220}px`,
        opacity: 0.045,
        mixBlendMode: "overlay",
      }}
    />
  );
};

/** Vignette — topmost layer (skill §7). */
export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.4 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,${strength}) 100%)`,
    }}
  />
);

/** Subtle floating particles (brand-tinted) — optional per-scene seasoning. */
export const Particles: React.FC<{ count?: number; seed?: number; color?: string; opacity?: number }> = ({
  count = 26,
  seed = 1,
  color = theme.colors.primarySoft,
  opacity = 0.5,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const rnd = (n: number) => {
    const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const span = height + 120;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity }}>
      {Array.from({ length: count }).map((_, i) => {
        const bx = rnd(i) * width;
        const by = rnd(i + 99) * span;
        const speed = 0.25 + rnd(i + 7) * 0.6;
        const size = 2 + rnd(i + 31) * 4;
        // True modulo: stays positive as the frame counter grows, so a particle
        // can never drift permanently off-screen (JS % keeps the sign).
        const drift = (((by - frame * speed * 0.6) % span) + span) % span;
        const x = bx + Math.sin((frame + i * 40) / 70) * 22;
        const tw = 0.35 + 0.55 * Math.abs(Math.sin((frame + i * 25) / 40));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: drift - 60,
              width: size,
              height: size,
              borderRadius: "50%",
              background: color,
              opacity: tw,
              boxShadow: `0 0 ${size * 3}px ${color}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Radial light sweep that travels across the frame — used on scene hits. */
export const Sweep: React.FC<{ from?: number; duration?: number }> = ({ from = 0, duration = 22 }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const x = interpolate(frame - from, [0, duration], [-width * 0.6, width * 1.6], {
    easing: theme.ease.inOut,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const o = interpolate(frame - from, [0, duration * 0.4, duration], [0, 0.5, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: o, mixBlendMode: "screen" }}>
      <div
        style={{
          position: "absolute",
          left: x,
          top: -260,
          width: 240,
          height: 2400,
          background: `linear-gradient(90deg, transparent, ${theme.colors.primarySoft}55, transparent)`,
          transform: "rotate(12deg)",
          filter: "blur(30px)",
        }}
      />
    </AbsoluteFill>
  );
};
[exit code: 0]