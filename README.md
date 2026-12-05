# Relay — landing page

A dark SaaS landing page for a workflow product called "Relay", rebuilt as a static,
dependency-free page: HTML, CSS and one vanilla JS file.

- Hero with an italic serif accent word, glowing lime light trails (animated canvas)
  and a live workflow canvas of connected steps.
- Sections: one canvas / approvals / run record / infrastructure / daily view /
  case-study numbers / customers / pricing / closing CTA.
- Motion: light trails, travelling pulses along the workflow edges, scroll reveals,
  animated counters, a pricing estimator, and a thin scroll-progress bar.
- Responsive from 390px up; honors `prefers-reduced-motion`.

## Run locally

Open `index.html`, or serve the folder:

```bash
npx serve .
```

## Deploy

Static output, no build step. Any static host works (Vercel serves the repo root as-is).

Fonts are loaded from Google Fonts: Inter Tight, Instrument Serif, JetBrains Mono.
