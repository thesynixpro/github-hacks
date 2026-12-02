// scenes/Scene6Cta.tsx — Scene 6 (1590–1800f, 7 s): recap + save/follow.
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../theme";
import { BgMesh, Particles, Sweep } from "../components/Background";
import { Button, Chip, Icon } from "../components/Ui";
import { Entrance, SceneExit, WordReveal } from "../components/Motion";

const RECAP = [
  { icon: "search" as const, label: "Search" },
  { icon: "code" as const, label: "Edit" },
  { icon: "copy" as const, label: "Copy" },
];

const RecapItem: React.FC<{ item: typeof RECAP[number]; delay: number }> = ({ item, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: theme.spring.snappy });
  const breathe = 1 + Math.sin((frame + delay * 4) / 24) * 0.02;
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [26, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px) scale(${p * breathe})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        padding: "24px 30px",
        borderRadius: 22,
        background: theme.colors.surface,
        border: `1px solid ${theme.colors.stroke}`,
        minWidth: 200,
      }}
    >
      <div style={{ width: 62, height: 62, borderRadius: 18, display: "grid", placeItems: "center", background: theme.colors.surfaceStrong, border: `1px solid ${theme.colors.stroke}`, color: theme.colors.primarySoft }}>
        <Icon name={item.icon} size={32} />
      </div>
      <span style={{ fontFamily: theme.fonts.body, fontSize: 26, fontWeight: 600, color: theme.colors.text }}>{item.label}</span>
    </div>
  );
};

export const Scene6Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const pulse = 1 + Math.sin(frame / 14) * 0.012;

  return (
    <SceneExit durationInFrames={durationInFrames}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <BgMesh />
        <Particles count={34} seed={29} opacity={0.45} />
        <Sweep from={8} duration={30} />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40, padding: "0 80px" }}>
          <Entrance delay={2} y={30}>
            <Chip tone="green">
              <Icon name="fire" size={20} color={theme.colors.primarySoft} fill />
              THAT&rsquo;S ALL 3
            </Chip>
          </Entrance>

          <WordReveal
            text={"Search. Edit.\nCOPY."}
            delay={12}
            per={5}
            highlight={["copy"]}
            wordStyle={{
              fontFamily: theme.fonts.display,
              fontSize: 104,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              lineHeight: 1.0,
              color: theme.colors.text,
              textShadow: `0 0 90px ${theme.colors.glow}`,
            }}
          />

          <div style={{ display: "flex", gap: 18 }}>
            {RECAP.map((item, i) => (
              <RecapItem key={item.label} item={item} delay={34 + i * 6} />
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, marginTop: 6 }}>
            <div style={{ transform: `scale(${pulse})` }}>
              <Button label="Save this video" delay={56} tone="primary" icon="book" glow />
            </div>
            <Entrance delay={66} y={20}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: theme.fonts.body, fontSize: 34, color: theme.colors.textDim }}>
                <span>Follow</span>
                <span style={{ color: theme.colors.primarySoft, fontWeight: 700 }}>@devbyte</span>
                <span>for more</span>
              </div>
            </Entrance>
          </div>
        </div>
      </AbsoluteFill>
    </SceneExit>
  );
};