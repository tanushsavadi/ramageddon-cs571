"""Render the editable D2 source to a two-text-page, three-figure-page PDF.

Run from the repository root with .venv/bin/python deliverables/d2/build_report.py.
Uses python-markdown, Chrome and Poppler pdfinfo, the same export tools as D1.
Set CHROME_BIN if Chrome is installed in a different location.
"""

import os
from pathlib import Path
import re
from shutil import copyfile, which
import subprocess
from tempfile import TemporaryDirectory

import markdown


REPORT_DIR = Path(__file__).resolve().parent
OUTPUT = REPORT_DIR / "RAMageddon_D2_DRAFT.pdf"
MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def main():
    source = (REPORT_DIR / "report-source.md").read_text(encoding="utf-8")
    body = markdown.markdown(source, extensions=["tables", "md_in_html"])
    chrome = os.environ.get("CHROME_BIN") or which("google-chrome") or MAC_CHROME

    with TemporaryDirectory(prefix="ramageddon-d2-build-") as scratch:
        build_dir = Path(scratch)
        html = build_dir / "report.html"
        draft = build_dir / OUTPUT.name
        html.write_text(
            "<!doctype html><html lang='en'><head><meta charset='utf-8'>"
            "<title>RAMageddon | Deliverable 2 Prototype Draft</title>"
            f"<base href='{REPORT_DIR.as_uri()}/'>"
            "<link rel='stylesheet' href='report.css'></head>"
            f"<body>{body}</body></html>",
            encoding="utf-8",
        )
        subprocess.run(
            [chrome, "--headless", "--no-pdf-header-footer",
             f"--user-data-dir={build_dir / 'chrome'}", f"--print-to-pdf={draft}", html.as_uri()],
            check=True,
        )
        info = subprocess.check_output(["pdfinfo", str(draft)], text=True)
        page_count = re.search(r"^Pages:\s+(\d+)$", info, re.MULTILINE)
        if not page_count or page_count[1] != "5":
            raise SystemExit(f"Expected 5 pages (2 text + 3 figures).\n{info}")
        copyfile(draft, OUTPUT)
    print(f"{OUTPUT.name}: 5 pages")


if __name__ == "__main__":
    main()
