"""Write one recording page per speaker from SCRIPT.md and timing.md.

Usage: python3 presentation/tools/narration.py   (run time_script.py first so timing.md is current)
Writes presentation/narration/<Speaker>.md: what to record, how to start and stop, the spoken-only
script, and (for the demo) a cue sheet with elapsed times, clicks and what should appear.
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
PACE = "145"  # the relaxed pace column in timing.md

# Per-recording setup. Slides are the deck's slide numbers; files are in presentation/recording/.
SETUP = {
    "Gaurang": {
        "file": "01_Gaurang_Intro.mp4", "order": "first", "target": "about 1:05-1:15",
        "slides": "Slides 1-3", "open": "`recording/01_Gaurang_slides.pdf` (slides 1-3 only)",
        "start": "Open the PDF full screen on slide 1. Start recording, wait about one second, then speak.",
        "end": "After \"Aarya will explain who we built this for,\" stay on slide 3 for about one second, then stop recording.",
        "handoff": "Your last line hands over to Aarya. Don't say goodbye; her video starts right after yours.",
    },
    "Aarya": {
        "file": "02_Aarya_Intro.mp4", "order": "second", "target": "about 0:45-0:55",
        "slides": "Slides 4-5", "open": "`recording/02_Aarya_slides.pdf` (slides 4-5 only)",
        "start": "Open the PDF full screen on slide 4. Start recording, wait about one second, then speak. "
                 "Don't greet or introduce yourself again; Gaurang has already introduced the team.",
        "end": "After \"Tanush will show how that works,\" stay on slide 5 for about one second, then stop recording.",
        "handoff": "Your first line picks up from Gaurang's question; your last line hands over to Tanush.",
    },
    "Tanush": {
        "file": "03_Tanush_Demo.mp4", "order": "third", "target": "about 2:50-3:00",
        "slides": "Live atlas, then slide 6", "open": "the atlas, plus `recording/03_Tanush_closing.png` (slide 6) in a second tab",
        "start": "Follow the setup in `RECORDING.md`: hard-refresh `http://127.0.0.1:8766/atlas/?ramView=1`, put the closing slide "
                 "in the next tab, go full screen on the atlas tab. Start recording, wait about one second, then speak.",
        "end": "After \"Thanks for watching!\", hold on slide 6 for about three seconds, then stop recording.",
        "handoff": "Your first line picks up from Aarya's design slide, so don't greet again. You end the whole video.",
    },
}

# How to say terms that are easy to stumble on. Only the ones in a speaker's lines are listed.
SAY = {
    "FP32": "F-P-thirty-two", "FP16": "F-P-sixteen", "FP8": "F-P-eight", "H100": "H-one-hundred",
    "H200": "H-two-hundred", "3.35": "three point three five", "4.8": "four point eight",
    "1.16": "one point one six", "1.30": "one point three oh", "1.00": "one point oh oh",
    "0.95": "zero point nine five", "0.73": "zero point seven three", "1.25": "one point two five",
    "DeepSeek-V3": "DeepSeek V-three", "DDR5": "D-D-R-five",
    "323%": "three hundred twenty-three percent", "Epoch AI": "Epoch A-I", "1.6": "one point six",
}

script = (ROOT / "SCRIPT.md").read_text()
timing = {}
table = (ROOT / "timing.md").read_text()
header = next(l for l in table.splitlines() if l.startswith("| # |"))
cols = [c.strip() for c in header.strip("|").split("|")]
for line in table.splitlines():
    cells = [c.strip() for c in line.strip("|").split("|")]
    if len(cells) == len(cols) and cells[0].isdigit():
        row = dict(zip(cols, cells))
        timing[int(row["#"])] = (row[f"Start @{PACE}"], float(row[f"Length @{PACE}"]))

KINDS = ("Screen", "Do", "Start", "See", "End")
speakers = {}
for m in re.finditer(r"^### (\d+) · (\w+) · ([^\n]+)\n(.*?)(?=^### |\Z)", script, re.S | re.M):
    n, who, label, body = int(m.group(1)), m.group(2), m.group(3).strip(), m.group(4)
    parts = []  # (kind, text) in order; kind is "say" or one of KINDS
    for l in body.splitlines():
        if l.startswith("> "):
            parts.append(("say", l[2:].strip()))
        else:
            k = re.match(r"\*\*(" + "|".join(KINDS) + r"):\*\*\s*(.*)", l)
            if k:
                parts.append((k.group(1), k.group(2).strip()))
    speakers.setdefault(who, []).append((n, label, parts))

def mmss(t):
    return t.split(".")[0]

out = ROOT / "narration"
out.mkdir(exist_ok=True)
for who, blocks in speakers.items():
    s = SETUP[who]
    total = sum(timing[n][1] for n, _, _ in blocks)
    words = " ".join(t for _, _, parts in blocks for k, t in parts if k == "say")
    lines = [f"# {who}: `{s['file']}`", "",
             f"You record the **{s['order']}** of three videos. Show: **{s['slides']}**. "
             f"Target length: **{s['target']}** (synthetic estimate {int(round(total) // 60)}:{round(total) % 60:02d} at {PACE} words per minute).", "",
             f"- **Open:** {s['open']}.",
             f"- **Start:** {s['start']}",
             f"- **End:** {s['end']}",
             f"- **Handoff:** {s['handoff']}",
             "- Settings, audio and export are in [`RECORDING.md`](../RECORDING.md). Keep every number exactly as written; small wording changes are fine.", "",
             "## Your script (spoken words only)", ""]
    for n, label, parts in blocks:
        said = [t for k, t in parts if k == "say"]
        lines += [f"**{label}**", ""] + [" ".join(said), ""]
    if who == "Tanush":
        lines += ["## Cue sheet", "",
                  "Elapsed time is into your recording, from the synthetic estimate; a real take will drift a few seconds. "
                  "Each click goes at the start of the line it sits beside. **See** is what should be on screen; if it isn't, stop and retake.", "",
                  "| Elapsed | Do | See | Say |", "| ---: | --- | --- | --- |"]
        for n, label, parts in blocks:
            start, length = timing[n]
            lines.append(f"| **{mmss(start)}** | **{label}** | | |")
            do = see = ""
            for kind, text in parts:
                if kind in ("Do", "Start", "Screen"):
                    do = (do + " " + text).strip()
                elif kind == "See":
                    see = text
                elif kind == "End":
                    lines.append(f"| | {text} | | |")
                elif kind == "say":
                    lines.append(f"| | {do} | {see} | {text} |")
                    do = see = ""
        lines += ["", "**If you're running long:** shorten the RAM line to \"Retail RAM prices turned up in mid-2025; by October 2026 DDR5 was up 323%. Context, not a cause,\" "
                  "or skip block 9 and go straight from DeepSeek to the closing slide (saves about 15 s). Don't cut the FP8 or brush uncertainty lines.", ""]
    else:
        lines += ["## Slide cues", ""]
        for n, label, parts in blocks:
            start, length = timing[n]
            cue = next((t for k, t in parts if k in ("Screen", "Do")), "")
            lines.append(f"- **{mmss(start)}** {label}: {cue}")
        lines.append("")
    hints = [f"- **{k}**: {v}" for k, v in SAY.items() if k in words]
    if hints:
        lines += ["## How to say the tricky bits", ""] + hints + [""]
    lines += ["_Generated from `SCRIPT.md` by `tools/narration.py`. Edit the script, not this page._", ""]
    (out / f"{who}.md").write_text("\n".join(lines))
    print(f"{who}: {len(blocks)} blocks, {len(words.split())} words, {total:.1f} s")
