"""Write one narration page per speaker from SCRIPT.md and timing.md.

Usage: python3 presentation/tools/narration.py   (run time_script.py first so timing.md is current)
Writes presentation/narration/<Speaker>.md.
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
PACE = "140"  # the relaxed pace column in timing.md

# How to say terms that are easy to stumble on. Only the ones in a speaker's lines are listed.
SAY = {
    "FP32": "F-P-thirty-two", "FP16": "F-P-sixteen", "FP8": "F-P-eight", "H100": "H-one-hundred",
    "H200": "H-two-hundred", "3.35": "three point three five", "4.8": "four point eight",
    "1.16": "one point one six", "1.30": "one point three oh", "1.00": "one point oh oh",
    "0.95": "zero point nine five", "0.73": "zero point seven three", "1.25": "one point two five",
    "1,342": "thirteen hundred forty-two", "DeepSeek-V3": "DeepSeek V-three", "DDR5": "D-D-R-five",
    "FLOP/s": "flops", "MemRadar": "Mem-Radar", "323%": "three hundred twenty-three percent",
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

speakers = {}
for m in re.finditer(r"^### (\d+) · (\w+) · ([^\n]+)\n(.*?)(?=^### |\Z)", script, re.S | re.M):
    n, who, label, body = int(m.group(1)), m.group(2), m.group(3).strip(), m.group(4)
    parts = []  # ("do", text) or ("say", text), in order
    for l in body.splitlines():
        if l.startswith("> "):
            parts.append(("say", l[2:].strip()))
        elif l.startswith(("**Screen:**", "**Do:**", "**Start:**")):
            parts.append(("do", re.sub(r"\*\*(Screen|Do|Start):\*\*\s*", "", l).strip()))
    speakers.setdefault(who, []).append((n, label, parts))

out = ROOT / "narration"
out.mkdir(exist_ok=True)
for who, blocks in speakers.items():
    total = sum(timing[n][1] for n, _, _ in blocks)
    words = " ".join(t for _, _, parts in blocks for k, t in parts if k == "say")
    lines = [f"# {who}'s narration", "",
             f"Blocks {', '.join(str(n) for n, _, _ in blocks)} · about {int(round(total) // 60)}:{round(total) % 60:02d} in total at a relaxed pace "
             f"(about {PACE} words per minute, including the short holds).", "",
             "Record each block as its own file, named like `0N_" + who.lower() + ".m4a`. Read the plain lines; "
             "the italic notes are the screen recorder's clicks, so you know what viewers see. Small wording "
             "changes are fine, but keep every number exactly as written.", ""]
    for n, label, parts in blocks:
        start, length = timing[n]
        lines += ["---", "", f"## Block {n} · {label}", "", f"Starts about {start.split('.')[0]} into the video · about {length:.0f} s", ""]
        for kind, text in parts:
            lines += [f"> *Screen: {text}*" if kind == "do" else text, ""]
    hints = [f"- **{k}**: {v}" for k, v in SAY.items() if k in words]
    if hints:
        lines += ["---", "", "## How to say the tricky bits", ""] + hints + [""]
    lines += ["_Generated from `SCRIPT.md` by `tools/narration.py`. Edit the script, not this page._", ""]
    (out / f"{who}.md").write_text("\n".join(lines))
    print(f"{who}: {len(blocks)} blocks, {len(words.split())} words, {total:.1f} s")
