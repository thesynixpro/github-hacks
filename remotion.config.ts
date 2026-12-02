import { Config } from "@remotion/cli/config";

// 1080x1920 portrait master @ 30fps (YouTube Shorts / Reels).
// PNG frames: the blur / backdrop-filter / soft-light / mix-blend stacks are
// lossy-hostile and band badly in the dark gradients if rendered as JPEG.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setConcurrency(2);
// No WebGL/GPU needed: every effect is pure CSS. swangle (software) is the most
// portable renderer across CPU-only CI such as Kaggle kernels.
Config.setChromiumOpenGlRenderer("swangle");
[exit code: 0]