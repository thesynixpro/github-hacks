// GithubHacks.tsx — the full 60 s portrait composition.
// 6 scenes on the narration timeline + the male English voice-over + SFX kit.
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { SCENES } from "./timeline";
import { MusicBed, SfxLayer } from "./sfx";
import { Grade, Grain, Vignette } from "./components/Background";
import { FontLoader, fontCss } from "./fonts";
import { theme } from "./theme";

import { Scene1Hook } from "./scenes/Scene1Hook";
import { Scene2Stars } from "./scenes/Scene2Stars";
import { Scene3Code } from "./scenes/Scene3Code";
import { Scene4Vs } from "./scenes/Scene4Vs";
import { Scene5Cli } from "./scenes/Scene5Cli";
import { Scene6Cta } from "./scenes/Scene6Cta";

// Map scene id -> component. Order must match src/timeline.ts SCENES order.
const SCENE_COMPONENTS: Record<string, React.FC> = {
  hook: Scene1Hook,
  stars: Scene2Stars,
  code: Scene3Code,
  vs: Scene4Vs,
  cli: Scene5Cli,
  cta: Scene6Cta,
};

export const GithubHacks: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.deepest }}>
      {/* Self-hosted @font-face rules (relative URLs -> public dir) */}
      <style>{fontCss}</style>

      {/* FontFace API + delayRender — guarantees no fallback-font frames */}
      <FontLoader />

      {/* THE NARRATION — male English voice-over, one line per scene (frame-synced). */}
      <Audio src={staticFile("audio/narration.mp3")} volume={1} />

      {/* Music bed (quiet, ducked under the voice) + SFX on the hits. */}
      <MusicBed />
      <SfxLayer />

      {/* Scenes, each inside its own Sequence so useCurrentFrame() restarts at 0. */}
      {SCENES.map((scene) => {
        const Comp = SCENE_COMPONENTS[scene.id];
        if (!Comp) return null;
        return (
          <Sequence key={scene.id} from={scene.from} durationInFrames={scene.duration} name={scene.name}>
            <Comp />
          </Sequence>
        );
      })}

      {/* Global finishing stack: color grade -> grain -> vignette (topmost). */}
      <Grade />
      <Grain />
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};
[exit code: 0]