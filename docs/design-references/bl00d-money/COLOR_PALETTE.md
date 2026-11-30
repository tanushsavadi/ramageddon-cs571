# Reference layout and visual system

The transparent side rails sit over a full-viewport HTML canvas. They occupy the edges of the workspace and the camera fits data between them. The header and bottom modes are DOM controls. The rails can scroll independently.

| Region | 1440 × 900 desktop measurement |
| --- | --- |
| Canvas | 0, 0 through 1440, 900 |
| Header | y = 0; 63 px high |
| Investigation rail | x = 0, y = 78; 224 × 758 px |
| Dossier | x = 1080, y = 78; 360 × 758 px |
| Mode strip | x = 424, y = 854; 592 × 30 px |

Chrome DevTools independently verified a 63 px header, 224 px rail and 360 px dossier at its 1492 × 753 viewport. The public CSS uses transparent rail backgrounds; the default body background is `#080808`. The computed foreground is `#f1f1ed` and idle header navigation text is `#949494`. Hanken Grotesk is the primary UI face at a 16 px body size. The right overview headline is 38 px. IBM Plex Mono appears in the 12 px search and 11 px header buttons. The search input measured 440 × 29 px. The public view uses vivid categorical node hues and dim link strokes. Hover raises the contrast of the local neighborhood and reveals labels. Exact colors above come from computed styles. Graph accent and link appearances here are visual observations.

RAMageddon uses locally served Instrument Sans and Barlow Condensed with system monospace for measurements. Its graph uses manufacturer hue, direct labels, an outlined screened state and a distinct selection ring. The shell foreground is `#ecf0e6`; the Network field is `#111411`, with chrome at `#171916`. Its `#d4f08b` interaction accent has a separate role from the manufacturer palette. Floorplan uses a `#10131a` field and `#d8c5ff` controls. Right and left rail dividers anchor the workspace and keep labels legible against the field.
