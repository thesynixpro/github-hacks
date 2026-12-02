#!/usr/bin/env python3
"""
render.py — build and render "3 GitHub Hacks" (1080x1920 @ 30fps, 60 s) on any
Linux machine with Python 3 (Kaggle kernel, Colab, CI box).

    python3 render.py                  # full pipeline
    python3 render.py --skip-install   # reuse an existing node_modules
    python3 render.py --crf 14         # higher quality
    python3 render.py --verify-only    # only probe the existing mp4

Pipeline (9 steps):
  1. Node.js >= 18 + npm          (NodeSource, then apt, then the tarball)
  2. npm install                  (project-local)
  3. Chromium for Remotion        `npx remotion browser ensure`
  4. Preflight                    `tsc --noEmit` + bundle the entry point
  5. Fonts                       `bash scripts/fetch-fonts.sh` -> 2 TTFs
  6. SFX kit                     `node scripts/gen-sfx.js`    -> 9 WAVs
  7. Male English voice-over     `python3 scripts/gen-narration.py` (edge-tts)
  8. Render                       h264/aac, swangle, check frames
  9. Verify + publish             ffprobe, QC gate, copy to /kaggle/working

The narration is a MALE English neural voice (en-US-GuyNeural). One spoken line
per 10 s scene, so the audio is frame-synced to the visuals by construction.
Nothing here deletes project sources or assets.
"""

from __future__ import annotations

import argparse
import json
import os
import platform
import shutil
import subprocess
import sys
import time
from pathlib import Path

# ------------------------------------------------------------------ constants

ROOT = Path(__file__).resolve().parent
CONFIG_FILE = ROOT / "project-config.json"
PACKAGE_FILE = ROOT / "package.json"
NODE_MODULES = ROOT / "node_modules"
OUTPUT_DIR = ROOT / "output"
CHECK_DIR = OUTPUT_DIR / "checks"
MIN_NODE = (18, 0, 0)
NODE_VERSION = "20.18.1"

C = {
    "reset": "\033[0m",
    "bold": "\033[1m",
    "dim": "\033[2m",
    "red": "\033[31m",
    "green": "\033[32m",
    "yellow": "\033[33m",
    "cyan": "\033[36m",
}


def _colour_enabled() -> bool:
    return sys.stdout.isatty() and not os.environ.get("NO_COLOR")


def c(text: str, key: str) -> str:
    if not _colour_enabled():
        return text
    return f"{C.get(key, '')}{text}{C['reset']}"


def banner(msg: str) -> None:
    line = "=" * 68
    print(f"\n{c(line, 'cyan')}")
    print(f"  {c(msg, 'bold')}")
    print(f"{c(line, 'cyan')}\n", flush=True)


def info(msg: str) -> None:
    print(f"  {c('-', 'cyan')} {msg}", flush=True)


def ok(msg: str) -> None:
    print(f"  {c('OK', 'green')}  {msg}", flush=True)


def warn(msg: str) -> None:
    print(f"  {c('!!', 'yellow')} {msg}", flush=True)


def fail(msg: str, code: int = 1) -> "None":
    print(f"\n  {c('FAILED', 'red')}  {msg}\n", flush=True)
    sys.exit(code)


def platform_name() -> str:
    return f"{platform.system()} {platform.machine()}"


# ------------------------------------------------------------- subprocess help


def which(cmd: str) -> "str | None":
    return shutil.which(cmd)


def version_tuple(text: str) -> tuple:
    parts = []
    for chunk in text.strip().lstrip("v").split("."):
        digits = "".join(ch for ch in chunk if ch.isdigit())
        parts.append(int(digits) if digits else 0)
    while len(parts) < 3:
        parts.append(0)
    return tuple(parts[:3])


