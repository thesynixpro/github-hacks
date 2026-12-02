// scenes/Scene3Code.tsx — Scene 3 (510–870f, 12 s): HACK 02.
// Press "." on any repo -> it becomes a full VS Code-style IDE (github.dev).
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme, RGB, tint } from "../theme";
import { BgMesh, Particles, Sweep } from "../components/Background";
import { Chip, Glass, Icon } from "../components/Ui";
import { Entrance, SceneExit, WordReveal } from "../components/Motion";

const FILES = ["src", "App.tsx", "components", "Hero.tsx", "hooks", "useRepo.ts", "index.css"];
const CODE = [
  ["export", " function ", "Hero", "() {"],
  ["  const ", "repo", " = ", "useRepo", "();"],
  ["  return", " ("],
  ["    <", "main", " className=", '"hero"', ">"],
  ["      <", "h1", ">", "Ship faster", "</", "h1", ">"],
  ["    </", "main", ">"],
  ["  );"],
  ["}"],
];

const CODE_COLORS = {
  kw: theme.colors.danger,
  fn: theme.colors.accentSoft,
  jsx: theme.colors.primarySoft,
  str: theme.colors.warn,
  plain: theme.colors.codeText,
};

const CodeLine: React.FC<{ parts: string[]; delay: number; highlightAt?: number }> = ({ parts, delay, highlightAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: theme.spring.snappy });
  const hl = highlightAt ? interpolate(frame, [highlightAt, highlightAt + 10], [0, 1], { easing: theme.ease.out, extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const colorFor = (s: string) => {
    if (/(export|const|function|return)/.test(s)) return CODE_COLORS.kw;
    if (/^(useRepo|Hero)$/.test(s)) return CODE_COLORS.fn;
    if (/^<\/?(main|h1)$/.test(s)) return CODE_COLORS.jsx;
    if (s.startsWith('"')) return CODE_COLORS.str;
    return CODE_COLORS.plain;
  };
  return (
    <div
      style={{
        display: "flex",
        gap: 0,
        opacity: p,
        transform: `translateX(${interpolate(p, [0, 1], [-18, 0])}px)`,
        background: hl > 0 ? tint(RGB.primary, 0.12 * hl) : "transparent",
        borderLeft: `3px solid ${hl > 0.4 ? theme.colors.primary : "transparent"}`,
        paddingLeft: 14,
        marginLeft: -17,
        borderRadius: 4,
      }}
    >
      <span style={{ fontFamily: theme.fonts.mono, fontSize: 23, lineHeight: "38px", color: theme.colors.textFaint, width: 34, textAlign: "right", marginRight: 20 }}>
        {delay}
      </span>
      {parts.map((s, i) => (
        <span key={i} style={{ fontFamily: theme.fonts.mono, fontSize: 23, lineHeight: "38px", color: colorFor(s), whiteSpace: "pre" }}>
          {s}
        </span>
      ))}
    </div>
  );
};

const KeyCap: React.FC<{ label: string; at: number }> = ({ label, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - at, fps, config: theme.spring.bouncy });
  const press = frame >= at ? interpolate(frame, [at, at + 4, at + 12], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [30, 0])}px) scale(${(1 - press * 0.12) * interpolate(p, [0, 1], [0.8, 1])})`,
        width: 150,
        height: 150,
        borderRadius: 26,
        display: "grid",
        placeItems: "center",
        background: "linear-gradient(160deg, rgba(30,40,52,0.95), rgba(12,18,26,0.98))",
        border: `2px solid ${press > 0.1 ? theme.colors.primary : theme.colors.stroke}`,
        boxShadow: `0 16px 0 -4px rgba(0,0,0,0.55), 0 0 ${70 * press}px -6px ${theme.colors.glow}`,
      }}
    >
      <span style={{ fontFamily: theme.fonts.mono, fontSize: 92, fontWeight: 700, color: theme.colors.primarySoft, lineHeight: 1 }}>.</span>
    </div>
  );
};

export const Scene3Code: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // Editor opens after the keypress.
  const open = spring({ frame: frame - 78, fps: 30, config: theme.spring.smooth });
  const editorY = interpolate(open, [0, 1], [70, 0]);
  const editorGlow = interpolate(frame, [78, 96, 130], [0, 1, 0.35], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <SceneExit durationInFrames={durationInFrames}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <BgMesh />
        <Particles count={22} seed={11} opacity={0.3} />
        <Sweep from={78} duration={26} />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30, padding: "0 60px", width: "100%" }}>
          <Entrance delay={2} y={26}>
            <Chip tone="cyan">
              <Icon name="code" size={20} color={theme.colors.accentSoft} />
              HACK 02 &middot; INSTANT IDE
            </Chip>
          </Entrance>

          <WordReveal
            text={"Open any repo\nin a full IDE"}
            delay={10}
            per={4}
            justify="center"
            highlight={["full", "IDE"]}
            wordStyle={{
              fontFamily: theme.fonts.display,
              fontSize: 78,
              fontWeight: 700,
              letterSpacing: "-0.032em",
              lineHeight: 1.03,
              color: theme.colors.text,
            }}
          />

          <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
            <Entrance delay={30} y={0}>
              <div style={{ fontFamily: theme.fonts.body, fontSize: 30, color: theme.colors.textDim }}>press</div>
            </Entrance>
            <KeyCap label="." at={40} />
            <Entrance delay={34} y={0}>
              <div style={{ fontFamily: theme.fonts.body, fontSize: 30, color: theme.colors.textDim }}>on any repo</div>
            </Entrance>
          </div>

          <div
            style={{
              width: 940,
              opacity: open,
              transform: `translateY(${editorY}px) scale(${interpolate(open, [0, 1], [0.94, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`,
              boxShadow: `0 50px 110px -40px rgba(0,0,0,0.9), 0 0 ${80 * editorGlow}px -18px ${theme.colors.glow}`,
              borderRadius: 24,
              overflow: "hidden",
              border: `1px solid ${theme.colors.stroke}`,
            }}
          >
            {/* title bar */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 20px", background: "rgba(18,26,36,0.96)", borderBottom: `1px solid ${theme.colors.strokeSoft}` }}>
              {[theme.colors.danger, theme.colors.warn, theme.colors.primary].map((c, i) => (
                <span key={i} style={{ width: 15, height: 15, borderRadius: "50%", background: c, opacity: 0.9 }} />
              ))}
              <span style={{ marginLeft: 12, fontFamily: theme.fonts.mono, fontSize: 20, color: theme.colors.textDim }}>
                facebook / react &middot; github.dev
              </span>
              <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 8, fontFamily: theme.fonts.mono, fontSize: 18, color: theme.colors.primarySoft }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: theme.colors.primarySoft }} />
                live
              </span>
            </div>

            <div style={{ display: "flex", background: "rgba(10,14,20,0.98)" }}>
              {/* file tree */}
              <div style={{ width: 216, padding: "18px 14px", borderRight: `1px solid ${theme.colors.strokeSoft}`, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ fontFamily: theme.fonts.mono, fontSize: 16, letterSpacing: "0.14em", color: theme.colors.textFaint, paddingLeft: 8 }}>EXPLORER</div>
                {FILES.map((f, i) => {
                  const isDir = !f.includes(".");
                  const active = f === "Hero.tsx";
                  const ap = spring({ frame: frame - (96 + i * 5), fps: 30, config: theme.spring.snappy });
                  return (
                    <div
                      key={f}
                      style={{
                        opacity: ap,
                        transform: `translateX(${interpolate(ap, [0, 1], [-14, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
                        display: "flex",
                        alignItems: "center",
                        gap: 9,
                        padding: "7px 10px",
                        borderRadius: 8,
                        marginLeft: f === "Hero.tsx" || f === "useRepo.ts" || f === "index.css" ? 14 : 0,
                        background: active ? tint(RGB.primary, 0.14) : "transparent",
                        color: active ? theme.colors.primarySoft : isDir ? theme.colors.text : theme.colors.textDim,
                        fontFamily: theme.fonts.mono,
                        fontSize: 19,
                      }}
                    >
                      <Icon name={isDir ? "book" : "code"} size={17} color={active ? theme.colors.primarySoft : theme.colors.textFaint} />
                      {f}
                    </div>
                  );
                })}
              </div>

              {/* code */}
              <div style={{ flex: 1, padding: "20px 8px 26px 26px", minHeight: 372 }}>
                <div style={{ fontFamily: theme.fonts.mono, fontSize: 18, color: theme.colors.textFaint, marginBottom: 14 }}>
                  src / <span style={{ color: theme.colors.textDim }}>Hero.tsx</span>
                </div>
                {CODE.map((parts, i) => (
                  <CodeLine key={i} parts={parts} delay={6 + i * 3} highlightAt={i === 4 ? 132 : undefined} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </SceneExit>
  );
};