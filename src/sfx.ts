// sfx.ts — the sound-effect + music-bed map (absolute frames across 1800).
// Skill §16: every entrance HIT gets a short SFX starting 2–3 frames BEFORE the
// visual lands; cuts get a bass hit ON the cut; the bed ducks under the voice.
import React from "react";
import { Audio, Sequence, staticFile } from "remotion";

export interface Hit {
  from: number;
  file: string;
  volume?: number;
}

// Scene cuts land at 0, 150, 510, 870, 1230, 1590 (see src/timeline.ts).
export const HITS: Hit[] = [
  // Scene 1 — hook
  { from: 0, file: "riser.wav", volume: 0.5 },
  { from: 0, file: "bass-hit.wav", volume: 0.8 },
  { from: 22, file: "whoosh.wav", volume: 0.6 },
  { from: 46, file: "shimmer.wav", volume: 0.4 },

  // Scene 2 — search
  { from: 148, file: "bass-hit.wav", volume: 0.7 },
  { from: 152, file: "whoosh.wav", volume: 0.55 },
  { from: 208, file: "click.wav", volume: 0.45 },
  { from: 286, file: "pop.wav", volume: 0.6 },
  { from: 295, file: "pop.wav", volume: 0.55 },
  { from: 304, file: "pop.wav", volume: 0.55 },

  // Scene 3 — instant IDE
  { from: 508, file: "bass-hit.wav", volume: 0.7 },
  { from: 512, file: "whoosh.wav", volume: 0.55 },
  { from: 549, file: "click.wav", volume: 0.7 },
  { from: 586, file: "riser.wav", volume: 0.45 },
  { from: 600, file: "shimmer.wav", volume: 0.45 },
  { from: 614, file: "tick.wav", volume: 0.5 },

  // Scene 4 — time travel / copy
  { from: 868, file: "bass-hit.wav", volume: 0.7 },
  { from: 872, file: "glitch.wav", volume: 0.45 },
  { from: 930, file: "click.wav", volume: 0.5 },
  { from: 974, file: "pop.wav", volume: 0.6 },
  { from: 1018, file: "tick.wav", volume: 0.45 },
  { from: 1046, file: "shimmer.wav", volume: 0.45 },

  // Scene 5 — gh CLI
  { from: 1228, file: "bass-hit.wav", volume: 0.7 },
  { from: 1232, file: "whoosh.wav", volume: 0.55 },
  { from: 1260, file: "tick.wav", volume: 0.45 },
  { from: 1350, file: "tick.wav", volume: 0.4 },
  { from: 1378, file: "tick.wav", volume: 0.4 },
  { from: 1406, file: "tick.wav", volume: 0.4 },
  { from: 1452, file: "pop.wav", volume: 0.65 },
  { from: 1456, file: "shimmer.wav", volume: 0.5 },

  // Scene 6 — CTA
  { from: 1588, file: "bass-hit.wav", volume: 0.75 },
  { from: 1592, file: "riser.wav", volume: 0.4 },
  { from: 1626, file: "pop.wav", volume: 0.55 },
  { from: 1632, file: "pop.wav", volume: 0.55 },
  { from: 1638, file: "pop.wav", volume: 0.55 },
  { from: 1648, file: "shimmer.wav", volume: 0.5 },
];

/** The SFX layer. Rendered above the video, below the grade. */
export const SfxLayer: React.FC = () => (
  <>
    {HITS.map((hit, i) => (
      <Sequence key={`${hit.file}-${hit.from}-${i}`} from={hit.from} name={`sfx ${hit.file}`}>
        <Audio src={staticFile(`audio/sfx/${hit.file}`)} volume={hit.volume ?? 0.6} />
      </Sequence>
    ))}
  </>
);

/** The music bed: quiet, and quieter still under the voice (0.16). */
export const MusicBed: React.FC = () => (
  <Audio src={staticFile("audio/sfx/music-bed.wav")} volume={0.16} loop />
);
[exit code: 0]