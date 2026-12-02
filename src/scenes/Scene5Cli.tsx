// scenes/Scene5Cli.tsx — Scene 5 (1230–1590f, 12 s): the pro move.
// Open a terminal, type `gh repo clone`, watch it stream, land in the folder.
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme, RGB, tint } from "../theme";
import { BgMesh, Particles, Sweep } from "../components/Background";
import { Chip, Icon } from "../components/Ui";
import { Entrance, SceneExit, WordReveal } from "../components/Motion";

const COMMAND = "gh repo clone facebook/react";
const TYPE_START = 52;
const CPS = 1.35;

const OUTPUT = [
  { at: 118, text: "Cloning into 'react'...", color: theme.colors.textDim },
  { at: 140, text: "remote: Enumerating objects: 218,904, done.", color: theme.colors.warn },
  { at: 168, text: "Receiving objects: 100% (218904/218904), 11.2 MiB | 24.3 MiB/s", color: theme.colors.accentSoft },
  { at: 198, text: "Resolving deltas: 100% (142,331/142,331), done.", color: theme.colors.primarySoft },
];

export const Scene5Cli: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const typed = Math.max(0, Math.min(COMMAND.length, Math.round((frame - TYPE_START) * CPS)));
  const promptOn = spring({ frame: frame - 30, fps: 30, config: theme.spring.snappy });
  const done = spring({ frame: frame - 222, fps: 30, config: theme.spring.bouncy });
  const caret = Math.floor(frame / 14) % 2 === 0;
  const showCaret = typed < COMMAND.length && caret;

  return (
    <SceneExit durationInFrames={durationInFrames}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <BgMesh />
        <Particles count={22} seed={23} opacity={0.3} />
        <Sweep from={6} duration={24} />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30, padding: "0 60px", width: "100%" }}>
          <Entrance delay={2} y={26}>
            <Chip tone="amber">
              <Icon name="terminal" size={20} color={theme.colors.warn} />
              PRO MOVE &middot; ONE COMMAND
            </Chip>
          </Entrance>

          <WordReveal
            text={"Clone any repo\nin one line"}
            delay={10}
            per={4}
            highlight={["one", "line"]}
            wordStyle={{
              fontFamily: theme.fonts.display,
              fontSize: 84,
              fontWeight: 700,
              letterSpacing: "-0.032em",
              lineHeight: 1.03,
              color: theme.colors.text,
            }}
          />

          <Entrance delay={24} y={44} scaleFrom={0.96}>
            <div style={{ width: 930, borderRadius: 22, overflow: "hidden", border: `1px solid ${theme.colors.stroke}`, background: "rgba(6,10,15,0.92)", boxShadow: `0 40px 100px -40px rgba(0,0,0,0.9), 0 0 70px -24px ${theme.colors.glow}` }}>
              {/* terminal bar */}
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "15px 20px", background: "rgba(18,26,36,0.95)", borderBottom: `1px solid ${theme.colors.strokeSoft}` }}>
                {[theme.colors.danger, theme.colors.warn, theme.colors.primary].map((c, i) => (
                  <span key={i} style={{ width: 14, height: 14, borderRadius: "50%", background: c, opacity: 0.9 }} />
                ))}
                <span style={{ marginLeft: 12, fontFamily: theme.fonts.mono, fontSize: 19, color: theme.colors.textDim }}>~/projects &mdash; zsh</span>
              </div>

              {/* terminal body */}
              <div style={{ padding: "26px 28px", minHeight: 330, display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: promptOn, transform: `translateX(${interpolate(promptOn, [0, 1], [-16, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` }}>
                  <Icon name="chevronRight" size={26} color={theme.colors.primarySoft} stroke={2.6} />
                  <span style={{ fontFamily: theme.fonts.mono, fontSize: 26, color: theme.colors.accentSoft }}>~/projects</span>
                  <span style={{ fontFamily: theme.fonts.mono, fontSize: 26, color: theme.colors.textDim }}>$</span>
                  <span style={{ fontFamily: theme.fonts.mono, fontSize: 26, color: theme.colors.text }}>
                    {COMMAND.slice(0, typed)}
                    {showCaret && (
                      <span style={{ background: theme.colors.primarySoft, width: 14, display: "inline-block", height: 28, transform: "translateY(4px)" }} />
                    )}
                  </span>
                </div>

                {OUTPUT.map((o, i) => {
                  const p = spring({ frame: frame - o.at, fps: 30, config: theme.spring.snappy });
                  return (
                    <div
                      key={i}
                      style={{
                        opacity: p,
                        transform: `translateY(${interpolate(p, [0, 1], [12, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
                        fontFamily: theme.fonts.mono,
                        fontSize: 21,
                        color: o.color,
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      {i === 2 && (
                        <span style={{ width: 10, height: 10, borderRadius: "50%", background: theme.colors.accentSoft }} />
                      )}
                      {o.text}
                    </div>
                  );
                })}

                <div
                  style={{
                    opacity: done,
                    transform: `translateY(${interpolate(done, [0, 1], [16, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    marginTop: 6,
                    padding: "14px 18px",
                    borderRadius: 14,
                    background: tint(RGB.primary, 0.12),
                    border: `1px solid ${tint(RGB.primarySoft, 0.4)}`,
                  }}
                >
                  <span style={{ width: 34, height: 34, borderRadius: "50%", display: "grid", placeItems: "center", background: theme.colors.primary, color: theme.colors.ink }}>
                    <Icon name="check" size={20} color={theme.colors.ink} stroke={2.8} />
                  </span>
                  <span style={{ fontFamily: theme.fonts.mono, fontSize: 22, color: theme.colors.text }}>
                    react/ <span style={{ color: theme.colors.textDim }}>&middot; 218k objects &middot; 11.2 MiB</span>
                  </span>
                  <span style={{ marginLeft: "auto", fontFamily: theme.fonts.body, fontSize: 19, fontWeight: 700, color: theme.colors.primarySoft }}>ready to code</span>
                </div>
              </div>
            </div>
          </Entrance>
        </div>
      </AbsoluteFill>
    </SceneExit>
  );
};