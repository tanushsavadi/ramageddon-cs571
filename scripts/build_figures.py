"""Deliverable 1 figures, drawn from data/processed/ (run scripts/clean.py first).

Needs matplotlib (see requirements.txt). Writes vector PDF and SVG (the SVG is embedded in the report) and PNG previews to figures/,
plus figures/fig_numbers.json with every number the figures show, so the report text can be checked against it.

  fig1_flop_per_byte.pdf  (a) FLOP/byte vs release date, one panel per precision, shared log axis
                          (b) compute vs bandwidth growth per 2 years, by precision, with 95% intervals
  fig2_ddr_prices.pdf     same-product year-over-year retail price change, DDR4 vs DDR5 (MemRadar)

The samples and fits are exactly the ones in docs/audits/growth_rates.md (functions imported from audit_growth.py).
"""
import json
import math

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.ticker import FixedLocator, FuncFormatter, NullLocator  # noqa: E402

from audit_growth import dedupe, growth  # noqa: E402
from common import PROCESSED_DIR, ROOT, num, read_csv  # noqa: E402

FIG_DIR = ROOT / "figures"
INK, INK_2, MUTED, GRID = "#0b0b0b", "#52514e", "#8a8984", "#e6e5e1"
COMPUTE, BANDWIDTH = "#2a78d6", "#eb6834"  # categorical slots 1-2 (validated)
DDR5, DDR4 = "#6250d6", "#008300"  # validated pair; direct labels + marker shape as secondary encoding
POINT = "#1c5cab"

PRECISIONS = [  # (column, panel label) highest precision first
    ("fp32_tflops", "FP32"),
    ("tensor16_tflops", "Dense FP16/BF16 (tensor)"),
    ("fp8_tflops", "FP8"),
    ("fp4_tflops", "FP4"),
]

plt.rcParams.update({
    "font.family": "Helvetica", "font.size": 8, "axes.titlesize": 8.5, "axes.labelsize": 8,
    "axes.edgecolor": MUTED, "axes.linewidth": 0.6, "axes.labelcolor": INK_2, "xtick.color": INK_2,
    "ytick.color": INK_2, "xtick.major.width": 0.6, "ytick.major.width": 0.6, "xtick.major.size": 3,
    "ytick.major.size": 3, "axes.spines.top": False, "axes.spines.right": False, "pdf.fonttype": 42, "svg.fonttype": "none", "svg.hashsalt": "d1",
    "legend.frameon": False, "savefig.dpi": 200,
})


def load():
    acc = [a for a in read_csv(PROCESSED_DIR / "accelerators.csv") if a["release_year"]]
    for a in acc:
        a["year"] = num(a["release_year"])
    return acc


def fit_sample(acc, key):
    """Same rows as the fixed-precision fits in audit_growth.py: datacenter, flagged rows out, deduplicated."""
    rows = [a for a in acc if a["segment"] == "datacenter/other" and a["exclude_bandwidth"] != "True"
            and num(a[key]) and num(a["bandwidth_tbps"])]
    return dedupe(rows, key)


def line_with_band(points):
    """OLS of log10(y) on x. Returns xs, fitted y and the 95% band for the mean, back on the original scale."""
    xs, ys = [p[0] for p in points], [math.log10(p[1]) for p in points]
    n, mx, my = len(xs), sum(xs) / len(xs), sum(ys) / len(ys)
    sxx = sum((x - mx) ** 2 for x in xs)
    b = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
    a = my - b * mx
    s = math.sqrt(sum((y - a - b * x) ** 2 for x, y in zip(xs, ys)) / (n - 2))
    grid = [min(xs) + i * (max(xs) - min(xs)) / 50 for i in range(51)]
    half = [1.96 * s * math.sqrt(1 / n + (g - mx) ** 2 / sxx) for g in grid]
    fit = [10 ** (a + b * g) for g in grid]
    return grid, fit, [10 ** (a + b * g - h) for g, h in zip(grid, half)], [10 ** (a + b * g + h) for g, h in zip(grid, half)]


def times(v):
    return f"{v:.2f}×"


def tick_times(v, _):
    return f"{v:g}×"


