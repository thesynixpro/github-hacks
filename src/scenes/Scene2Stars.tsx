// scenes/Scene2Stars.tsx — Scene 2 (150–510f, 12 s): HACK 01.
// GitHub search qualifiers: a query types itself, then result rows stagger in.
import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { theme } from "../theme";
import { BgMesh, Particles, Sweep } from "../components/Background";
import { Chip, Glass, Icon, SearchBar } from "../components/Ui";
import { Entrance, SceneExit, WordReveal } from "../components/Motion";

const QUERY = "repo:facebook/react renovate stars:>1000";
const TYPE_START = 58;
const CPS = 1.15;

const RESULTS = [
  { name: "facebook/react", desc: "The library for web and native UIs", stars: "43.2k", lang: "JavaScript", color: theme.colors.langJs },
  { name: "vercel/next.js", desc: "The React framework for production", stars: "26.8k", lang: "JavaScript", color: theme.colors.langJs },
  { name: "pnpm/pnpm", desc: "Fast, disk space efficient package manager", stars: "18.4k", lang: "TypeScript", color: theme.colors.langTs },
];

const ResultRow: React.FC<{ item: typeof RESULTS[number]; delay: number }> = ({ item, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: theme.spring.snappy });
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [34, 0])}px) scale(${interpolate(p, [0, 1], [0.97, 1])})`,
        display: "flex",
        alignItems: "center",
        gap: 22,
        padding: "22px 26px",
        borderRadius: 20,
        background: "rgba(255,255,255,0.035)",
        border: `1px solid ${theme.colors.stroke}`,
      }}
    >
      <div style={{ width: 54, height: 54, borderRadius: 14, display: "grid", placeItems: "center", background: theme.colors.surfaceStrong, border: `1px solid ${theme.colors.stroke}`, color: theme.colors.primarySoft }}>
        <Icon name="book" size={28} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: theme.fonts.mono, fontSize: 28, fontWeight: 700, color: theme.colors.accentSoft }}>{item.name}</div>
        <div style={{ fontFamily: theme.fonts.body, fontSize: 23, color: theme.colors.textDim, marginTop: 4 }}>{item.desc}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, color: theme.colors.warn, fontFamily: theme.fonts.mono, fontSize: 24, fontVariantNumeric: "tabular-nums" }}>
          <Icon name="star" size={22} color={theme.colors.warn} fill />
          {item.stars}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 9, color: theme.colors.textDim, fontFamily: theme.fonts.body, fontSize: 20 }}>
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: item.color }} />
          {item.lang}
        </div>
      </div>
    </div>
  );
};

export const Scene2Stars: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const typed = Math.max(0, Math.min(QUERY.length, Math.round((frame - TYPE_START) * CPS)));
  const resultsHeader = spring({ frame: frame - 128, fps: 30, config: theme.spring.smooth });

  return (
    <SceneExit durationInFrames={durationInFrames}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <BgMesh />
        <Particles count={24} seed={7} opacity={0.35} />
        <Sweep from={4} duration={24} />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 38, padding: "0 70px", width: "100%" }}>
          <Entrance delay={2} y={30}>
            <Chip tone="green">
              <Icon name="bolt" size={20} color={theme.colors.primarySoft} />
              HACK 01 &middot; SEARCH
            </Chip>
          </Entrance>

          <WordReveal
            text={"Search that\nnever slows down"}
            delay={14}
            per={4}
            highlight={["slows", "down"]}
            wordStyle={{
              fontFamily: theme.fonts.display,
              fontSize: 82,
              fontWeight: 700,
              letterSpacing: "-0.032em",
              lineHeight: 1.04,
              color: theme.colors.text,
            }}
          />

          <SearchBar query={QUERY} typedChars={typed} active={interpolate(frame - TYPE_START, [0, 8, 8 + QUERY.length / CPS, 8 + QUERY.length / CPS + 40], [0, 1, 1, 0.15], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} delay={44} />

          <Entrance delay={96} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: theme.fonts.body, fontSize: 25, color: theme.colors.textDim }}>
              <Icon name="sparkle" size={22} color={theme.colors.primarySoft} />
              Pro tip: press <code style={{ fontFamily: theme.fonts.mono, color: theme.colors.accentSoft }}>/</code> in any repo to search it
            </div>
          </Entrance>

          <div style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%", maxWidth: 940 }}>
            <div
              style={{
                opacity: resultsHeader,
                transform: `translateX(${interpolate(resultsHeader, [0, 1], [-24, 0])}px)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontFamily: theme.fonts.mono,
                fontSize: 23,
                color: theme.colors.textDim,
                padding: "0 6px",
              }}
            >
              <span>3 of 128,904 repositories</span>
              <span style={{ color: theme.colors.primarySoft }}>sorted by best match</span>
            </div>
            {RESULTS.map((item, i) => (
              <ResultRow key={item.name} item={item} delay={136 + i * 9} />
            ))}
          </div>
        </div>
      </AbsoluteFill>
    </SceneExit>
  );
};
[exit code: 0]