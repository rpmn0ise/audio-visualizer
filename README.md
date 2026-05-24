# [AV] Audio Visualizer

Real-time audio visualizer built with Next.js, Web Audio API, and Canvas 2D.  
Deployed as a static site on Cloudflare Pages.

## Features

- **Audio sources**: local file upload (drag & drop) or microphone input
- **Visualizations**: Spectrum Bars · Waveform · Bass Pulse · Combined
- **Color schemes**: Cyan · Violet · Amber · Green
- **Themes**: Dark · Ultra Dark
- **Fullscreen mode** with auto-hide controls
- **Level meters**: Bass / Mid / High in real time
- Responsive — works on mobile and desktop

## Tech stack

| Layer        | Choice                          |
|--------------|---------------------------------|
| Framework    | Next.js 14 (App Router)         |
| Language     | TypeScript (strict)             |
| Audio        | Web Audio API (native)          |
| Rendering    | Canvas 2D + requestAnimationFrame |
| Deployment   | Cloudflare Pages (static export)|
| CI/CD        | GitHub Actions                  |

## Project structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout + metadata
│   ├── page.tsx            # Entry point
│   └── globals.css         # Design system + tokens
├── components/
│   ├── AudioPlayer/        # Layout shell
│   ├── VisualizerCanvas/   # Canvas + rAF loop
│   └── ControlsPanel/      # All UI controls
├── hooks/
│   └── useAudioAnalyzer.ts # Web Audio API hook
├── lib/
│   ├── colors.ts           # Color scheme utilities
│   └── renderers/          # Strategy pattern renderers
│       ├── BarsRenderer.ts
│       ├── WaveformRenderer.ts
│       ├── CircleRenderer.ts
│       ├── CombinedRenderer.ts
│       └── index.ts        # Factory
└── types/
    └── index.ts            # Shared TypeScript types
```

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # → /out (static export)
```

## Deploy to Cloudflare Pages

**Option A — Git integration (recommended)**

1. Push to GitHub
2. In Cloudflare Pages: New project → Connect to Git → select repo
3. Build command: `npm run build`
4. Build output directory: `out`
5. Deploy

**Option B — GitHub Actions CI/CD**

Add secrets to your GitHub repo:
- `CLOUDFLARE_API_TOKEN` — API token with Pages edit permission
- `CLOUDFLARE_ACCOUNT_ID` — your Cloudflare account ID

Every push to `main` triggers a build and deploy automatically.

## Architecture decisions

### `useAudioAnalyzer` hook
Central state machine for the Web Audio graph. Keeps the `AudioContext`,  
`AnalyserNode`, and `GainNode` in refs (no re-renders). Only frequency  
band scalars and playback state hit React state, throttled at 60 fps via  
`setInterval`. This keeps the canvas loop completely independent of React  
reconciliation.

### Renderer strategy pattern
Each visualization mode is a class implementing `VisualizerRenderer.draw()`.  
Swapping modes = swapping instances, zero re-initialization of the canvas loop.

### DPR-aware canvas
Canvas pixel dimensions are multiplied by `devicePixelRatio` for crisp  
rendering on retina displays. The 2D context is pre-scaled, so all draw  
calls use logical CSS pixels.

### Static export
`next.config.js` sets `output: 'export'`, producing a pure `/out` directory  
with no server-side code — compatible with any CDN (Cloudflare Pages, GitHub Pages, S3).
