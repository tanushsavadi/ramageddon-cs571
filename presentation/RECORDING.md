# Recording, export and submission

Read this together with `SCRIPT.md` (the lines and clicks), `timing.md` (the timing estimate) and
`narration/` (each person's lines on their own page). The final video should run about 4:45–4:55.
Slides 1–5 appear in the video; slide 6 is an appendix for the submitted PDF only.

## Roles

- **Everyone records their own narration** as separate audio files, one file per block they own
  (Tanush: blocks 1, 2, 5, 9 · Gaurang: 3, 6, 8 · Aarya: 4, 7).
- **One person records the screen** for the slides and the dashboard (suggested: Tanush, who
  built the atlas). They play the assembled narration in headphones and click on cue.

## 1. Narration (each person, about 10 minutes)

1. Use a quiet room and a headset or phone mic held at a constant distance. Use QuickTime Player ▸
   File ▸ New Audio Recording, or the phone's voice memo app.
2. Record each block as its own file, e.g. `03_gaurang.m4a`. Trim each file so speech starts and
   ends within about 0.2 s of the edges (dead air across nine files adds up fast). Redo a block
   rather than patching a sentence.
3. Speak at a relaxed pace, about 140 words per minute (the `@140` column in `timing.md`). If one
   of your blocks runs much longer than that, tell the team and trim words rather than speeding up.
4. Put the files in the team's shared folder.

## 2. Assemble the audio track

Join the nine trimmed blocks in order with 0.3 s of silence between them. In iMovie or any editor,
drop them on one track. From the command line:

```sh
for f in 0*.m4a; do ffmpeg -y -i "$f" -ar 48000 -ac 1 "${f%.m4a}.wav"; done
ffmpeg -y -f lavfi -i anullsrc=r=48000:cl=mono -t 0.3 gap.wav
# files.txt alternates blocks and gaps:  file '01_tanush.wav' / file 'gap.wav' / file '02_tanush.wav' ...
ffmpeg -f concat -safe 0 -i files.txt -c:a pcm_s16le narration.wav
```

Note the start time of each block. Those times are the screen recorder's cues.

## 3. Screen recording setup

- Display at 1920×1080 (System Settings ▸ Displays, or an external monitor). Turn on Do Not
  Disturb, hide the Dock, and close other tabs.
- Start the dashboard from the repository root: `python3 -m http.server 8766 --bind 127.0.0.1`.
- Open Chrome, go to `http://127.0.0.1:8766/atlas/?ramView=1`, hard-refresh with **Cmd+Shift+R**
  (an old cached page once showed an unformatted label), set zoom to **110%**, and enter full
  screen (Cmd+Ctrl+F). At this size every Growth row fits on screen.
- Open `RAMageddon_Slides.pdf` (or the PPTX in slideshow mode) in a second full-screen space so a
  three-finger swipe moves between the slides and the browser.
- Record with QuickTime ▸ New Screen Recording ▸ entire screen, or OBS at 1920×1080, 30 fps.
  Show mouse clicks if the tool allows it.

## 4. Shot list

The cue is the line in `SCRIPT.md` that the action happens on. Move the mouse slowly, and let
each view settle before the narration describes it.

| # | Screen | Action | Cue |
|---|---|---|---|
| 1–4 | Slides 1–4 | Advance on each block change | start of blocks 2, 3, 4 |
| 5a | Atlas, Network | Swipe to Chrome and let the map sit. Then `/`, type `H100 SXM`, Enter | "Here's the atlas" / "Search for the H100" |
| 5b | Timeline | Click **Does precision change the story?** | "Now the analyst's question" |
| 5c | Timeline | Left rail ▸ Numerical precision ▸ **Dense FP16/BF16** | "But lock it to FP16" |
| 6a | Growth | Dock ▸ **Analysis** ▸ **Growth**. Move slowly down the rows | "Growth puts every precision on one shared scale" |
| 6b | Growth | Hover the **FP8 screening sensitivity** card | "The FP8 result depends on which records" |
| 6c | Timeline | Dock ▸ **Timeline**. Drag the year strip from 2022 to the right edge, then point at the interval in the evidence panel. Hold 1.5 s after the block | "I'll brush 2022 onward" |
| 7a | Timeline + dossier | Click **H100 vs. H200** (it resets the years and shortlists both) | "Say you're the planner" |
| 7b | Roofline | Click **Open Roofline** under the dossier buttons; point at the two legend entries (3.35 vs 4.8 TB/s) | "Roofline shows both chips' theoretical ceilings" |
| 7c | Roofline | Drag the intensity slider from 100 to 1,000 (or click it and press → ten times) | "At 1,000" |
| 7d | Model planning | Click **Can this hardware hold DeepSeek-V3?**, then the **FP8** storage option | "The shortlist carries" / "Stored at 8 bits" |
| 8 | RAM prices | Click **What happened to retail RAM?** | "And where does the name come from?" |
| 9 | Slide 5 | Swipe back to the slides and go to slide 5. Let it sit 1 s before the line, and hold about 3 s after "Thanks for watching" | "So how big the memory wall looks depends on which FLOPs you count" |

Expected values on screen, for checking the take: H100 dossier 295.4 FLOP/byte · fastest-format
fit 1.72× · FP16 fit 1.16× · 2022–2026 brush 0.95× (interval 0.73–1.25×, n = 40) · FP8 card 1.30× / 1.00× · Roofline at 100: 335 vs 480 TFLOP/s · at
1,000: both 989.5 · DeepSeek-V3 1,342 GB, 17 / 10 chips, 8-bit storage 9 / 5 · DDR5 +322.79%
(61 products). After the brush, Network and Matrix read “66 variants · 16 manufacturers · 2022–2026”, and
Growth refits to 2022 onward; the RAM view hides the filters.

Do a full practice run first. If a click misses, finish the run and redo it. Don't cut mid-demo,
because the narration covers the transitions.

## 5. Combine and export

In iMovie: import the screen recording and `narration.wav`, mute the screen recording's own
audio, and line up the two. Trim so the video ends about 3 s after the last word on slide 5. Export at
1080p. If the file is larger than about 150 MB, re-encode it:

```sh
ffmpeg -i combined.mov -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p \
  -vf "scale=1920:1080:flags=lanczos" -r 30 -c:a aac -b:a 160k -movflags +faststart \
  "Team15_RAMageddon_Presentation.mp4"
```

CRF 22 at 1080p keeps small chart labels sharp. A five-minute screen recording at this setting
usually comes to around 60–150 MB. If Canvas rejects the size, raise the CRF to 24 before you lower
the resolution. Watch the export once full screen and check that the axis labels and dossier
numbers are readable.

## 6. Submission checklist (Canvas ▸ Deliverable 3)

This follows the TA's Canvas announcement: the video and the slides go in Canvas ▸ Deliverable 3,
with the team number and team name in every file and folder name. We are **Team 15, RAMageddon**
(registered title: "RAMageddon: Why AI Is Squeezing the World's Memory Supply"; the slides keep the
subtitle "When Moore Met the Memory Wall"), so every file starts with `Team15_RAMageddon`. The
finished package is assembled in `submission/Team15_RAMageddon_Deliverable3/` (local only, not in
git); add the video there. Nobody submits until the whole team has watched the final export.

- [ ] `Team15_RAMageddon_Presentation.mp4`, about 4:45–4:55, 1080p, with audio
- [ ] `Team15_RAMageddon_Slides.pdf` (5 slides plus the appendix; works without the video)
- [ ] `Team15_RAMageddon_Slides.pptx` (editable source)
- [ ] `Team15_RAMageddon_Source.zip`: the functional dashboard, data, source code and README (the
      README explains how to run `atlas/`)
- [ ] Everyone has watched the final video once
- [ ] Timing checked: total length, and every number spoken matches the screen

If Canvas fails: upload the same files into a folder named `Team15_RAMageddon_Deliverable3` in
the course's Google Drive fallback folder, then email the course staff with the link, "Team 15,
RAMageddon", and a note that Canvas failed. Do this before 5:00 PM EST on Tue Dec 8.

## Rebuilding the slides

`tools/build_deck.cjs` builds the PPTX, PDF and PNGs from one layout definition, and pulls the
speaker notes from `SCRIPT.md`. It needs `pptxgenjs` and `playwright`, plus the fonts in
`fonts/` installed locally:

```sh
NODE_PATH=<node_modules with pptxgenjs and playwright> node presentation/tools/build_deck.cjs
python3 presentation/tools/time_script.py     # refresh timing.md after script edits
python3 presentation/tools/narration.py       # then refresh narration/<Name>.md
```
