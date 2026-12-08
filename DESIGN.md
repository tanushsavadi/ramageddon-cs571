# RAMageddon design rationale

This file explains why the hardware atlas looks and behaves the way it does. The task list and the data behind each
task are in [task traceability](docs/task-data-traceability.md), and column definitions are in the
[data dictionary](docs/DATA_DICTIONARY.md).

## Data and task abstraction

The main table has one item per accelerator variant. Release date is temporal, manufacturer and market segment are
categorical, and capacity, bandwidth and peak compute are quantitative. The numerical formats (FP32, dense FP16/BF16,
FP8, FP4) have an ordinal bit-width order. We derive FLOP/byte (peak compute divided by off-chip bandwidth) and a growth
factor per two years, where 1× means no change. The price table has one item per memory generation and month, with 0%
meaning no year-over-year change.

Our two personas are an ML infrastructure planner, who compares a shortlist of chips at the precision they will run,
and a semiconductor analyst, who looks at trends, outliers and manufacturer spread. Their nine tasks (T1–T9) reduce
to a few abstract actions: browse and identify trends, locate outliers, look up and compare exact values, and derive
a chip count for a model.

## Layout

The atlas is a single workspace. The top bar has the wordmark, search (**/**) and a share button. The left rail holds
guided questions ("investigations"), the hardware filters and the ordered shortlist. The center shows one
visualization at a time, and the right rail shows either the evidence for the current view or the dossier of the
selected chip. The dock at the bottom switches between Network, Floorplan, Timeline and Matrix, and its Analysis menu
opens Growth, Roofline, Comparison and RAM prices. On narrow screens the filters collapse and the dossier opens over the
lower part of the chart.

## Marks and channels

- **Network** gives each accelerator a point and draws an edge only to the manufacturer recorded for it. Diamond hubs
  are manufacturers. The layout is schematic, so distance has no meaning, and the map key says so.
- **Floorplan** shows the same records as equal-sized tiles inside manufacturer regions. Region area shows how many
  records each manufacturer has in the snapshot.
- **Timeline** uses position on a UTC release-date axis and a logarithmic y-axis, because the values span several orders
  of magnitude. It can also arrange records by manufacturer (aligned ranges with a median and count) or plot capacity
  against bandwidth.
- **Growth** uses dot-and-whisker marks on one log scale with a 1× reference line, so compute, bandwidth and FLOP/byte
  growth can be compared on a common scale.
- **Matrix** uses both shape and color for reported, screened, missing and withheld values.

Position carries every quantitative comparison, since it is the most accurate channel. Manufacturer color repeats
across views and is always backed by labels or exact values. Hollow marks are records whose compute values our audit
flagged ("screened"), and low luminance marks chips with no reported peak at the chosen precision.

## Coordinated views, filtering and brushing

A chip ID links the marks and the dossier across Network, Floorplan, Timeline and Matrix. The manufacturer, year,
segment, precision and screening filters define one hardware cohort that every hardware view uses. Dragging the
Timeline year strip filters the maps, the matrix, the manufacturer view and Growth together, and the same range can be
typed in the filter form. In the capacity-and-bandwidth view a rectangle brush stages candidates, which the user then
adds to the shortlist explicitly. The shortlist carries ordered chip IDs into Comparison, Model weights and Roofline.
RAM prices stay in a separate view because they answer a different question and share no items with the hardware data.

## Uncertainty and honest framing

Growth and Timeline show approximate 95% intervals and sample sizes next to each fit. The FP8 trend changes a lot when
flagged records are left out, so Timeline and Growth show the estimate both ways. Every value is a theoretical peak,
not measured performance, and the Roofline view and model-weight counts say so (weight counts are lower bounds). The
price view shows the matched-product count for each month and marks low counts.

## Details on demand and access

Selecting a chip, by pointer, touch, keyboard or search, opens a dossier with exact values, units, configuration and
source links. Exact values never depend on hover. Matrix cells and plot points can be reached by keyboard, and narrow
screens get a variant picker. The map camera moves to the selected chip with a short transition that is skipped when
reduced motion is on. Browser Back restores the previous view, and share links restore the view, filters, selected chip
and shortlist.

## Type and color

Barlow Condensed is used for the wordmark and titles, Instrument Sans for text and controls, and a monospace face for
exact values and units. The fonts ship with the app under their OFL licenses. The palette is a dark field (`#101310`)
with light text (`#ecf0e6`), a lime accent (`#d4f08b`) for selection and an orange (`#ffca91`) for screened records.

## How the design changed

The D2 prototype (still available at `/dashboard/`) had a scatterplot explorer, a growth panel, a comparison view
with a model-weights estimator and a separate price chart. An internal heuristic walkthrough of that prototype, without
outside participants, led to data and interaction fixes: corrected MTIA memory values, withheld TPU v8i values we could
not verify, and a Roofline status message that went stale when the precision changed. The final atlas keeps the D2
views and calculations and adds the Network and Floorplan overviews, the precision matrix and the shared year brush.
The workspace layout (persistent rails, a field-filling map and a changing dossier) was inspired by the public
BL00D.MONEY site. The marks, data and visual design are our own. We did not run a study with real users.
