# Recording, assembly and submission (three videos)

Each of us records **one** video of our own screen and voice. The three files are joined in order
into one video of about 4:45–4:55, which leaves a few seconds of headroom under five minutes. Each person appears once, and the handoffs are already in the
lines, so nobody greets again or says goodbye mid-video.

| Order | File | Who | On screen | Target | Your page |
| --- | --- | --- | --- | --- | --- |
| 1 | `01_Gaurang_Intro.mp4` | Gaurang | Slides 1–3 (`recording/01_Gaurang_slides.pdf`) | 1:10–1:20 | [narration/Gaurang.md](narration/Gaurang.md) |
| 2 | `02_Aarya_Intro.mp4` | Aarya | Slides 4–5 (`recording/02_Aarya_slides.pdf`) | 0:45–0:55 | [narration/Aarya.md](narration/Aarya.md) |
| 3 | `03_Tanush_Demo.mp4` | Tanush | Live atlas, then slide 6 (`recording/03_Tanush_closing.png`) | 2:45–2:55 | [narration/Tanush.md](narration/Tanush.md) |

Your page has your exact start and end, your spoken lines on their own, and (for the demo) the
click-by-click cue sheet. `SCRIPT.md` is the combined source; `timing.md` has the estimates. Slide 7
is an appendix for the submitted PDF and is never shown in the video.

> The earlier workflow (separate narration audio for nine blocks, one person recording the screen
> to it) is retired. Don't use old copies of this page or of the narration pages.

## 1. Settings for every recording

- **16:9 at 1920×1080, 30 fps** if your tool lets you choose. Other sizes are fine: the assembly
  step scales everything to fit 1080p without cropping. A 16:10 laptop recording keeps all its
  content and just gets thin black bars at the sides.
- **Clear audio.** Quiet room, headset or earbuds mic, same distance from the mic throughout. Turn
  off fans, notifications and phone sounds. Record a five-second test and listen back first.
- **Minimal UI.** Do Not Disturb on, Dock or taskbar hidden, no other windows, no cursor parked on
  the slide. Full screen only.
- **Clean edges.** Start recording on your first slide, wait about **1 s**, then speak. After your
  last word, hold about **1 s** (Tanush: about **3 s** on the closing slide), then stop. Then trim
  each end to about **0.5 s** of quiet, so each handoff has about a second of silence (QuickTime:
  Edit ▸ Trim; Windows: Clipchamp or Photos ▸ Trim). Keep Tanush's 3 s ending. Don't cut into a
  sentence.
- **One take per video.** If you stumble, stop and start that video again rather than splicing.
- Send the file to the team folder with the exact name above. MP4 or MOV are both fine.

## 2. Gaurang and Aarya: recording your slides

Use the **PDF in `recording/`**, not the PowerPoint. The PDF has the fonts built in and looks the
same on every computer; the PPTX uses fonts most machines don't have, so PowerPoint would swap them
and move text around. You only advance slides; you never touch the dashboard.

**Mac**
1. Open your PDF in **Preview**, then View ▸ **Slideshow** (Shift+Cmd+F). The right arrow advances;
   Esc exits.
2. Press **Shift+Cmd+5**, choose **Record Entire Screen**, and under Options pick your microphone
   (not "None"). Start recording, then switch to the slideshow (or start the slideshow first and
   press Shift+Cmd+5 over it).
3. Stop with the stop button in the menu bar (or Cmd+Ctrl+Esc). The file appears on the Desktop.

**Windows**
1. Open your PDF in **Adobe Acrobat Reader**, then View ▸ **Full Screen Mode** (Ctrl+L). The right
   arrow advances; Esc exits.
2. Press **Win+G** to open Game Bar, check the microphone icon in the Capture widget is on, then
   press **Win+Alt+R** to start and stop recording. The file goes to Videos ▸ Captures.
3. If Game Bar refuses to record, use OBS Studio (Display Capture, 1920×1080, 30 fps, mic on).

On a 16:10 laptop the slides show with thin black bars above and below. That's expected, and
nothing is cut off.

## 3. Tanush: recording the demo

1. **Display:** a 1920×1080 monitor, or on a MacBook System Settings ▸ Displays ▸ a 16:9 size
   (show resolutions as a list and pick 1920×1080 if offered). The steps and the Growth rows were
   checked at 1920×1080 with Chrome at 110% (1745×982 CSS px).
2. **Serve the atlas** from the repository root: `python3 -m http.server 8766 --bind 127.0.0.1`.
3. **Tab 1:** `http://127.0.0.1:8766/atlas/?ramView=1`. Hard-refresh with **Cmd+Shift+R** and set
   zoom to **110%**. Check the start state: Network view, Datacenter / other, Dense FP16/BF16 (the
   default), empty shortlist, Release years All.
4. **Tab 2**, to the right of tab 1: `http://127.0.0.1:8766/presentation/recording/03_Tanush_closing.png`.
   It's on the same server, so it inherits the 110% zoom and fits the window. Go back to tab 1.
