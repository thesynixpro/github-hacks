// scenes/Scene1Hook.tsx — Scene 1 (0–150f, 5 s): the hook.
// Branded mark + "3 GitHub HACKS" + "you're not using" subline.
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../theme";
import { BgMesh, Particles, Sweep } from "../components/Background";
import { Chip, Icon } from "../components/Ui";
import { Entrance, SceneExit, WordReveal } from "../components/Motion";

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const pop = spring({ frame, fps, config: theme.spring.bouncy });
  const spin = interpolate(frame, [0, 46], [-150, 0], {
    easing: theme.ease.out,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const breathe = 1 + Math.sin(frame / 26) * 0.012;
  const glow = interpolate(pop, [0, 1], [0, 1]);

  return (
    <SceneExit durationInFrames={durationInFrames}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <BgMesh />
        <Particles count={32} seed={3} opacity={0.4} />
        <Sweep from={6} duration={26} />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46, padding: "0 80px" }}>
          {/* Branded mark */}
          <div
            style={{
              width: 190,
              height: 190,
              borderRadius: 52,
              display: "grid",
              placeItems: "center",
              transform: `scale(${pop * breathe}) rotate(${spin * 0.15}deg)`,
              opacity: pop,
              background: "linear-gradient(150deg, rgba(18,26,36,0.92), rgba(10,14,20,0.96))",
              border: `1px solid ${theme.colors.stroke}`,
              boxShadow: `0 46px 100px -34px rgba(0,0,0,0.85), 0 0 ${120 * glow}px -12px ${theme.colors.glow}`,
            }}
          >
            <Icon name="star" size={112} color={theme.colors.primarySoft} fill />
          </div>

          <Entrance delay={16} y={40}>
            <Chip tone="green">
              <Icon name="sparkle" size={20} color={theme.colors.primarySoft} />
              GITHUB TIPS &middot; 60 SECONDS
            </Chip>
          </Entrance>

          <WordReveal
            text={"3 GitHub\nHACKS"}
            delay={24}
            per={4}
            highlight={["hacks"]}
            wordStyle={{
              fontFamily: theme.fonts.display,
              fontSize: 138,
              fontWeight: 700,
              letterSpacing: "-0.035em",
              lineHeight: 1.0,
              color: theme.colors.text,
              textShadow: `0 0 90px ${theme.colors.glow}`,
            }}
          />

          <Entrance delay={48} y={30}>
            <div style={{ fontFamily: theme.fonts.body, fontSize: 40, color: theme.colors.textDim, textAlign: "center", letterSpacing: "-0.01em" }}>
              you&rsquo;re probably not using
            </div>
          </Entrance>
        </div>
      </AbsoluteFill>
    </SceneExit>
  );
};
[exit code: 0]