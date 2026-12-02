// scenes/Scene4Vs.tsx — Scene 4 (870–1230f, 12 s): HACK 03.
// A job-reply code block with a mistake. Hover the red line -> "Blame" ->
// the commit that introduced it. Time travel, then "Copy" the modern version.
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme, RGB, tint } from "../theme";
import { BgMesh, Particles, Sweep } from "../components/Background";
import { Chip, Cursor, Icon, Toast } from "../components/Ui";
import { Entrance, SceneExit, WordReveal } from "../components/Motion";

const LINES: { no: number; code: string; kind: "plain" | "bad" }[] = [
  { no: 1, code: "function replyTo(job) {", kind: "plain" },
  { no: 2, code: '  return send(job.email, "Yes!");', kind: "bad" },
  { no: 3, code: "}", kind: "plain" },
];

const HOVER = 62;   // blame line highlight starts
const BLAME = 104;  // blame panel lands
const COPY = 148;   // copy button press

export const Scene4Vs: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const hover = interpolate(frame, [HOVER, HOVER + 10], [0, 1], { easing: theme.ease.out, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const badGlow = interpolate(frame, [BLAME, BLAME + 18], [0, 1], { easing: theme.ease.out, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const blame = spring({ frame: frame - BLAME, fps: 30, config: theme.spring.smooth });
  const cursorX = interpolate(frame, [40, 56], [700, 402], { easing: theme.ease.inOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cursorY = interpolate(frame, [40, 56], [1180, 986], { easing: theme.ease.inOut, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const copyPress = spring({ frame: frame - COPY, fps: 30, config: theme.spring.bouncy });

  return (
    <SceneExit durationInFrames={durationInFrames}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <BgMesh />
        <Particles count={22} seed={17} opacity={0.3} />
        <Sweep from={102} duration={26} />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26, padding: "0 60px", width: "100%" }}>
          <Entrance delay={2} y={26}>
            <Chip tone="red">
              <Icon name="shield" size={20} color={theme.colors.danger} />
              HACK 03 &middot; TIME TRAVEL
            </Chip>
          </Entrance>

          <WordReveal
            text={"Copy code from\nANY repo"}
            delay={10}
            per={4}
            highlight={["any", "repo"]}
            wordStyle={{
              fontFamily: theme.fonts.display,
              fontSize: 82,
              fontWeight: 700,
              letterSpacing: "-0.032em",
              lineHeight: 1.03,
              color: theme.colors.text,
            }}
          />

          {/* code card */}
          <Entrance delay={26} y={40}>
            <div style={{ width: 900, borderRadius: 22, overflow: "hidden", border: `1px solid ${theme.colors.stroke}`, background: "rgba(8,12,18,0.86)", boxShadow: "0 40px 90px -40px rgba(0,0,0,0.9)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "15px 20px", background: "rgba(18,26,36,0.95)", borderBottom: `1px solid ${theme.colors.strokeSoft}` }}>
                <Icon name="code" size={20} color={theme.colors.textDim} />
                <span style={{ fontFamily: theme.fonts.mono, fontSize: 20, color: theme.colors.textDim }}>reply.js</span>
                <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, fontFamily: theme.fonts.mono, fontSize: 18, color: theme.colors.textFaint }}>
                  <Icon name="globe" size={17} /> main
                </span>
              </div>
              <div style={{ padding: "18px 4px 22px 8px" }}>
                {LINES.map((l) => {
                  const isBad = l.kind === "bad";
                  const bg = isBad ? tint(RGB.danger, 0.06 + hover * 0.16) : "transparent";
                  const edge = isBad ? (frame >= HOVER ? theme.colors.danger : "transparent") : "transparent";
                  return (
                    <div
                      key={l.no}
                      style={{
                        display: "flex",
                        gap: 20,
                        padding: "9px 18px",
                        background: bg,
                        borderLeft: `4px solid ${edge}`,
                        borderRadius: 6,
                        marginLeft: 6,
                        transition: "none",
                      }}
                    >
                      <span style={{ fontFamily: theme.fonts.mono, fontSize: 22, color: theme.colors.textFaint, width: 22, textAlign: "right" }}>{l.no}</span>
                      <span style={{ fontFamily: theme.fonts.mono, fontSize: 24, whiteSpace: "pre", color: isBad && badGlow > 0.2 ? theme.colors.danger : theme.colors.text }}>
                        {isBad ? <span style={{ textDecoration: frame > BLAME ? "line-through" : "none" }}>{l.code}</span> : l.code}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Entrance>

          {/* blame result */}
          <div
            style={{
              opacity: blame,
              transform: `translateY(${interpolate(blame, [0, 1], [26, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px) scale(${interpolate(blame, [0, 1], [0.97, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`,
              width: 900,
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "20px 24px",
              borderRadius: 20,
              background: tint(RGB.primary, 0.08),
              border: `1px solid ${tint(RGB.primarySoft, 0.4)}`,
              boxShadow: `0 0 50px -16px ${theme.colors.glow}`,
            }}
          >
            <div style={{ width: 48, height: 48, borderRadius: 13, display: "grid", placeItems: "center", background: theme.colors.surfaceStrong, color: theme.colors.primarySoft }}>
              <Icon name="branch" size={26} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: theme.fonts.mono, fontSize: 20, color: theme.colors.textDim }}>blame says this line came from</div>
              <div style={{ fontFamily: theme.fonts.mono, fontSize: 25, color: theme.colors.primarySoft, marginTop: 4 }}>
                commit 9f2c1a8 <span style={{ color: theme.colors.textDim }}>&middot; 3 years ago</span>
              </div>
            </div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 9, padding: "10px 18px", borderRadius: 999, background: `${theme.colors.primarySoft}1F`, color: theme.colors.primarySoft, fontFamily: theme.fonts.body, fontSize: 20, fontWeight: 700, transform: `scale(${1 + copyPress * 0.06})` }}>
              <Icon name="copy" size={19} color="currentColor" />
              Copy raw
            </div>
          </div>

          <div style={{ height: 60, display: "grid", placeItems: "center" }}>
            <Toast text="Copied — works in any repo" at={COPY + 8} />
          </div>
        </div>

        <Cursor x={cursorX} y={cursorY} at={58} scale={1.15} />
      </AbsoluteFill>
    </SceneExit>
  );
};