---
name: RAMageddon
description: A full-viewport hardware research atlas
colors:
  field: "#101310"
  chrome: "#171916"
  panel: "#131613"
  foreground: "#ecf0e6"
  muted: "#a9b0a2"
  rule: "#30372d"
  emphasis: "#d4f08b"
  screened: "#ffca91"
---

# RAMageddon design

## Workspace

A compact wordmark, persistent search and view sharing sit over a three-region workspace. The left rail holds investigations, hardware filters and the ordered shortlist. The largest region holds one visualization at a time. The right rail moves between sample evidence and an accelerator dossier. The dock gives direct access to Network, Floorplan, Timeline and Matrix. Its Analysis menu opens Growth, Roofline, Comparison and RAM prices.

Root navigation opens Network. Floorplan uses the same colors, records, focus ring and camera controls. Timeline changes arrangement to manufacturer ranges or memory tradeoffs inside the same mode. Comparison switches between measured specifications and model-weight planning. On narrow displays, investigations and filters collapse into a disclosure, the dock sticks to the viewport edge, and the dossier opens over the lower portion of the visualization with a close control.

## Marks and channels

Network gives each accelerator a terminal and uses an edge only for the manufacturer associated with its source row. Diamond hubs identify actual manufacturers. The packing is schematic. Network distance has no quantitative meaning. Floorplan arranges the same chip records in proportional group regions with equal-sized variant marks. Region area expresses record coverage.

Temporal points use UTC release date and a logarithmic y-axis. The year strip shows observable coverage while the main plot focuses on the chosen time window. Manufacturer ranges share one position scale, with an explicit median and group count. The tradeoff view plots comparable off-chip capacity and bandwidth together. Brush candidates are distinct from inspected and shortlisted chips until the user adds them to Comparison.

Manufacturer color repeats across the maps and scatterplots. Hollow marks indicate screened records. Low luminance marks unavailable peaks on the maps. The precision matrix uses distinct shapes as well as color for reported, screened, missing and withheld cells. Exact values, units, configuration and source context stay accessible in HTML. Growth and Timeline distinguish fit uncertainty and sample sizes. FP8 compares both screening fits on the current sample settings.

## Type and motion

Barlow Condensed carries the wordmark and section titles. Instrument Sans serves body text and controls. Monospace groups exact values, dates and units. Faces ship with the application under their OFL licenses. Focus uses a high-contrast line rather than color alone.

The map camera uses a short cubic-out transition around the selected chip and manufacturer. Unrelated records recede while the anchor and its label remain legible. Reduced motion applies the transform immediately. Browser Back restores the previous view and local camera. The keyboard can find records with slash search, inspect plot points and matrix cells, and enter release years through the shared filters. Narrow plotting surfaces also expose a variant picker.

## Research rationale

The live BL00D.MONEY study verified persistent controls, a field-filling map, selective neighborhood emphasis, a changing dossier and view reconfiguration. RAMageddon uses those behaviors to move from a real hardware cohort to exact chip evidence. It uses deterministic SVG for the small dataset and its keyboard controls. The adopted architecture and its task limitations are documented alongside the reference research. [Reference study](docs/design-references/bl00d-money/RESEARCH_INDEX.md) · [Production course coverage](docs/task-data-traceability.md#production-verification)
