# RAMageddon visual approval checkpoint

Network was approved for production. Floorplan was retained as an integrated mode. The original checkpoint images document the two compositions at approval.

- [Network preview](http://127.0.0.1:8766/atlas/?layout=network)
- [Production Floorplan preview](http://127.0.0.1:8766/atlas/?mode=floorplan)
- [Matched desktop overviews](captures/matched-overviews.webp) · [Matched focused states](captures/matched-focus.webp)
- [Network H100 dossier](captures/network-focus.png) · [Floorplan H100 dossier](captures/floorplan-focus.png)
- [H100 timeline](captures/network-timeline.png) · [FP8 sensitivity](captures/fp8-sensitivity.png)
- [11-second browser walkthrough](captures/checkpoint.webm)

Search **H100 SXM5**, open the 80 GB record, add it to the shortlist, then choose **View timeline**. The same chip remains highlighted on the quantitative plot. **Overview** returns to the map and restores its camera. Try the same path from Floorplan. The comparison link in the left rail opens the original aligned comparison with the shortlist prefilled. In **Test the FP8 trend**, the solid and dashed fits remain visible together when the screen checkbox changes the visible sample.

## Local setup

From the feature worktree root, serve the project on loopback:

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

The checkpoint entry is `/atlas/`. The full incumbent is available at [Research Atlas](http://127.0.0.1:8766/dashboard/). The prototype reuses the vendored D3, existing data normalization, state serialization, guide presets, comparison cell semantics and timeline fit calculations. There is no build step.

To run the current production browser suite, provide a local Playwright install and Chrome. The test defaults to the preview above. Set `RAMAGEDDON_ATLAS_URL` for a different host or port. Set `RAMAGEDDON_CHROME` to select a local Chrome binary.

```sh
RAMAGEDDON_PLAYWRIGHT=/path/to/node_modules/playwright node atlas/atlas.browser.cjs
```

## Verification

| Fit | Change per two years | Paired specifications | Approximate 95% interval |
| --- | ---: | ---: | ---: |
| FP32 | 1.03× | 64 | 0.91–1.17× |
| Dense FP16/BF16 | 1.16× | 50 | 1.03–1.31× |
| FP8, screened rows included | 1.30× | 18 | 0.98–1.74× |
| FP8, screened rows excluded | 1.00× | 11 | 0.61–1.62× |
| FP4 | 1.22× | 11 | 0.57–2.63× |
| Fastest reported float | 1.72× | 86 | 1.53–1.93× |

The checkpoint fact and ratio tests verified H100 and H200 with the same 989.5 TFLOP/s dense peak, 3.35 vs. 4.8 TB/s bandwidth and 295.4 vs. 206.1 FLOP/byte. The default map has 147 variants, of which 146 report a manufacturer and therefore have a network edge. The default timeline plots 62 eligible variants. Fit counts use the deduplicated cohort. The stable baseline passed 49 Node tests and four Chrome suites. Checkpoint browser verification covered searches, the two layouts, relationship integrity, keyboard activation, mode navigation, shortlist handoff, URL reload and Back, reduced motion, FP8 screening, empty results and withheld values. The viewport pass exercised chip selection and timeline mode at 1440, 1200, 1024, 768, 390 and 320 CSS pixels. This is Chrome verification with responsive and touch emulation. Human participants, Safari and Firefox are pending.

## Tools and assignments

- **Lead** verified remote `main`, created the isolated worktree and owned shared state, implementation and final checks. Local Codex was configured as GPT-6.2 Sol High. The active lead session did not expose a model switch. Astra High handled the four requested research assignments.
- **Reference architecture, GPT-6.2 Astra High** inspected the live public frontend, measured the rails, traced graph and camera behavior, and captured search, focus and mobile states.
- **Creative direction, GPT-6.2 Astra High** designed the radial manufacturer network and the tiled floorplan, with separate visual hierarchies and shared selection choreography.
- **Course and analysis, GPT-6.2 Astra High** read the local course materials, rubric and submitted reports and mapped all nine tasks and the D2 views to the proposed architecture.
- **Engineering, GPT-6.2 Astra High** examined the frozen tables and reusable functions, validated the normalized cohorts and ran the baseline tests.
- **Independent browser review, GPT-6.1 Terra Medium** exercised rendered desktop, tablet and phone states and flagged narrow controls, touch targets and dossier placement. The checkpoint adds a narrow-screen record picker and brings the selected dossier into view.

Three investigation agents initially ran alongside the lead, which exhausted the session's four concurrent slots. The engineering agent took a freed slot. The browser reviewer ran after the prototypes rendered.

REA 6.10.1 was run from a pinned temporary npm installation using its MCP stdio transport and a clean Chrome session. `list_browser_targets` and `inspect_web_page` completed. The official Codex setup was previewed with `--dry-run`. Persistent installation would require applying the setup and starting a new Codex session. No persistent registration was needed for the temporary MCP connection. The pinned Reverse Engineer Anything and REA Websites skill sources guided scope and evidence organization. Chrome DevTools supplied computed styles and interface inspection and Playwright supplied interaction testing and recordings. Impeccable supplied the design context, craft criteria and local type assets. DevTools already provided computed values, so a separate Design System Extractor install added no evidence.

- [REA setup and install](https://github.com/morluto/rea/blob/14b4d1f7ad8ede0c4c8e162e6ab55e2a09e2a6e0/docs/getting-started/installation.md)
- [REA Websites skill](https://github.com/gjaekz/rea-websites/tree/1c8488c8f61b599a1d716a9f8b6d107397a1dc55/skills/rea-websites)
- [OpenAI model selection](https://developers.openai.com/api/docs/guides/model-selection) · [Codex subagents](https://developers.openai.com/codex/subagents)

## Approval boundary

The branch `feat/immersive-hardware-atlas` was forked from verified remote `main` at `0e0840af9e6c904b647c5c2a9d92f33c7aa31076`. The checkpoint is local. The nine complete D2 workflows remain in the incumbent. See the production walkthrough for the integrated modes and checks. [Production traceability](../../task-data-traceability.md#production-verification)
