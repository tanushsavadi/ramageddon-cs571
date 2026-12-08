# Recording, assembly and submission (three videos)

Gaurang and Aarya each record one video of their own screen and voice; Tanush presents on camera over silent
footage captured from the running atlas (section 3). The three files are joined in order into one
video that must stay under five minutes. Each person appears once, and the handoffs are already in the lines, so
nobody greets again or says goodbye mid-video.

| Order | File | Who | On screen | Target | Your page |
| --- | --- | --- | --- | --- | --- |
| 1 | `01_Gaurang_Intro.mp4` | Gaurang | Slides 1–3 (`recording/01_Gaurang_slides.pdf`) | 1:10–1:20 | [narration/Gaurang.md](narration/Gaurang.md) |
| 2 | `02_Aarya_Intro.mp4` | Aarya | Slides 4–5 (`recording/02_Aarya_slides.pdf`) | 0:45–0:55 | [narration/Aarya.md](narration/Aarya.md) |
| 3 | `03_Tanush_Demo.mp4` | Tanush | Atlas footage with his camera in the top-right corner, then slide 6 (`recording/03_Tanush_closing.png`) | 2:53 (fixed) | [narration/Tanush.md](narration/Tanush.md) |

Your page has your exact start and end, your spoken lines on their own, and (for the demo) the
click-by-click cue sheet. `SCRIPT.md` is the combined source; `timing.md` has the estimates. The deck
has exactly the six slides used in the video.

> Gaurang and Aarya each record their screen and voice together. Tanush records himself on camera in one take
> while the silent atlas footage plays, and his camera is added to the footage afterwards (section 3).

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

The demo is one on-camera take over silent footage. Every click in the footage is a real interaction with the
running atlas, and every value on screen is the atlas's own output.

1. **Footage.** A scripted Chrome run (Playwright) drives the atlas through blocks 6–10 at 1920×1080 (110% zoom)
   with a visible cursor, leaving a pause after each line, and checks every quoted value on screen. It is one
   continuous run of the atlas with no cuts until the closing slide, and it runs exactly 2:53.
2. **Take.** A prompter page plays the footage with the current line and the time. Tanush records his camera and
   microphone in QuickTime (File ▸ New Movie Recording) while presenting along with it. A countdown beep marks
   footage time 0.
3. **Combine and check.** A local script finds the beep in the camera audio and places the camera as a small
   rectangle (natural aspect ratio, at most 200×112) in the top-right corner. That corner holds only the header's
   "Data & sources / Share view" links and the evidence panel's small label; every title, chart and value stays
   visible, and on slide 6 the corner is empty. His voice is the only audio. Watch `03_Tanush_Demo.mp4` once:
   each view appears as its sentence starts, and the numbers on screen match what is said.

**Fallback, live recording.** Serve the repo root (`python3 -m http.server 8766 --bind 127.0.0.1`), open
`http://127.0.0.1:8766/atlas/?ramView=1` after a hard refresh at 110% zoom, put
`http://127.0.0.1:8766/presentation/recording/03_Tanush_closing.png` in the next tab, record the entire screen
with your mic and follow the cue sheet in [narration/Tanush.md](narration/Tanush.md) (Ctrl+Tab to the slide).
If the Roofline slider is hard to drag, click it and press → ten times (100 → 1,000).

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
- the total is under 5:00 (if not, see the options in `narration/Tanush.md` under "If you're running long")

If the file is too large to upload, change `-crf 22` to `-crf 24` in the script and rerun.

## 5. Submission checklist (Gradescope)

This follows the course announcement. The final project goes in Gradescope, with the team number and
team name in every file and folder name. Because the dashboard is hosted, its link goes at the top of
the README.

We are **Team 15, RAMageddon**. The registered title is "RAMageddon: Why AI Is Squeezing the World's
Memory Supply", and the slides keep the subtitle "When Moore Met the Memory Wall". Every file
starts with `Team15_RAMageddon`.

The package is assembled locally in `submission/Team15_RAMageddon_Deliverable3/` (not in git).
Nobody submits until the whole team has watched the final export.

- [ ] `Team15_RAMageddon_Presentation.mp4`: under 5:00, 1080p, with audio
- [ ] `Team15_RAMageddon_Slides.pdf`: the 6 slides shown in the video
- [ ] `Team15_RAMageddon_Slides.pptx`: editable source, with speaker notes from the script
- [ ] `Team15_RAMageddon_Source.zip`: the functional dashboard, data, source code and README
- [ ] Everyone has watched the final video once
- [ ] Every number spoken matches the screen and the slides

If the video is too large for Gradescope, upload the video and slides to our team folder
(`Team15_Tanush_Gaurang_Aarya_RAMageddon`) in the course Google Drive folder and let the course staff
know. The deadline is 11:59 PM ET on Tue Dec 8.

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
