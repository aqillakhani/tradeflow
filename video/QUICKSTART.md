# Quick Start Checklist

Get your Remotion video project up and running in minutes.

## Step 1: Install & Preview (5 minutes)

```bash
cd video
npm install
npm run preview
```

Visit `http://localhost:3000` to see the Remotion Studio with both compositions.

## Step 2: Prepare Screenshots (varies)

### Automated Capture (recommended)

Ensure your main app is running (`npm run dev`), then:

```bash
npm run capture
```

This captures all 12 required screenshots automatically.

### Manual Capture

If automated capture fails, manually screenshot each page and save to `public/screenshots/`:

1. dashboard.png
2. dispatch.png
3. estimates.png
4. invoices.png
5. jobs.png
6. customers.png
7. leads.png
8. agreements.png
9. communications.png
10. pricebook.png
11. reports.png
12. mobile-dashboard.png

Ensure all are **1920x1080 PNG** format.

## Step 3: Add Voiceover Audio (5-30 minutes)

Add two MP3 files to `public/audio/`:

- `promo-voiceover.mp3` - Exactly 90 seconds
- `demo-voiceover.mp3` - Exactly 210 seconds

### Quick Options

**Option A**: Use an online TTS service
- ElevenLabs (https://elevenlabs.io) - Best quality
- Google Cloud TTS
- Natural Reader

**Option B**: Record yourself
- Use any audio recording software
- Export as MP3 (128 kbps minimum)

**Option C**: Use existing voiceover
- If you have professional voiceovers, use those

## Step 4: Render Videos (15-30 minutes)

```bash
# Render promo video only (5-7 minutes)
npm run render:promo

# Render full demo video (10-15 minutes)
npm run render:demo

# Render both (15-25 minutes)
npm run render:all
```

Output files will be in `out/`:
- `out/promo-90s.mp4`
- `out/full-demo.mp4`

## Verify Everything Works

After Step 1, you should see:
- PromoVideo timeline: 0-90 seconds
- FullDemo timeline: 0-210 seconds
- Both with audio controls

After Steps 2-4, you should have:
- Two MP4 files in `out/`
- Professional looking demo videos
- Ready to share or publish

## Customization

### Change Colors

Edit `src/config.ts`:

```typescript
export const COLORS = {
  PRIMARY_GREEN: "#22c55e",  // Change to your brand color
  // ... other colors
};
```

### Adjust Animation Timing

Edit component files directly or update presets in `src/config.ts`.

### Change Text or Copy

Edit `src/PromoVideo.tsx` or `src/FullDemo.tsx` directly.

## Troubleshooting

### Screenshots not loading?
- Check files exist in `public/screenshots/`
- Filenames must match exactly
- Use PNG format

### Audio issues?
- Duration must match composition length (exactly)
- Place files in `public/audio/`
- Use MP3 format

### Rendering slow?
- Use `--concurrency 1` flag
- Compress screenshots first
- Test with frame ranges: `--frame-range 0-300`

### Preview shows black screen?
- Check browser console for errors
- Ensure audio/screenshot files exist
- Refresh browser

## Next Steps

1. Customize colors and text for your brand
2. Add to landing page or sales materials
3. Upload to YouTube, Vimeo, or your website
4. A/B test different versions

## File Locations

```
video/
├── src/
│   ├── index.ts              ← Entry point
│   ├── Root.tsx              ← Compositions
│   ├── PromoVideo.tsx        ← 90-second promo
│   ├── FullDemo.tsx          ← 210-second demo
│   ├── config.ts             ← Colors & timings
│   ├── components/
│   │   ├── TextSlide.tsx
│   │   ├── ScreenCapture.tsx
│   │   ├── PricingChart.tsx
│   │   └── EndCard.tsx
│   └── utils/
│       └── timing.ts
├── public/
│   ├── screenshots/          ← Place 12 PNG files here
│   └── audio/                ← Place 2 MP3 files here
├── scripts/
│   ├── capture-screenshots.ts
│   └── generate-audio.ts
├── README.md                 ← Full documentation
├── SETUP.md                  ← Detailed setup guide
└── QUICKSTART.md             ← This file
```

## Commands Reference

```bash
# Development
npm run preview              # Open Remotion Studio

# Assets
npm run capture             # Capture screenshots (auto)
npm run audio               # Check audio files

# Rendering
npm run render:promo        # Render promo video
npm run render:demo         # Render full demo video
npm run render:all          # Render both videos

# Complete pipeline
npm run build               # capture → audio → render:all
```

## Key Features

- **PromoVideo** (90s): Problem → Solution → Pricing → CTA
- **FullDemo** (210s): Complete feature walkthrough
- **Animations**: Spring physics for smooth, natural motion
- **Responsive**: Ken Burns zoom on screenshots
- **Professional**: Premium colors, typography, spacing
- **Customizable**: Easy to adjust text, colors, timing
- **TypeScript**: Strict type safety, excellent DX

## Need Help?

1. Read `README.md` for detailed documentation
2. Check `SETUP.md` for troubleshooting
3. Review Remotion docs: https://www.remotion.dev/docs
4. Check component source code comments

## Time Estimate

| Task | Time |
|------|------|
| Install dependencies | 2 min |
| Capture screenshots | 5-10 min |
| Add voiceovers | 5-30 min |
| First render | 20 min |
| **Total** | **35-60 min** |

You're ready to create professional demo videos for TradeFlow!
