"""Build the Deliverable 1 PDF from deliverables/d1/report_source.md.

    .venv/bin/python scripts/build_d1.py

Steps: rebuild the figures, convert the Markdown to HTML (python-markdown), print it to PDF with headless
Google Chrome, then check the result is exactly 4 pages (2 text + 2 figure pages, the course limit).
Needs: requirements.txt in a venv, Google Chrome, and poppler's pdfinfo (brew install poppler) for the check.
"""
import re
import subprocess
import sys
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parent.parent
D1 = ROOT / "deliverables" / "d1"
BUILD = D1 / "build"
OUT = D1 / "RAMageddon_D1_FINAL.pdf"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
EXPECTED_PAGES = 4


def main():
    subprocess.run([sys.executable, str(ROOT / "scripts" / "build_figures.py")], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    source = (D1 / "report_source.md").read_text(encoding="utf-8")
    source = re.sub(r"<!--.*?-->", "", source, flags=re.S)  # editor notes stay out of the PDF
    body = markdown.markdown(source, extensions=["tables", "md_in_html"])
    BUILD.mkdir(exist_ok=True)
    html = BUILD / "report.html"
    # Figure paths in the source are relative to deliverables/d1/; the HTML lives one folder deeper.
    body = body.replace('src="../../figures/', 'src="../../../figures/')
    html.write_text(
        "<!doctype html><html lang='en'><head><meta charset='utf-8'>"
        "<title>RAMageddon: Deliverable 1</title>"
        f"<link rel='stylesheet' href='../style.css'></head><body>{body}</body></html>",
        encoding="utf-8",
    )
    subprocess.run([CHROME, "--headless", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files",
                    f"--print-to-pdf={OUT}", html.as_uri()], check=True, capture_output=True)
    info = subprocess.run(["pdfinfo", str(OUT)], check=True, capture_output=True, text=True).stdout
    pages = int(re.search(r"Pages:\s+(\d+)", info).group(1))
    print(f"{OUT.relative_to(ROOT)}: {pages} pages")
    if pages != EXPECTED_PAGES:
        sys.exit(f"Expected {EXPECTED_PAGES} pages (2 text + 2 figures), got {pages}. Tighten the text.")


if __name__ == "__main__":
    main()
