# RAMageddon presentation (Team 15)

COMPSCI 571 Deliverable 3: a recorded video of about five minutes. The content is final, so record
from these files as they are.

## Your narration

Each page has only your lines, the screen action that goes with each one, and how to say the
tricky terms.

| Speaker | Blocks | What you cover | About | Your page |
| --- | --- | --- | --- | --- |
| Tanush | 1, 2, 5, 9 | The claim, the H100's three peaks, the precision switch, closing | 1:45 | [narration/Tanush.md](narration/Tanush.md) |
| Gaurang | 3, 6, 8 | The data, Growth, FP8 and brushing, RAM prices | 1:46 | [narration/Gaurang.md](narration/Gaurang.md) |
| Aarya | 4, 7 | The two users and the atlas, H100 vs. H200, DeepSeek-V3 | 1:25 | [narration/Aarya.md](narration/Aarya.md) |

Times assume a relaxed pace of about 140 words per minute. Record each block as its own file, for
example `03_gaurang.m4a`, and put the files in the team's shared folder.

## Files

| What | Link |
| --- | --- |
| Final slides, editable PowerPoint (speaker notes included) | [RAMageddon_Slides.pptx](RAMageddon_Slides.pptx) |
| Final slides, PDF | [RAMageddon_Slides.pdf](RAMageddon_Slides.pdf) |
| Slide images | [slides/](slides/) |
| Complete script: every line, every speaker, in order | [SCRIPT.md](SCRIPT.md) |
| Demonstration storyboard: the clicks for each demo sentence (blocks 5–8) | [SCRIPT.md, from block 5](SCRIPT.md#5--tanush--demo-overview-search-the-precision-switch) |
| Shot list for the screen recording, with the values to check on screen | [RECORDING.md, shot list](RECORDING.md#4-shot-list) |
| Recording instructions and assigned segments | [RECORDING.md](RECORDING.md) (roles: [Roles](RECORDING.md#roles)) |
| Estimated timing per block | [timing.md](timing.md) |

Slides 1–5 appear in the video. Slide 6 is an appendix for reading the PDF without the video.

## Submission

The files are named for Team 15: `Team15_RAMageddon_Presentation.mp4`,
`Team15_RAMageddon_Slides.pdf`, `Team15_RAMageddon_Slides.pptx` and `Team15_RAMageddon_Source.zip`.
They go in Canvas ▸ Deliverable 3. The full checklist and the Google Drive fallback are in
[RECORDING.md](RECORDING.md#6-submission-checklist-canvas--deliverable-3).

## Changing anything

`SCRIPT.md` is the only file to edit by hand. After any change, regenerate the other files from the
repository root so everything stays in step:

```sh
python3 presentation/tools/time_script.py    # timing.md
python3 presentation/tools/narration.py      # narration/<Name>.md
NODE_PATH=<node_modules with pptxgenjs and playwright> node presentation/tools/build_deck.cjs   # slides and speaker notes
```

Building the slides needs the fonts in [fonts/](fonts/) installed.
