# TradeFlow Demo Video Project

Professional SaaS demo videos for TradeFlow using Remotion v4.0.434 with React 19.

## Overview

This project generates two promotional videos:
- **PromoVideo**: 90-second hero promotional video highlighting key features and pricing
- **FullDemo**: 210-second comprehensive feature walkthrough

Both videos are rendered at **1920x1080 landscape at 30fps**.

## Project Structure

```
src/
├── index.ts                 # Remotion registration entry point
├── Root.tsx                 # Composition definitions (PromoVideo & FullDemo)
├── PromoVideo.tsx          # 90-second hero promo composition
├── FullDemo.tsx            # 210-second feature demo composition
├── config.ts               # Brand colors, video config, timing presets
├── components/
│   ├── TextSlide.tsx       # Animated text slides with spring physics
│   ├── ScreenCapture.tsx   # Screenshot display with Ken Burns zoom
│   ├── PricingChart.tsx    # Animated pricing comparison chart
│   └── EndCard.tsx         # Professional end card with CTA
└── utils/
    └── timing.ts           # Helper functions for frame/timing calculations

public/
├── screenshots/            # Place all .png screenshots here
│   ├── dashboard.png
│   ├── dispatch.png
│   ├── estimates.png
│   ├── invoices.png
│   ├── jobs.png
│   ├── customers.png
│   ├── leads.png
│   ├── agreements.png
│   ├── communications.png
│   ├── pricebook.png
│   ├── reports.png
│   └── mobile-dashboard.png
└── audio/                  # Place audio files here
    ├── promo-voiceover.mp3
    └── demo-voiceover.mp3
```

## Brand Colors

- **Primary Green**: #22c55e
- **Accent Blue**: #3b82f6
- **Dark Background**: #0f172a
- **White Text**: #f8fafc
- **Error Red**: #ef4444
- **Secondary Purple**: #a855f7

## Available Scripts

### Development

```bash
npm run preview
# Opens Remotion Studio for real-time editing and preview
# Access at http://localhost:3000
```

### Rendering

```bash
# Render promo video only
npm run render:promo
# Output: out/promo-90s.mp4

# Render full demo video only
npm run render:demo
# Output: out/full-demo.mp4

# Render both videos
npm run render:all
```

### Assets

```bash
# Capture screenshots from running app
npm run capture
# Uses Playwright to capture all necessary screenshots

# Generate voiceover audio
npm run audio
# Uses text-to-speech to generate voiceover files
```

### Complete Build

```bash
npm run build
# Runs capture → audio → render:all pipeline
```

## Component Reference

### TextSlide

Animated text slide component with spring physics.

```tsx
<TextSlide
  text="Your main text here"
  subtitle="Optional subtitle"
  delay={0}        // Start time in seconds
  duration={5}     // Duration in seconds
/>
```

**Features:**
- Spring-based scale animation (0.8 → 1.0)
- Opacity fade-in
- Configurable timing
- Centered on dark background

### ScreenCapture

Screenshot display with Ken Burns zoom effect.

```tsx
<ScreenCapture
  src="screenshots/dashboard.png"
  label="Optional label badge"
  zoomStart={1.0}          // Initial scale
  zoomEnd={1.05}           // Final scale
  fadeInDuration={0.5}     // In seconds
  fadeOutDuration={0.5}    // In seconds
  totalDuration={8}        // Total duration
/>
```

**Features:**
- Ken Burns zoom effect
- Green label badge bottom-left
- Smooth fade in/out
- Configurable zoom range

### PricingChart

Animated pricing comparison chart.

```tsx
<PricingChart
  startFrame={0}    // When to start (in frames)
  duration={15}     // Duration in seconds
/>
```

**Shows:**
- TradeFlow: $10/user/mo (green)
- Jobber: $39-349/mo (blue)
- Housecall Pro: $59-299/mo (purple)
- ServiceTitan: $245-398/mo (red)

Bars animate in sequentially with spring physics.

### EndCard

Professional end card with CTA.

```tsx
<EndCard
  startFrame={0}    // When to start (in frames)
  duration={15}     // Duration in seconds
/>
```