def figure1(acc, numbers):
    fig = plt.figure(figsize=(7.0, 5.15))
    top = fig.add_gridspec(1, 4, left=0.115, right=0.985, top=0.93, bottom=0.575, wspace=0.12)
    axes = [fig.add_subplot(top[0, i]) for i in range(4)]
    numbers["fig1a"] = {}
    for ax, (key, label) in zip(axes, PRECISIONS):
        rows = fit_sample(acc, key)
        pts = [(a["year"], num(a[key]) / num(a["bandwidth_tbps"])) for a in rows]
        ratio = growth(pts)
        numbers["fig1a"][label] = {"n": ratio["n"], "span": ratio["span"], "fpb_x_per_2yr": round(ratio["g"], 2),
                                   "ci": [round(ratio["lo"], 2), round(ratio["hi"], 2)]}
        gx, fit, lo, hi = line_with_band(pts)
        ax.fill_between(gx, lo, hi, color=GRID, lw=0, zorder=1)
        ax.plot(gx, fit, color=INK, lw=1.2, zorder=3)
        ax.scatter([p[0] for p in pts], [p[1] for p in pts], s=14, color=POINT, alpha=0.75,
                   edgecolor="white", linewidth=0.5, zorder=2)
        ax.set_yscale("log")
        ax.set_ylim(1, 6000)
        ax.set_xlim(2011.5, 2027.3)
        ax.xaxis.set_major_locator(FixedLocator([2014, 2018, 2022, 2026]))
        ax.yaxis.set_major_locator(FixedLocator([1, 3, 10, 30, 100, 300, 1000, 3000]))
        ax.yaxis.set_minor_locator(NullLocator())
        ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:,.0f}"))
        ax.grid(axis="y", color=GRID, lw=0.5, zorder=0)
        ax.set_title(label, loc="left", color=INK, fontweight="bold", pad=4)
        ax.text(0.04, 0.96, f"{times(ratio['g'])} per 2 yr\n95% CI {times(ratio['lo'])}–{times(ratio['hi'])}\n"
                f"n = {ratio['n']} chips, {ratio['span'].replace('-', '–')}",
                transform=ax.transAxes, va="top", ha="left", fontsize=7, color=INK_2, linespacing=1.3)
        if ax is not axes[0]:
            ax.tick_params(labelleft=False)
    axes[0].set_ylabel("Peak FLOP/s ÷ memory bandwidth\n(FLOP per byte, log scale)")
    fig.text(0.55, 0.515, "Release date (one dot per chip; line = OLS fit, band = 95% CI of the fit)",
             ha="center", color=INK_2, fontsize=7.5)
    fig.text(0.005, 0.975, "(a)", fontweight="bold", fontsize=9, color=INK)

    # (b) growth per two years: compute vs bandwidth on the same chips, per precision.
    ax = fig.add_axes([0.30, 0.075, 0.665, 0.36])
    rows_b = [(key, label) for key, label in PRECISIONS]
    rows_b.append(("lowest_float_tflops", "Lowest float format per chip\n(mixes formats)"))
    numbers["fig1b"] = {}
    for i, (key, label) in enumerate(rows_b):
        rows = fit_sample(acc, key)
        comp = growth([(a["year"], num(a[key])) for a in rows])
        bw = growth([(a["year"], num(a["bandwidth_tbps"])) for a in rows])
        numbers["fig1b"][label.split("\n")[0]] = {
            "n": comp["n"], "span": comp["span"],
            "compute": [round(comp[k], 2) for k in ("g", "lo", "hi")],
            "bandwidth": [round(bw[k], 2) for k in ("g", "lo", "hi")]}
        y = len(rows_b) - 1 - i
        for res, color, off, marker in ((comp, COMPUTE, 0.13, "o"), (bw, BANDWIDTH, -0.13, "s")):
            ax.plot([res["lo"], res["hi"]], [y + off] * 2, color=color, lw=1.6, solid_capstyle="round")
            ax.scatter([res["g"]], [y + off], color=color, s=26, marker=marker, edgecolor="white",
                       linewidth=0.8, zorder=3)
        ax.text(-0.02, y + 0.1, label, ha="right", va="bottom" if "\n" not in label else "center", fontsize=7.5,
                color=INK, transform=ax.get_yaxis_transform(), linespacing=1.2)
        ax.text(-0.02, y - 0.1 - (0.25 if "\n" in label else 0), f"n = {comp['n']} chips, {comp['span'].replace('-', '–')}",
                ha="right", va="top", fontsize=7, color=INK_2, transform=ax.get_yaxis_transform())
    ax.set_xscale("log")
    ax.set_xlim(0.9, 8.5)
    ax.xaxis.set_major_locator(FixedLocator([1, 1.5, 2, 3, 4, 6, 8]))
    ax.xaxis.set_minor_locator(NullLocator())
    ax.xaxis.set_major_formatter(FuncFormatter(tick_times))
    ax.axvline(1, color=MUTED, lw=0.6, ls=(0, (2, 2)))
    ax.set_yticks([])
    ax.spines["left"].set_visible(False)
    ax.set_ylim(-0.6, len(rows_b) - 0.4)
    ax.grid(axis="x", color=GRID, lw=0.5, zorder=0)
    ax.set_xlabel("Growth factor per 2 years (log scale), point = OLS estimate, bar = 95% CI")
    top_y = len(rows_b) - 1
    ax.text(numbers["fig1b"]["FP32"]["compute"][2] * 1.06, top_y + 0.13, "Peak compute", color=COMPUTE,
            fontsize=7.5, va="center", fontweight="bold")
    ax.text(numbers["fig1b"]["FP32"]["bandwidth"][2] * 1.06, top_y - 0.17, "Memory bandwidth", color=BANDWIDTH,
            fontsize=7.5, va="center", fontweight="bold")
    fig.text(0.005, 0.445, "(b)", fontweight="bold", fontsize=9, color=INK)
    save(fig, "fig1_flop_per_byte")


