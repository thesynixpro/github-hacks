// fonts.ts — Latin display + mono typefaces, bundled in public/fonts.
//
// Space Grotesk carries the display/body type; JetBrains Mono carries code,
// labels and the terminal. Both are bundled (OFL) so the render never depends
// on a network fetch at bundle time.
//
// Two complementary mechanisms:
//  1. fontCss   -> a plain <style> block with relative URLs (resolves against
//                  the public dir in both `remotion studio` and `remotion render`).
//  2. FontLoader -> FontFace API with absolute staticFile() URLs + delayRender,
//                  so no frame is captured before the glyphs are ready (no FOUT).
import React from "react";
import { delayRender, continueRender, staticFile } from "remotion";

export const FONT_DISPLAY = "SpaceGrotesk";
export const FONT_MONO = "JetBrainsMono";

type Face = { family: string; file: string; weight: string };

const FACES: Face[] = [
  { family: FONT_DISPLAY, file: "fonts/SpaceGrotesk.ttf", weight: "300 700" },
  { family: FONT_MONO, file: "fonts/JetBrainsMono.ttf", weight: "400 700" },
];

const face = ({ family, file, weight }: Face) =>
  `@font-face{font-family:'${family}';src:url('${file}') format('truetype');` +
  `font-weight:${weight};font-style:normal;font-display:block;}`;

export const fontCss = FACES.map(face).join("\n");

let injected = false;

/** Mount once at the root of the composition. */
export const FontLoader: React.FC = () => {
  React.useEffect(() => {
    if (injected) return;
    injected = true;
    FACES.forEach(({ family, file, weight }) => {
      const handle = delayRender(`Loading ${family}`);
      try {
        const fontFace = new FontFace(family, `url(${staticFile(file)})`, { weight });
        fontFace
          .load()
          .then((loaded) => {
            try {
              document.fonts.add(loaded);
            } catch {
              /* already registered via the CSS block */
            }
            continueRender(handle);
          })
          .catch(() => continueRender(handle));
      } catch {
        continueRender(handle);
      }
    });
  }, []);

  return null;
};
[exit code: 0]