5. Full screen (**Cmd+Ctrl+F**), then record the entire screen with your mic (Shift+Cmd+5 as above).
6. Follow the cue sheet in [narration/Tanush.md](narration/Tanush.md). **Ctrl+Tab** switches to the
   closing slide at the end. Move the mouse slowly and let each view settle before describing it.
7. Practice once. A browser dry run of the whole sequence (`tools/dry_run.cjs`) passed every step and
   every on-screen value on 2026-12-08; see the measured section of `timing.md`.

**Paths to avoid during the take** (they work, but cost time or change state):
- Don't press Reset in the filter rail after the brush; the H100 vs. H200 investigation already
  clears the years.
- Don't open the RAM view before the brush: it hides the hardware filters.
- If the Roofline slider is hard to drag, click it and press → ten times (100 → 1,000).
- If `/` doesn't focus the search box, click the search field instead.
- If a click misses, stop and restart the take from a hard refresh. Don't continue mid-demo.

## 4. Assembling the final video

Whoever assembles (suggested: Tanush) puts the three files in one folder and runs, from there:

```sh
sh <repo>/presentation/tools/assemble.sh 01_Gaurang_Intro.mp4 02_Aarya_Intro.mp4 03_Tanush_Demo.mp4 \
  Team15_RAMageddon_Presentation.mp4
```

The script uses ffmpeg (already on Tanush's machine) and handles differences between the three
files. Each clip is scaled to fit inside 1920×1080 and never cropped: a clip of another shape, such
as a 16:10 laptop screen, keeps all its content and gets black bars instead. Clips are converted to 30 fps with 48 kHz stereo audio, and every voice is brought to the
same loudness. It then joins them in order and encodes H.264 (CRF 22) with AAC audio at 160 kb/s,
with fast start for streaming. It stops with a message if a clip has no audio track. Tested on mixed
1920×1080, 2880×1800 and 1280×720 clips at 30, 60 and 25 fps, with mono and stereo audio; a test
border drawn on the 16:10 clip's edges stayed fully visible after assembly. For an
editor or a manual run, the core filters are:

```
video: scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30
audio: stereo, loudnorm=I=-16:TP=-1.5:LRA=11, aresample=48000
join:  concat=n=3:v=1:a=1
```

**In an editor instead** (iMovie, Clipchamp, DaVinci Resolve): make a 1080p, 30 fps project, place
the three clips back to back with no gaps or transitions, and check that each voice is at a similar
level. Then export H.264 at 1080p.

Watch the result once full screen. Check:
- each handoff is clean, with no doubled pauses
- the chart labels and dossier numbers are readable
- the total runs about 4:45–4:55, and under 5:00

If the file is too large for Canvas, change `-crf 22` to `-crf 24` in the script and rerun.

## 5. Submission checklist (Canvas ▸ Deliverable 3)

This follows the TA's Canvas announcement. The video and slides go in Canvas ▸ Deliverable 3, with
the team number and team name in every file and folder name.

We are **Team 15, RAMageddon**. The registered title is "RAMageddon: Why AI Is Squeezing the World's
Memory Supply", and the slides keep the subtitle "When Moore Met the Memory Wall". Every file
starts with `Team15_RAMageddon`.

The package is assembled locally in `submission/Team15_RAMageddon_Deliverable3/` (not in git).
Nobody submits until the whole team has watched the final export.

- [ ] `Team15_RAMageddon_Presentation.mp4`: about 4:45–4:55, 1080p, with audio
- [ ] `Team15_RAMageddon_Slides.pdf`: 6 presented slides plus the marked appendix; works without the video
- [ ] `Team15_RAMageddon_Slides.pptx`: editable source, with speaker notes from the script
- [ ] `Team15_RAMageddon_Source.zip`: the functional dashboard, data, source code and README
- [ ] Everyone has watched the final video once
- [ ] Every number spoken matches the screen and the slides

If Canvas fails, upload the same files into a folder named `Team15_RAMageddon_Deliverable3` in the
course's Google Drive fallback folder. Then email the course staff with the link, "Team 15,
RAMageddon", and a note that Canvas failed. Do this before 5:00 PM EST on Tue Dec 8.

## Rebuilding

`tools/build_deck.cjs` builds the PPTX, the PDF, the PNGs and the per-speaker files in
`recording/`, all from one layout. It takes the speaker notes from `SCRIPT.md` and needs
`pptxgenjs`, `playwright` and the fonts in `fonts/`.

```sh
NODE_PATH=<node_modules with pptxgenjs and playwright> node presentation/tools/build_deck.cjs
NODE_PATH=<node_modules with playwright> node presentation/tools/dry_run.cjs   # atlas on 127.0.0.1:8766
python3 presentation/tools/time_script.py     # refresh timing.md after script edits
python3 presentation/tools/narration.py       # then refresh narration/<Name>.md
```
