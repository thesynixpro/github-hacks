#!/usr/bin/env python3
"""
gen-narration.py — build the MALE English voice-over for the 60 s short.

The video is 6 scenes of exactly 10 s (1800 frames @ 30 fps). Each scene gets
one spoken line placed at that scene's first frame, so the narration is synced
to the visuals by construction. The clip for a scene is time-stretched only
when it would overrun its 10 s window.

Why this runs in the cloud (Kaggle / Colab / any Linux box) and not on the
phone: the male English voice is a Microsoft neural voice served over an
authenticated WebSocket, and edge-tts needs Python + TLS + ffmpeg. The Android
shell in this project has none of those.

Usage (Kaggle / Colab / local):
    python3 scripts/gen-narration.py                # male (en-US-GuyNeural)
    python3 scripts/gen-narration.py --voice en-GB-RyanNeural
    python3 scripts/gen-narration.py --rate=+6%     # a touch brisker
    python3 scripts/gen-narration.py --no-install

It does NOT render video and does NOT touch any scene, animation or duration.
Exit code 0 always leaves a playable public/audio/narration.mp3 behind.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_AUDIO = ROOT / "public" / "audio"
OUT = PUBLIC_AUDIO / "narration.mp3"
TIMELINE_JSON = ROOT / "narration-timeline.json"
TMP = ROOT / "work" / "tts"

FPS = 30
VIDEO_SECONDS = 60.0
VIDEO_FRAMES = 1800

# Male English neural voices (all Microsoft Edge / Azure neural TTS).
MALE_VOICES = {
    "en-US-GuyNeural": "US male, warm and clear (default)",
    "en-US-ChristopherNeural": "US male, deeper, calm",
    "en-US-EricNeural": "US male, brighter",
    "en-GB-RyanNeural": "UK male, crisp",
    "en-AU-WilliamNeural": "AU male",
    "en-IN-PrabhatNeural": "IN male, English",
}

# (scene#, id, start_ms, window_ms, line) — one line per 10 s scene.
SCENES = [
    (1, "hook",  0,    10000, "Three GitHub hacks you're probably not using."),
    (2, "stars", 10000, 10000, "One. Open the search bar and type qualifiers like stars, language, or pushed, to find exactly the repo you need."),
    (3, "code",  20000, 10000, "Two. Press the period key on any repository, and GitHub turns it into a full editor, right in your browser."),
    (4, "vs",    30000, 10000, "Three. Open any file, hit blame, and see the exact commit behind every line. Then copy it, or time travel back to that commit."),
    (5, "cli",   40000, 10000, "And the pro move. Install the GitHub CLI, then run g h repo clone, to pull any project down in one line."),
    (6, "cta",   50000, 10000, "Save this video, and follow for more developer tricks."),
]


def info(m): print(f"  - {m}", flush=True)
def ok(m): print(f"  OK  {m}", flush=True)
def warn(m): print(f"  !! {m}", flush=True)
def fail(m, c=1):
    print(f"\n  FAILED  {m}\n", flush=True)
    sys.exit(c)


def which(c):
    return shutil.which(c)


def run(cmd, **kw):
    return subprocess.run(cmd, text=True, encoding="utf-8", errors="replace",
                          stdout=subprocess.PIPE, stderr=subprocess.STDOUT, **kw)


# ---------------------------------------------------------------- dependencies

def ensure_ffmpeg():
    if which("ffmpeg") and which("ffprobe"):
        ok("ffmpeg + ffprobe present")
        return True
    warn("ffmpeg not found - trying apt-get")
    for cmd in (["apt-get", "-qq", "update"], ["apt-get", "-qq", "install", "-y", "ffmpeg"]):
        if run(cmd).returncode != 0:
            run(["sudo"] + cmd)
    if which("ffmpeg") and which("ffprobe"):
        ok("ffmpeg installed")
        return True
    warn("ffmpeg unavailable - cannot time-stretch or assemble audio")
    return False


def ensure_edge_tts(no_install):
    if which("edge-tts"):
        ok("edge-tts present")
        return True
    if no_install:
        warn("edge-tts missing and --no-install given")
        return False
    warn("edge-tts not found - installing")
    for cmd in (["pip3", "install", "--quiet", "edge-tts"],
                [sys.executable, "-m", "pip", "install", "--quiet", "edge-tts"]):
        if run(cmd).returncode == 0 and which("edge-tts"):
            ok("edge-tts installed")
            return True
    warn("could not install edge-tts")
    return False


# ------------------------------------------------------------------- synthesis

def probe_ms(path: Path) -> int:
    if not which("ffprobe"):
        return 0
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=nw=1:nk=1", str(path)])
    try:
        return int(round(float(r.stdout.strip()) * 1000))
    except ValueError:
        return 0


def synth(text: str, out: Path, voice: str, rate: str) -> bool:
    cmd = ["edge-tts", "--voice", voice, f"--rate={rate}", "--pitch=+0Hz",
           "--text", text, "--write-media", str(out)]
    if run(cmd).returncode != 0 or not out.exists() or out.stat().st_size < 1000:
        return False
    return True


def fit_scene(index: int, text: str, window_ms: int, voice: str, base_rate: str) -> tuple:
    """Synthesize `text`, re-speaking faster until it fits (window - 300 ms)."""
    target = window_ms - 300
    try:
        pct = int(base_rate.rstrip("%").replace("+", ""))
    except ValueError:
        pct = 0
    last = None
    for _ in range(6):
        out = TMP / f"scene{index:02d}.mp3"
        if not synth(text, out, voice, f"{pct:+d}%"):
            fail(f"edge-tts failed for scene {index}")
        ms = probe_ms(out)
        last = (out, ms, f"{pct:+d}%")
        if ms == 0 or ms <= target:
            return last
        need = (ms / target - 1) * 100
        pct = min(35, max(pct + int(need) + 3, pct + 4))
        info(f"scene {index}: {ms}ms > {target}ms, retry at {pct:+d}%")
    return last


def stretch(clip: Path, ms: int, window_ms: int) -> Path:
    """If a clip still overruns, time-stretch it (preserves pitch) to fit."""
    target = window_ms - 300
    if ms == 0 or ms <= target:
        return clip
    tempo = ms / target
    if tempo > 1.9:
        tempo = 1.9
    out = clip.with_name(clip.stem + f"_fit{clip.suffix}")
    r = run(["ffmpeg", "-y", "-i", str(clip),
             "-filter:a", f"atempo={tempo:.3f}", "-c:a", "libmp3lame", "-b:a", "128k", str(out)])
    return out if r.returncode == 0 and out.exists() else clip


# ------------------------------------------------------------------- assembly

def assemble(files: list, out: Path) -> None:
    """Place every clip at its scene start over a silent 60 s bed."""
    cmd = ["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", f"{VIDEO_SECONDS}"]
    for _num, _id, _start, clip, _dur, _rate in files:
        cmd += ["-i", str(clip)]

    parts, labels = [], ["[0:a]"]
    for i, (_n, _id, start, _c, _d, _r) in enumerate(files, start=1):
        parts.append(f"[{i}:a]adelay={start}:all=1[a{i}]")
        labels.append(f"[a{i}]")
    # Every amix input must be a bracketed label: "[0:a][a1]...[aN]amix=...".
    filt = ";".join(parts) + ";" + "".join(labels) + f"amix=inputs={len(labels)}:normalize=0[out]"

    cmd += ["-filter_complex", filt, "-map", "[out]", "-t", f"{VIDEO_SECONDS}",
            "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "24000", "-ac", "1", str(out)]
    r = run(cmd)
    if r.returncode != 0:
        print(r.stdout)
        fail("ffmpeg assembly failed")


def placeholder(out: Path, why: str) -> None:
    """A silent, correctly-sized track so the render never breaks."""
    warn(f"writing a SILENT placeholder narration ({why})")
    r = run(["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
             "-t", f"{VIDEO_SECONDS}", "-c:a", "libmp3lame", "-b:a", "128k",
             "-ar", "24000", "-ac", "1", str(out)])
    if r.returncode != 0:
        fail("could not write the placeholder narration either")


# ----------------------------------------------------------------------- main

def main() -> int:
    ap = argparse.ArgumentParser(description="Generate the MALE English voice-over.")
    ap.add_argument("--voice", default="en-US-GuyNeural", help="see MALE_VOICES")
    ap.add_argument("--rate", default="+2%", help="base speaking rate")
    ap.add_argument("--no-install", action="store_true")
    args = ap.parse_args()

    print(f"\n  male English voice-over generator\n  project: {ROOT}\n")
    PUBLIC_AUDIO.mkdir(parents=True, exist_ok=True)
    TMP.mkdir(parents=True, exist_ok=True)

    if not ensure_ffmpeg():
        placeholder(OUT, "ffmpeg missing")
        return 0
    if not ensure_edge_tts(args.no_install):
        placeholder(OUT, "edge-tts unavailable")
        return 0

    if args.voice not in MALE_VOICES:
        warn(f"'{args.voice}' is not in the curated male list - continuing anyway")
    info(f"voice: {args.voice} ({MALE_VOICES.get(args.voice, 'custom')})  ·  base rate: {args.rate}")

    report, clips = [], []
    for num, sid, start, window, line in SCENES:
        clip, ms, used = fit_scene(num, line, window, args.voice, args.rate)
        ms = probe_ms(clip) or ms
        clip = stretch(clip, ms, window)
        ms = probe_ms(clip) or ms
        over = ms > window
        clips.append((num, sid, start, clip, ms, used))
        report.append({
            "sceneNumber": num, "sceneId": sid, "line": line,
            "startMs": start, "windowMs": window, "clipDurationMs": ms,
            "endsAtMs": start + ms, "rateUsed": used, "fitsWindow": not over,
        })
        ok(f"scene {num} {'OVER' if over else ' OK '} start={start:5d}ms dur={ms:5d}ms "
           f"window={window}ms rate={used}")

    print()
    assemble(clips, OUT)
    total = probe_ms(OUT)
    ok(f"installed {OUT.relative_to(ROOT)}  ({OUT.stat().st_size} bytes, {total} ms)")

    data = {
        "generated": time.strftime("%Y-%m-%d"),
        "video": {"durationSeconds": VIDEO_SECONDS, "fps": FPS, "frames": VIDEO_FRAMES},
        "audio": {
            "file": "public/audio/narration.mp3",
            "provider": "Microsoft Edge neural TTS (edge-tts / Azure engine)",
            "voice": args.voice,
            "gender": "Male",
            "language": "English",
            "baseRate": args.rate,
            "codec": "mp3 (libmp3lame)",
            "sampleRate": 24000,
            "channels": 1,
            "durationSeconds": round(total / 1000, 3),
        },
        "segments": report,
        "synchronized": all(s["fitsWindow"] for s in report),
    }
    TIMELINE_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=2))

    print("=" * 68)
    ok("DONE — male English voice-over is installed.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        fail("interrupted", 130)