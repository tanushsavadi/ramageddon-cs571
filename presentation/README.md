# RAMageddon presentation (Team 15)

COMPSCI 571 Deliverable 3: a recorded video of under five minutes, made from **three separate
recordings** that are joined in order.

## Your recording

Open your page: it has your file name, which slides to show, how to start and stop, your lines on
their own, and the handoff.

| Order | Speaker | File | Shows | Covers | Target | Your page |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Gaurang | `01_Gaurang_Intro.mp4` | Slides 1–3 | The memory wall, why precision matters, our question, the data and its limits | 1:10–1:20 | [narration/Gaurang.md](narration/Gaurang.md) |
| 2 | Aarya | `02_Aarya_Intro.mp4` | Slides 4–5 | The two personas and their tasks, the atlas design and why it fits | 0:45–0:55 | [narration/Aarya.md](narration/Aarya.md) |
| 3 | Tanush | `03_Tanush_Demo.mp4` | Atlas footage with his camera in the corner, then slide 6 | The analyst's question, linked brushing, the planner's purchase, RAM context, the answer | 2:53 (fixed footage) | [narration/Tanush.md](narration/Tanush.md) ([cue sheet](narration/Tanush.md#cue-sheet)) |

Slides to present from, with fonts built in: [recording/01_Gaurang_slides.pdf](recording/01_Gaurang_slides.pdf),
[recording/02_Aarya_slides.pdf](recording/02_Aarya_slides.pdf),
[recording/03_Tanush_closing.png](recording/03_Tanush_closing.png). They match the full deck page for page.

## Files

| What | Link |
| --- | --- |
| Full slides, PDF (the 6 slides used in the video) | [RAMageddon_Slides.pdf](RAMageddon_Slides.pdf) |
| Full slides, editable PowerPoint (speaker notes from the script) | [RAMageddon_Slides.pptx](RAMageddon_Slides.pptx) |
| Slide images | [slides/](slides/) |
| Complete script: every line, click and expected result, in order | [SCRIPT.md](SCRIPT.md) |
| Recording settings, slideshow steps for Mac and Windows, demo setup | [RECORDING.md](RECORDING.md) ([demo setup](RECORDING.md#3-tanush-recording-the-demo)) |
| Joining the three videos | [RECORDING.md, assembly](RECORDING.md#4-assembling-the-final-video) and [tools/assemble.sh](tools/assemble.sh) |
| Timing: synthetic estimates per person and block, plus the measured browser dry run | [timing.md](timing.md) |
| How the presentation covers each rubric criterion | [RUBRIC.md](RUBRIC.md) |

## Submission

The files are named for Team 15: `Team15_RAMageddon_Presentation.mp4`,
`Team15_RAMageddon_Slides.pdf`, `Team15_RAMageddon_Slides.pptx` and `Team15_RAMageddon_Source.zip`.
They go in Canvas ▸ Deliverable 3. The checklist and the Google Drive fallback are in
[RECORDING.md](RECORDING.md#5-submission-checklist-canvas--deliverable-3).

## Changing anything

`SCRIPT.md` is the only file to edit by hand. After any change, regenerate the rest from the
repository root so everything stays in step:

```sh
python3 presentation/tools/time_script.py    # timing.md
python3 presentation/tools/narration.py      # narration/<Name>.md
NODE_PATH=<node_modules with pptxgenjs and playwright> node presentation/tools/build_deck.cjs   # slides, notes, recording/
```

Building the slides needs the fonts in [fonts/](fonts/) installed.