**Features:**
- TradeFlow logo (Trade + Flow coloring)
- "Start Free Trial" button with pulse animation
- Feature checkmarks
- Website URL

## PromoVideo Timeline (90 seconds)

| Time | Duration | Content |
|------|----------|---------|
| 0-5s | 5s | Hook: Problem statement |
| 5-20s | 15s | Pain points: 4 sliding cards |
| 20-28s | 8s | Solution intro + dashboard |
| 28-36s | 8s | Dispatch board screenshot |
| 36-44s | 8s | Estimates screenshot |
| 44-60s | 16s | Feature montage: 6 screenshots |
| 60-75s | 15s | Pricing comparison chart |
| 75-90s | 15s | End card with CTA |

## FullDemo Timeline (210 seconds)

| Time | Duration | Content |
|------|----------|---------|
| 0-10s | 10s | Intro |
| 10-25s | 15s | Dashboard |
| 25-45s | 20s | Dispatch board |
| 45-60s | 15s | Jobs |
| 60-75s | 15s | Customers |
| 75-95s | 20s | Estimates |
| 95-110s | 15s | Invoices |
| 110-125s | 15s | Leads |
| 125-135s | 10s | Agreements |
| 135-145s | 10s | Communications |
| 145-155s | 10s | PriceBook |
| 155-175s | 20s | Reports |
| 175-190s | 15s | Mobile |
| 190-200s | 10s | Pricing |
| 200-210s | 10s | End card |

## Animation Patterns

### Spring Physics

All text animations use smooth spring physics:

```typescript
const springValue = spring({
  frame: relativeFrame,
  fps: 30,
  config: {
    damping: 8,      // Higher = less bouncy
    mass: 1,
    stiffness: 100,  // Higher = faster
  },
});
```

### Interpolation

Smooth value transitions between frames:

```typescript
const opacity = interpolate(
  frame,
  [startFrame, endFrame],
  [0, 1],
  {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  }
);
```

## Asset Preparation

### Screenshots

Capture high-quality 1920x1080 PNG screenshots:

1. Navigate to each page in the app
2. Take screenshot (ensure full page is visible)
3. Save as PNG to `public/screenshots/PAGENAME.png`

Required screenshots:
- dashboard.png
- dispatch.png
- estimates.png
- invoices.png
- jobs.png
- customers.png
- leads.png
- agreements.png
- communications.png
- pricebook.png
- reports.png
- mobile-dashboard.png

### Voiceover Audio

Generate or record voiceover files:

1. Write voiceover script
2. Generate using text-to-speech or record professionally
3. Export as MP3 to `public/audio/FILENAME.mp3`

Required audio files:
- promo-voiceover.mp3 (90 seconds)
- demo-voiceover.mp3 (210 seconds)

## Performance Tips

1. **Screenshot Optimization**: Compress PNG screenshots before using (use ImageOptim or similar)
2. **Resolution**: Keep compositions at 1920x1080 for output quality
3. **Audio**: Use 128kbps MP3 for good balance of quality and file size
4. **Rendering**: Use `--concurrency 2` to control CPU usage

## TypeScript Configuration

Project uses strict TypeScript with:
- ES2022 target
- React 19 JSX transform
- Common JS modules
- Strict mode enabled

## Remotion Versions

- remotion: ^4.0.434
- @remotion/cli: ^4.0.434
- @remotion/transitions: ^4.0.434

## Troubleshooting

### Issue: Screenshots not loading

**Solution**: Ensure screenshots are in `public/screenshots/` directory and use `staticFile("screenshots/FILENAME.png")` in components.

### Issue: Audio not synced

**Solution**: Verify audio file duration matches video duration. Use `staticFile("audio/FILENAME.mp3")` in Audio component.

### Issue: Rendering too slow

**Solution**: 
- Reduce resolution temporarily for testing
- Use `--concurrency 1` flag if CPU maxed
- Compress screenshot files

### Issue: Spring animations feel choppy

**Solution**: Adjust spring config values:
- Lower damping = more bouncy
- Higher stiffness = faster response
- Keep mass at 1

## Resources

- [Remotion Documentation](https://www.remotion.dev/)
- [React 19 Docs](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

## License

Proprietary - TradeFlow SaaS
