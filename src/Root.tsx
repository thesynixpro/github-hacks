import React from "react";
import { Composition } from "remotion";
import { GithubHacks } from "./GithubHacks";
import { FPS, WIDTH, HEIGHT, TOTAL_FRAMES } from "./constants";

// Single portrait composition: 1080x1920 @ 30fps, 1800 frames (60.0 s).
// Scene boundaries live in src/timeline.ts and must sum to TOTAL_FRAMES.
export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="GithubHacks"
      component={GithubHacks}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
};
[exit code: 0]