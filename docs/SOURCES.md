# Sources, licenses and attribution

Raw snapshot: `data/raw/2026-11-04/` (downloaded 2026-11-04 03:34–04:06 UTC, evening of Nov 3 US Eastern).
`MANIFEST.csv` in that folder lists every file's URL, download time, size and SHA-256. The URL list lives in
`data/sources.json`. Run `python3 scripts/fetch_raw.py` to take a fresh, separately dated snapshot.

| Source | Files | License / terms | Required attribution | Role |
| --- | --- | --- | --- | --- |
| [Epoch AI, Machine Learning Hardware](https://epoch.ai/data/machine-learning-hardware) | `epoch/ml_hardware.csv`, `.zip` | CC BY 4.0 | "Epoch AI, 'Data on Machine Learning Hardware'" + link | core |
| [Epoch AI, Notable AI Models](https://epoch.ai/data/ai-models) | `epoch/notable_ai_models.csv` | CC BY 4.0 | "Epoch AI, 'Data on Notable AI Models'" + link | core |
| [Epoch AI, AI Chip Components](https://epoch.ai/data/ai-chip-components) | `epoch/ai_chip_components_*.csv` | CC BY 4.0 | Epoch AI + authors | optional context (modeled) |
| [MemRadar data](https://memradar.com/data/) | `memradar/…` incl. index page snapshot | "free to use with attribution to MemRadar"; no formal license | "MemRadar Memory Price Index, memradar.com/price-index/" | price panel |
| [Stanford DAM Memory Prices](https://dam.stanford.edu/memory-prices.html) | `stanford/memory-prices.csv` | none stated | cite page; same Keepa origin as MemRadar | backup |
| [Our World in Data](https://ourworldindata.org/grapher/historical-cost-of-computer-memory-and-storage) | `owid/…` | CC BY 4.0 | OWID; McCallum (2023); BLS | rejected (running minimum, ends 2023) |
| [FRED / BLS PPI](https://fred.stlouisfed.org/series/PCU334413334413) | `fred/…` | BLS data, public domain | FRED, Federal Reserve Bank of St. Louis | rejected (not DRAM-specific) |
| [Karl Rupp trend data](https://github.com/karlrupp/microprocessor-trend-data) | `rupp/…zip` | CC BY 4.0 | Karl Rupp | optional prologue |
| NVIDIA product pages and V100 datasheet | `data/manual/nvidia_official_specs.csv` (values + quotes, no page copies) | © NVIDIA; facts quoted with URL | cite each page | verification of FLOP/byte |

The [r2 correction ledger](../data/manual/hardware-revision-2.json) records additional official
source links and snapshot-specific replacements. [Provenance audit](audits/hardware-revision-2.md)

Context paper (opened 2026-11-04, abstract and HTML full text): A. Gholami, Z. Yao, S. Kim, C. Hooper, M. W. Mahoney,
K. Keutzer, "AI and Memory Wall", IEEE Micro (arXiv:2403.14123, submitted 21 Mar 2024). Abstract: "Over the past 20
years, peak server hardware FLOPS has been scaling at 3.0x/2yrs, outpacing the growth of DRAM and interconnect
bandwidth, which have only scaled at 1.6 and 1.4 times every 2 years, respectively." The precision of those FLOPS is
not stated. We cite it as context only, never as a check of our own fits.

Not yet opened (seen only in search results, so check before citing): TrendForce HBM wafer-share coverage; press
coverage of Micron's Crucial exit.