def run_capture(cmd: list, cwd: "Path | None" = None) -> tuple:
    try:
        proc = subprocess.run(
            [str(x) for x in cmd],
            cwd=str(cwd or ROOT),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        return proc.returncode, proc.stdout or ""
    except FileNotFoundError:
        return 127, f"command not found: {cmd[0]}"


def run_stream(cmd: list, cwd: "Path | None" = None, env: "dict | None" = None) -> int:
    print(f"\n  {c('$ ' + ' '.join(str(x) for x in cmd), 'dim')}\n", flush=True)
    child_env = {**os.environ, **(env or {})}
    try:
        proc = subprocess.Popen(
            [str(x) for x in cmd],
            cwd=str(cwd or ROOT),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
            env=child_env,
        )
    except FileNotFoundError:
        fail(f"command not found: {cmd[0]}")

    assert proc.stdout is not None
    for line in proc.stdout:
        print(f"  {line}", end="", flush=True)
    proc.wait()
    return proc.returncode


def _npx() -> str:
    npx = which("npx") or which("npx.cmd")
    if not npx:
        fail("npx not found — npm appears to be broken.")
    return npx


# ------------------------------------------------------------ node / npm setup


def ensure_node(skip_install: bool = False) -> None:
    banner("STEP 1/9 — Node.js and npm")

    node = which("node")
    if node:
        _, out = run_capture([node, "--version"])
        nv = out.strip()
        ok(f"Node.js found: {nv}")
        if version_tuple(nv) < MIN_NODE:
            warn(f"Node {nv} is older than {'.'.join(map(str, MIN_NODE))} — upgrading.")
            if not _install_node():
                fail("Could not upgrade Node.js. Install Node >= 18 and re-run.")
    else:
        warn("Node.js not found — installing.")
        if skip_install or not _install_node():
            fail("Node.js >= 18 is required but could not be installed.")

    npm = which("npm") or which("npm.cmd")
    if not npm:
        warn("npm not found — installing alongside Node.js.")
        if not _install_node():
            fail("npm is required but could not be installed.")
        npm = which("npm") or which("npm.cmd")

    rc, out = run_capture([npm, "--version"])
    if rc != 0:
        fail(f"npm is not working: {out.strip()}")
    ok(f"npm found: {out.strip()}")


def _install_node() -> bool:
    # 1) apt (Kaggle / Colab run as root; apt nodejs is often too old, so we
    #    prefer the NodeSource setup for a modern build)
    if which("apt-get"):
        info("installing Node.js 20 from NodeSource")
        run_capture(["bash", "-lc",
                     "curl -fsSL https://deb.nodesource.com/setup_20.x | bash -"])
        rc, out = run_capture(["apt-get", "-qq", "install", "-y", "nodejs"])
        if rc != 0:
            run_capture(["sudo", "apt-get", "-qq", "install", "-y", "nodejs"])
        if which("node") and which("npm"):
            if version_tuple(run_capture(["node", "--version"])[1]) >= MIN_NODE:
                ok("Node.js installed via NodeSource/apt.")
                return True
        # plain distro packages as a fallback
        for cmd in (["apt-get", "-qq", "update"],
                    ["apt-get", "-qq", "install", "-y", "nodejs", "npm"]):
            rc, out = run_capture(cmd)
            if rc != 0:
                run_capture(["sudo"] + cmd)
        if which("node") and which("npm"):
            if version_tuple(run_capture(["node", "--version"])[1]) >= MIN_NODE:
                ok("Node.js installed via apt.")
                return True

    # 2) official binary tarball
    info("falling back to the official Node.js binary tarball")
    import tarfile
    import urllib.request

    plat = "linux-arm64" if platform_name().endswith(("aarch64", "arm64")) else "linux-x64"
    url = f"https://nodejs.org/dist/v{NODE_VERSION}/node-v{NODE_VERSION}-{plat}.tar.xz"
    dest = Path.home() / "node-bin"
    dest.mkdir(exist_ok=True)
    archive = dest / "node.tar.xz"
    try:
        urllib.request.urlretrieve(url, archive)
        with tarfile.open(archive, "r:xz") as tf:
            tf.extractall(dest)
        inner = dest / f"node-v{NODE_VERSION}-{plat}" / "bin"
        os.environ["PATH"] = f"{inner}:{os.environ.get('PATH', '')}"
        ok(f"Node.js v{NODE_VERSION} installed to {inner}")
        return True
    except Exception as exc:  # noqa: BLE001
        warn(f"binary download failed: {exc}")
        return False


def npm_install(skip: bool = False) -> None:
    banner("STEP 2/9 — Project dependencies")

    if skip and NODE_MODULES.exists():
        ok("--skip-install given; reusing node_modules.")
        return

    if NODE_MODULES.exists():
        newest = PACKAGE_FILE.stat().st_mtime
        lock = ROOT / "package-lock.json"
        if lock.exists():
            newest = max(newest, lock.stat().st_mtime)
        if NODE_MODULES.stat().st_mtime > newest:
            ok("node_modules is newer than package.json — skipping install.")
            return

    npm = which("npm") or which("npm.cmd")
    if not npm:
        fail("npm not found.")

    info("npm install (project-local, no audit/fund)...")
    rc = run_stream([npm, "install", "--no-audit", "--no-fund", "--loglevel=error"])
    if rc != 0:
        warn("npm install failed — retrying with --legacy-peer-deps.")
        rc = run_stream([npm, "install", "--legacy-peer-deps", "--no-audit", "--no-fund"])
        if rc != 0:
            fail("npm install failed. See the log above.")
    ok("Dependencies installed.")


# --------------------------------------------------------------- audio assets


def make_fonts() -> None:
    """The TTFs are binary and stay out of git, so fetch them on the runner."""
    banner("STEP 3/9 — Fonts")
    script = ROOT / "scripts" / "fetch-fonts.sh"
    if not script.exists():
        fail(f"missing {script}")

    dest = ROOT / "public" / "fonts"
    needed = [dest / "SpaceGrotesk.ttf", dest / "JetBrainsMono.ttf"]
    if all(p.exists() and p.stat().st_size > 20_000 for p in needed):
        ok("both TTFs already present — skipping download.")
    else:
        rc = run_stream(["bash", script])
        if rc != 0:
            fail("fetch-fonts.sh failed — the render would fall back to system fonts.")

    for p in needed:
        if not p.exists() or p.stat().st_size <= 20_000:
            fail(f"font missing or truncated: {p}")
        ok(f"{p.name} ({p.stat().st_size / 1024:.0f} KB)")


def preflight(cfg: dict) -> None:
    """Cheap static gate: a TS error or broken import must fail in seconds,
    not after a 30-minute render."""
    banner("STEP 4/9 — Preflight (typecheck + bundle)")

    tsconfig = ROOT / "tsconfig.json"
    if tsconfig.exists():
        tsc = ROOT / "node_modules" / ".bin" / "tsc"
        if tsc.exists():
            info("tsc --noEmit")
            rc, out = run_capture([tsc, "--noEmit"])
            if rc != 0:
                print(out[-4000:], flush=True)
                fail("TypeScript errors — fix them before rendering.")
            ok("typecheck clean")
        else:
            warn("local tsc not found — skipping typecheck.")

    # Bundling evaluates every imported module, so this catches a bad JSX tree,
    # a missing export, or an import cycle without starting a render.
    entry = cfg.get("entry", "src/index.ts")
    info("remotion compositions (bundles the entry point)")
    rc, out = run_capture([_npx(), "remotion", "compositions", entry])
    if rc != 0:
        print(out[-6000:], flush=True)
        fail("The composition bundle failed — see the error above.")
    comp_id = cfg.get("compositionId")
    if comp_id and comp_id not in out:
        print(out[-2000:], flush=True)
        fail(f"composition '{comp_id}' is not registered in {entry}.")
    ok(f"bundle OK — composition '{comp_id}' is registered")


def make_sfx() -> None:
    banner("STEP 5/9 — Synthesizing the SFX kit")
    script = ROOT / "scripts" / "gen-sfx.js"
    if not script.exists():
        fail(f"missing {script}")
    rc = run_stream([which("node") or "node", script])
    if rc != 0:
        fail("gen-sfx.js failed.")

    sfx_dir = ROOT / "public" / "audio" / "sfx"
    wavs = sorted(sfx_dir.glob("*.wav")) if sfx_dir.exists() else []
    if len(wavs) < 9:
        fail(f"expected 9 WAVs in {sfx_dir}, found {len(wavs)}")
    total = sum(w.stat().st_size for w in wavs) / 1024
    ok(f"{len(wavs)} WAVs ({total:.0f} KB): {', '.join(w.name for w in wavs)}")


def make_narration(cfg: dict) -> None:
    banner("STEP 6/9 — Male English voice-over")
    audio = cfg.get("audio", {}) or {}
    voice = audio.get("voice", "en-US-GuyNeural").split(" (")[0].strip()
    script = ROOT / "scripts" / "gen-narration.py"
    if not script.exists():
        fail(f"missing {script}")

    out = ROOT / "public" / "audio" / "narration.mp3"
    info(f"voice: {voice}  (male, English)  ·  generator: {script.name}")
    rc = run_stream([sys.executable, script, "--voice", voice])
    if rc != 0:
        warn("gen-narration.py exited non-zero — checking for a usable track anyway.")

    if not out.exists() or out.stat().st_size < 1000:
        fail("no narration.mp3 was produced — the render would ship silent.")

    size = out.stat().st_size
    ok(f"narration.mp3 ({size / 1024:.0f} KB)")

    timeline = ROOT / "narration-timeline.json"
    if timeline.exists():
        try:
            data = json.loads(timeline.read_text())
            segs = data.get("segments", [])
            good = sum(1 for s in segs if s.get("fitsWindow"))
            ok(f"{good}/{len(segs)} narration lines fit their scene windows")
            if good < len(segs):
                warn("some lines overran their 10 s window (they were time-stretched).")
        except Exception:  # noqa: BLE001
            warn("could not parse narration-timeline.json")


# ------------------------------------------------------- composition + browser


def load_config() -> dict:
    if not CONFIG_FILE.exists():
        fail(f"Missing {CONFIG_FILE.name}.")
    with CONFIG_FILE.open() as fh:
        return json.load(fh)


def locate_composition(cfg: dict) -> str:
    comp_id = cfg.get("compositionId")
    entry = cfg.get("entry", "src/index.ts")
    if not (ROOT / entry).exists():
        fail(f"Entry file not found: {entry}")
    if not comp_id:
        fail("project-config.json has no compositionId.")
    ok(f"composition: {comp_id}  (entry: {entry})")
    return comp_id


def ensure_browser() -> "str | None":
    override = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    if override and Path(override).exists():
        ok(f"using REMOTION_BROWSER_EXECUTABLE: {override}")
        return override

    info("npx remotion browser ensure ...")
    rc = run_stream([_npx(), "remotion", "browser", "ensure"])
    if rc == 0:
        ok("Remotion browser ready.")
        return None

    warn("browser ensure failed — looking for an existing Chromium.")
    found = _find_headless_shell()
    if found:
        ok(f"using {found}")
        return found
    for name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser"):
        if which(name):
            ok(f"using system browser: {which(name)}")
            return which(name)
    warn("no browser located; letting Remotion decide.")
    return None


def _find_headless_shell() -> "str | None":
    roots = [
        Path.home() / ".cache" / "ms-playwright",
        Path("/ms-playwright"),
        Path("/opt/pw-browsers"),
        Path("/root/.cache/ms-playwright"),
    ]
    for root in roots:
        if not root.exists():
            continue
        for pattern in ("**/headless_shell", "**/chrome-linux/chrome", "**/chrome"):
            for cand in root.glob(pattern):
                return str(cand)
    return None


# -------------------------------------------------------------------- ffprobe


def _probe_cmd(path: Path) -> "list | None":
    if which("ffprobe"):
        return [which("ffprobe"), "-v", "error", "-print_format", "json",
                "-show_format", "-show_streams", str(path)]
    if NODE_MODULES.exists():
        return [_npx(), "remotion", "ffprobe", str(path)]
    return None


def probe(path: Path) -> "dict | None":
    cmd = _probe_cmd(path)
    if not cmd:
        return None
    rc, out = run_capture(cmd)
    if rc != 0:
        return None
    try:
        return json.loads(out)
    except json.JSONDecodeError:
        return {"_raw": out}


def _stream(data: "dict | None", kind: str) -> "dict | None":
    if not data:
        return None
    for s in data.get("streams", []):
        if s.get("codec_type") == kind:
            return s
    return None


# ---------------------------------------------------------------------- render


def render(cfg: dict, comp_id: str, browser: "str | None", crf: int,
           concurrency: "int | None") -> Path:
    banner("STEP 8/9 — Rendering")

    entry = cfg.get("entry", "src/index.ts")
    out_path = ROOT / cfg.get("output", "output/github-hacks.mp4")
    out_path.parent.mkdir(parents=True, exist_ok=True)

    vid = cfg.get("video", {})
    cmd = [
        _npx(), "remotion", "render", entry, comp_id, out_path,
        "--codec", "h264",
        "--audio-codec", "aac",
        "--crf", str(crf),
        "--image-format", "png",
        "--concurrency", str(concurrency or max(1, (os.cpu_count() or 2) - 1)),
        "--overwrite",
    ]
    if browser:
        cmd += ["--browser-executable", browser]

    info(f"{vid.get('width')}x{vid.get('height')} @ {vid.get('fps')}fps, "
         f"{vid.get('durationInFrames')} frames, crf {crf}, swangle (software GL)")

    started = time.time()
    rc = run_stream(cmd, env={"CHROME_GL": "swangle"})
    elapsed = time.time() - started

    if rc != 0:
        fail(f"Remotion exited with code {rc} after {elapsed:.0f}s.\n"
             "  Try: npx remotion browser ensure && npm install --legacy-peer-deps\n"
             "  then: python3 render.py --concurrency 1")

    ok(f"Render finished in {elapsed:.0f}s ({elapsed / 60:.1f} min).")
    return out_path


def verify(out_path: Path, cfg: dict) -> None:
    banner("STEP 9/9 — Verify")

    if not out_path.exists():
        fail(f"Expected output missing: {out_path}")
    size = out_path.stat().st_size
    if size < 100_000:
        fail(f"Output is suspiciously small ({size} bytes).")
    ok(f"{out_path.relative_to(ROOT)}  ({size / 1_048_576:.1f} MB)")

    v = cfg.get("video", {})
    exp_w, exp_h = v.get("width"), v.get("height")
    exp_fps, exp_dur = v.get("fps"), v.get("durationSeconds")

    data = probe(out_path)
    if not data:
        warn("ffprobe unavailable — only the size check ran.")
        return
    if "_raw" in data:
        for line in data["_raw"].strip().splitlines():
            info(line.strip())
        return

    vid = _stream(data, "video")
    aud = _stream(data, "audio")
    fmt = data.get("format", {})

    if vid:
        ok(f"video: {vid.get('codec_name')} {vid.get('width')}x{vid.get('height')} "
           f"{vid.get('r_frame_rate')} (pix_fmt {vid.get('pix_fmt')})")
        if exp_w and vid.get("width") != exp_w:
            fail(f"width mismatch: {vid.get('width')} != {exp_w}")
        if exp_h and vid.get("height") != exp_h:
            fail(f"height mismatch: {vid.get('height')} != {exp_h}")
    else:
        fail("no video stream in the output.")

    if aud:
        ok(f"audio: {aud.get('codec_name')} @ {aud.get('sample_rate')}Hz, "
           f"{aud.get('channels')}ch")
    else:
        fail("no audio stream — the voice-over is missing from the render.")

    dur = fmt.get("duration")
    if dur:
        durf = float(dur)
        ok(f"duration: {durf:.3f}s")
        if exp_dur and abs(durf - float(exp_dur)) > 1.5:
            warn(f"duration differs from {exp_dur}s by more than 1.5s")


def qc_gate() -> None:
    script = ROOT / "scripts" / "qc.js"
    if not script.exists():
        warn("scripts/qc.js missing — skipping the static QC gate.")
        return
    info("node scripts/qc.js (static QC gate)")
    rc = run_stream([which("node") or "node", script])
    if rc != 0:
        warn("QC gate reported issues — review the log above.")


def make_check_frames(cfg: dict, comp_id: str, browser: "str | None") -> None:
    """Skill rule 10: extract frames and LOOK at them before delivering."""
    CHECK_DIR.mkdir(parents=True, exist_ok=True)
    frames = [30, 200, 560, 930, 1300, 1660]
    info(f"extracting {len(frames)} check frames from the encoded mp4")
    ffmpeg = which("ffmpeg")
    if ffmpeg:
        for f in frames:
            t = f / float(cfg.get("video", {}).get("fps", 30))
            out = CHECK_DIR / f"check_{f:04d}.png"
            run_capture([ffmpeg, "-v", "error", "-ss", f"{t:.3f}", "-i",
                         ROOT / cfg.get("output", "output/github-hacks.mp4"),
                         "-frames:v", "1", "-y", out])
        made = sorted(CHECK_DIR.glob("*.png"))
        if made:
            ok(f"{len(made)} frames -> {CHECK_DIR.relative_to(ROOT)}")
            sheets = contact_sheets(made, CHECK_DIR)
            if sheets:
                ok(f"{len(sheets)} contact sheet(s) for visual QC")
            return
    # fall back to exact-frame stills through Remotion
    for f in frames:
        out = CHECK_DIR / f"check_{f:04d}.png"
        cmd = [_npx(), "remotion", "still", cfg.get("entry", "src/index.ts"),
               comp_id, out, "--frame", str(f), "--overwrite"]
        if browser:
            cmd += ["--browser-executable", browser]
        run_capture(cmd)
    made = sorted(CHECK_DIR.glob("*.png"))
    ok(f"{len(made)} stills -> {CHECK_DIR.relative_to(ROOT)}")
    contact_sheets(made, CHECK_DIR)


def contact_sheets(frames: list, out_dir: Path) -> list:
    """Tile the check frames into 2-up sheets: far fewer files to inspect."""
    ffmpeg = which("ffmpeg")
    if not ffmpeg or len(frames) < 2:
        return []
    sheets = []
    for i in range(0, len(frames), 2):
        chunk = frames[i:i + 2]
        if len(chunk) < 2:
            break
        out = out_dir / f"sheet_{i // 2 + 1}.png"
        cmd = [ffmpeg, "-v", "error"]
        for f in chunk:
            cmd += ["-i", f]
        cmd += ["-filter_complex", "hstack=inputs=2,scale=1080:-1", "-y", out]
        if run_capture(cmd)[0] == 0 and out.exists():
            sheets.append(out)
    return sheets


def publish(out_path: Path, cfg: dict) -> None:
    """Copy the MP4 wherever the host can pick it up (Kaggle / explicit path)."""
    targets = []
    kaggle = Path("/kaggle/working")
    if kaggle.is_dir():
        targets.append(kaggle / "github-hacks.mp4")
    env_dir = os.environ.get("OUTPUT_DIR")
    if env_dir:
        targets.append(Path(env_dir) / "github-hacks.mp4")

    for dest in targets:
        try:
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(out_path, dest)
            ok(f"published -> {dest}  ({dest.stat().st_size / 1_048_576:.1f} MB)")
        except Exception as exc:  # noqa: BLE001
            warn(f"could not copy to {dest}: {exc}")

    # a small manifest so the notebook can print exact numbers
    v = cfg.get("video", {})
    data = probe(out_path) or {}
    fmt = data.get("format", {})
    vid = _stream(data, "video") or {}
    aud = _stream(data, "audio") or {}
    manifest = {
        "file": str(out_path.relative_to(ROOT)),
        "bytes": out_path.stat().st_size,
        "width": vid.get("width"),
        "height": vid.get("height"),
        "fps": vid.get("r_frame_rate"),
        "durationSeconds": fmt.get("duration"),
        "videoCodec": vid.get("codec_name"),
        "audioCodec": aud.get("codec_name"),
        "audioChannels": aud.get("channels"),
        "expected": v,
        "voice": (cfg.get("audio", {}) or {}).get("voice"),
    }
    for dest in targets:
        try:
            dest.with_suffix(".json").write_text(json.dumps(manifest, indent=2))
        except Exception:  # noqa: BLE001
            pass
    ok("manifest written")

    # Frames go into their own directory: Kaggle flags a working directory that
    # holds both kernels and datasets, and /kaggle/working may arrive carrying
    # dataset metadata files. A nested output/ dir keeps the subdir count at 1.
    frames_dir = Path("/kaggle/working/output") / "checks"
    made = sorted(CHECK_DIR.glob("*.png")) if CHECK_DIR.exists() else []
    if made:
        try:
            frames_dir.mkdir(parents=True, exist_ok=True)
            for f in made:
                shutil.copyfile(f, frames_dir / f.name)
            ok(f"{len(made)} check frames -> {frames_dir}")
        except Exception as exc:  # noqa: BLE001
            warn(f"could not copy check frames: {exc}")


# ----------------------------------------------------------------------- main


def main() -> int:
    parser = argparse.ArgumentParser(description="Render the '3 GitHub Hacks' short.")
    parser.add_argument("--skip-install", action="store_true", help="reuse node_modules")
    parser.add_argument("--crf", type=int, default=16, help="x264 quality (default 16)")
    parser.add_argument("--concurrency", type=int, default=None, help="render threads")
    parser.add_argument("--browser", default=None, help="path to Chromium")
    parser.add_argument("--verify-only", action="store_true", help="probe output only")
    parser.add_argument("--fast", action="store_true",
                        help="smoke test: render 90 frames to output/fast.mp4")
    args = parser.parse_args()

    t0 = time.time()
    print(c("\n  github-hacks — 3 GitHub Hacks (1080x1920, 60 s, male English VO)", "bold"))
    print(c(f"  project: {ROOT}\n", "dim"))
    info(f"environment: {platform_name()} · python {sys.version.split()[0]}")

    cfg = load_config()
    out_path = ROOT / cfg.get("output", "output/github-hacks.mp4")

    if args.verify_only:
        verify(out_path, cfg)
        return 0

    ensure_node(skip_install=args.skip_install)
    npm_install(skip=args.skip_install)
    browser = args.browser or ensure_browser()
    preflight(cfg)
    make_fonts()
    make_sfx()
    make_narration(cfg)
    comp_id = locate_composition(cfg)

    if args.fast:
        info("--fast: rendering only frames 0-89 as a pipeline smoke test")
        smoke = ROOT / "output" / "fast.mp4"
        cmd = [_npx(), "remotion", "render", cfg.get("entry", "src/index.ts"), comp_id, smoke,
               "--frames", "0-89", "--codec", "h264", "--audio-codec", "aac",
               "--crf", "28", "--image-format", "png", "--concurrency", "2", "--overwrite"]
        if browser:
            cmd += ["--browser-executable", browser]
        if run_stream(cmd, env={"CHROME_GL": "swangle"}) != 0:
            fail("smoke render failed.")
        ok(f"smoke render OK — {smoke.stat().st_size / 1024:.0f} KB")
        return 0

    out_path = render(cfg, comp_id, browser, args.crf, args.concurrency)
    verify(out_path, cfg)
    make_check_frames(cfg, comp_id, browser)
    qc_gate()
    publish(out_path, cfg)

    print(c("=" * 68, "cyan"))
    print(f"  {c('DONE', 'green')}   {out_path.relative_to(ROOT)}   "
          f"({time.time() - t0:.0f}s total)")
    print(c("=" * 68, "cyan"))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        fail("Interrupted by user.", code=130)