---
name: RAMageddon
description: An editorial interface for exploring the memory wall
colors:
  ink: "#252328"
  muted: "#57525b"
  accent: "#623458"
  accent-deep: "#4c2143"
  accent-wash: "#f3e9f0"
  paper: "#f6f3ed"
  plot: "#ffffff"
  rule: "#d9d3cb"
  field-line: "#8f858e"
  axis: "#817985"
  focus: "#7b376b"
  chart-blue: "#234e88"
  chart-rust: "#9a4c13"
  chart-ratio: "#176b61"
  roofline-second: "#007963"
  fit-line: "#264361"
  fit-band: "#d8e5f5"
rounded:
  control: "4px"
---

# RAMageddon design

## Overview

A compact research masthead pairs the study title with its question. Hardware trends is the main working surface. On wide layouts it puts cohort controls beside the scatterplot and chip lookup. Growth and Roofline get full-width plotting space. On a phone, the sample filters open on demand, while precision and the plotted metric remain visible.

## Colors

Paper and quiet rules frame the page. White keeps the chart ground stable. Plum denotes interface state and actions. Chart colors retain their scoped meanings. The hardware plot uses manufacturer hue, hollow marks for screened compute and rings for selection. The growth view combines measure colors with circles, squares and diamonds. The price view combines color with line style and marker shape.

## Typography

Source Serif 4 anchors the research title and analytical view headings. System sans handles controls, chart labels, explanatory copy and tables. Use tabular figures for exact values and align comparable numeric columns to the right. The Source Serif 4 Latin subset is served locally under the included OFL.

## Layout

Place the plot before secondary metadata and link exact values to their underlying marks. Prefer whitespace and an aligned rule for separating groups. Use familiar native form controls and disclosures for fit, sample and source notes. Preserve text labels and symbols alongside hue when indicating a selected or flagged state.

Hardware chart links take readers straight to the plot, Roofline or Growth and move focus there. The guide's apply arrow responds to pointer hover and keyboard focus when reduced motion is off.

## Depth

The manufacturer picker and manual link-copy panel use a shadow to show that they float above the current view. Sections and readouts use flat surfaces and rules.