def figure2(numbers):
    rows = [r for r in read_csv(PROCESSED_DIR / "dram_matched_yoy.csv") if r["segment"] in ("ddr4", "ddr5")]
    months = sorted({r["month"] for r in rows})
    idx = {m: i for i, m in enumerate(months)}
    fig, ax = plt.subplots(figsize=(7.0, 1.95))
    fig.subplots_adjust(left=0.115, right=0.86, top=0.95, bottom=0.14)
    numbers["fig2"] = {}
    for seg, color, marker, name in (("ddr5", DDR5, "o", "DDR5"), ("ddr4", DDR4, "s", "DDR4")):
        series = sorted((r for r in rows if r["segment"] == seg), key=lambda r: r["month"])
        xs = [idx[r["month"]] for r in series]
        ys = [num(r["median_yoy_pct"]) for r in series]
        ax.plot(xs, ys, color=color, lw=1.6, zorder=2)
        low = [r["low_n_flag"] == "True" for r in series]
        ax.scatter([x for x, l in zip(xs, low) if not l], [y for y, l in zip(ys, low) if not l], color=color,
                   s=14, marker=marker, edgecolor="white", linewidth=0.6, zorder=3)
        ax.scatter([x for x, l in zip(xs, low) if l], [y for y, l in zip(ys, low) if l], facecolor="white",
                   edgecolor=color, s=14, marker=marker, linewidth=0.9, zorder=3)
        last = series[-1]
        ax.text(xs[-1] + 0.5, ys[-1], f"{name} {ys[-1]:+.0f}%\n({last['pairs']} products)", color=color,
                fontsize=7.5, va="center", fontweight="bold")
        numbers["fig2"][name] = {r["month"]: [num(r["median_yoy_pct"]), int(r["pairs"]), r["low_n_flag"] == "True"]
                                 for r in series}
    ax.axhline(0, color=MUTED, lw=0.8)
    ax.set_xlim(-0.5, len(months) - 0.5)
    ticks = [i for i, m in enumerate(months) if m[5:] in ("01", "04", "07", "10")]
    ax.set_xticks(ticks)
    ax.set_xticklabels([f"{['Jan', 'Apr', 'Jul', 'Oct'][int(months[i][5:]) // 3]} {months[i][:4]}" for i in ticks])
    ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:+.0f}%" if v else "0%"))
    ax.grid(axis="y", color=GRID, lw=0.5, zorder=0)
    ax.set_ylabel("Change vs same month\na year earlier (median)")
    save(fig, "fig2_ddr_prices")


def save(fig, name):
    FIG_DIR.mkdir(exist_ok=True)
    fig.savefig(FIG_DIR / f"{name}.pdf", metadata={"CreationDate": None})  # no timestamps: rebuilds are byte-identical
    fig.savefig(FIG_DIR / f"{name}.svg", metadata={"Date": None})  # embedded in the report HTML; text stays text
    fig.savefig(FIG_DIR / f"{name}.png")
    plt.close(fig)
    print(f"figures/{name}.pdf")


def main():
    acc = load()
    numbers = {}
    figure1(acc, numbers)
    figure2(numbers)
    (FIG_DIR / "fig_numbers.json").write_text(json.dumps(numbers, indent=1) + "\n")
    print("figures/fig_numbers.json")


if __name__ == "__main__":
    main()
