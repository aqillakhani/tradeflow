# TradeFlow Video Project Setup Guide

This guide walks you through setting up and using the Remotion video composition system for TradeFlow demo videos.

## Quick Start

### 1. Install Dependencies

```bash
cd video
npm install
```

### 2. Preview in Studio

```bash
npm run preview
```

Opens Remotion Studio at `http://localhost:3000` where you can see real-time previews of both compositions.

### 3. Prepare Assets

Before rendering, you need:

- **12 PNG screenshots** (1920x1080)
- **2 MP3 voiceover files** (90s and 210s)

### 4. Render Videos

```bash
# Render promo video only
npm run render:promo
# Output: out/promo-90s.mp4

# Render full demo video
npm run render:demo
# Output: out/full-demo.mp4

# Render both
npm run render:all
```

---

## Asset Preparation

### Screenshots

You need these 12 screenshots. Save each as 1920x1080 PNG to `public/screenshots/`:

1. **dashboard.png** - Main dashboard overview
2. **dispatch.png** - Dispatch/scheduling board
3. **estimates.png** - Estimates list or detail view
4. **invoices.png** - Invoices list or detail view
5. **jobs.png** - Jobs list
6. **customers.png** - Customers list
7. **leads.png** - Leads Kanban board
8. **agreements.png** - Maintenance agreements list
9. **communications.png** - Communications/messaging interface
10. **pricebook.png** - Service catalog/pricebook
11. **reports.png** - Analytics/reports dashboard
12. **mobile-dashboard.png** - Mobile view (1920x1080 is OK, or 390x844 with letterboxing)

#### Automated Screenshot Capture

```bash
npm run capture
```

This script will:
1. Authenticate with your Clerk account
2. Navigate to each page
3. Capture high-quality screenshots
4. Save to `public/screenshots/`

**Note**: Ensure your main app is running (`npm run dev` in main directory) before running capture.

### Voiceover Audio

You need two MP3 files in `public/audio/`:

1. **promo-voiceover.mp3** - 90 seconds
2. **demo-voiceover.mp3** - 210 seconds

#### Option A: Record Manually

Record professional voiceover audio using:
- Audacity (free, desktop)
- GarageBand (Mac)
- Adobe Audition (professional)
- Local recording studio

Export as MP3 (128 kbps or higher) and save to `public/audio/`.

#### Option B: Text-to-Speech (ElevenLabs)

```bash
npm run audio
```

This script can be extended to use ElevenLabs API for AI voiceovers. Currently it's a template that:
1. Checks for existing audio files
2. Provides instructions for manual setup

To set up ElevenLabs:
1. Sign up at https://elevenlabs.io
2. Get your API key
3. Set `ELEVENLABS_API_KEY` environment variable
4. Uncomment and modify the `generateWithElevenLabs()` function in `scripts/generate-audio.ts`

#### Option C: Google Cloud Text-to-Speech

Similar to ElevenLabs, you can integrate Google Cloud TTS by:
1. Setting up a Google Cloud project
2. Enabling Text-to-Speech API
3. Setting `GOOGLE_APPLICATION_CREDENTIALS` environment variable
4. Implementing the TTS call in `scripts/generate-audio.ts`

---

## Project Structure

### Compositions

- **PromoVideo** (90 seconds)
  - ID: `PromoVideo`
  - Focuses on pain points, solution, and value proposition
  - Includes pricing comparison
  - Perfect for social media, landing page, ads

- **FullDemo** (210 seconds)
  - ID: `FullDemo`
  - Comprehensive feature walkthrough
  - Every major feature shown
  - Ideal for onboarding, sales demos, product education

### Components

#### TextSlide

Animated text with spring physics.

```tsx
<TextSlide
  text="Main text"
  subtitle="Optional subtitle"
  delay={0}      // Start time in seconds
  duration={5}   // How long to show
/>
```

#### ScreenCapture

Screenshot with Ken Burns zoom.

```tsx
<ScreenCapture
  src="screenshots/dashboard.png"
  label="Optional label"
  zoomStart={1.0}
  zoomEnd={1.05}
  totalDuration={8}
/>
```

#### PricingChart

Animated pricing comparison.

```tsx
<PricingChart
  startFrame={0}
  duration={15}
/>
```

Shows TradeFlow vs Jobber vs HCP vs ServiceTitan with animated bars.

#### EndCard

Professional end screen.

```tsx
<EndCard
  startFrame={0}
  duration={15}
/>
```

Features TradeFlow branding, CTA button, and value props.

---

## Customization

### Colors

Edit `src/config.ts`:

```typescript
export const COLORS = {
  PRIMARY_GREEN: "#22c55e",    // TradeFlow green
  ACCENT_BLUE: "#3b82f6",      // Jobber blue
  DARK_BG: "#0f172a",          // Background
  WHITE_TEXT: "#f8fafc",       // Text color
  // ... more colors
};
```

### Timings

Adjust animation timing in `src/config.ts`:

```typescript
export const TIMINGS = {
  FADE_IN_NORMAL: 0.5,
  ZOOM_DURATION_MEDIUM: 8,
  // ... more timings
};
```

### Spring Physics

Customize animation feel in component files:

```typescript
const springValue = spring({
  frame: relativeFrame,
  fps: 30,
  config: {
    damping: 8,      // Higher = less bouncy
    stiffness: 100,  // Higher = faster
    mass: 1,
  },
});
```

### Screenshots and Paths

Update paths in `src/config.ts`:

```typescript
export const SCREENSHOTS = {
  DASHBOARD: "screenshots/dashboard.png",
  // ... more screenshots
};
```

---

## Rendering Options

### Render Promo with Custom Settings

```bash
npx remotion render src/index.ts PromoVideo \
  --output out/promo.mp4 \
  --quality=high \
  --concurrency=2
```

### Render with Different Codec

```bash
npx remotion render src/index.ts PromoVideo \
  --codec=h264 \
  --output out/promo.mp4
```

### Render Frame Range (for testing)

```bash
# Render only frames 0-150 (first 5 seconds at 30fps)
npx remotion render src/index.ts PromoVideo \
  --frame-range 0-150 \
  --output out/test.mp4
```

---

## Troubleshooting

### Issue: "Cannot find module 'remotion'"

**Solution**: Run `npm install` in the `video/` directory.

### Issue: Screenshots not found

**Solution**: 
- Check files exist in `public/screenshots/`
- Ensure filenames match exactly
- Use `staticFile("screenshots/filename.png")`

### Issue: Audio not syncing

**Solution**:
- Verify MP3 file duration matches composition length
- Check audio is present in `public/audio/`
- Ensure `<Audio src={staticFile(...)} />` is in composition

### Issue: Rendering takes forever

**Solution**:
- Use `--concurrency 1` to reduce CPU usage
- Test with frame range first: `--frame-range 0-300`
- Compress PNG screenshots (use ImageOptim, TinyPNG, etc.)

### Issue: Spring animations feel laggy

**Solution**: Adjust spring config in components:
- Lower `damping` for bouncier feel
- Increase `stiffness` for snappier response
- Check your CPU usage (rendering at lower quality for preview)

### Issue: Colors look wrong in preview

**Solution**:
- Remotion Studio uses soft color management
- Rendering output will be more accurate
- Check final MP4 output before publishing

---

## Deployment

### Hosting Videos

Upload MP4 files to:

1. **YouTube** - Best for SEO and sharing
2. **Vimeo** - Premium video hosting (embed on landing page)
3. **AWS S3** - Cost-effective storage
4. **Cloudinary** - Fast CDN with video optimization

### Embedding on Website

```html
<!-- YouTube -->
<iframe
  width="1920"
  height="1080"
  src="https://www.youtube.com/embed/VIDEO_ID"
  frameborder="0"
  allowfullscreen
></iframe>

<!-- Vimeo -->
<iframe
  src="https://player.vimeo.com/video/VIDEO_ID"
  width="1920"
  height="1080"
  frameborder="0"
  allowfullscreen
></iframe>
```

### Social Media

#### YouTube Shorts (60s)

Use only the promo video or create a 60-second cut.

#### TikTok & Instagram Reels (15-60s)

Create 15-second teasers by rendering specific frame ranges:

```bash
npx remotion render src/index.ts PromoVideo \
  --frame-range 0-450 \
  --output out/teaser-15s.mp4
```

#### LinkedIn Video (30-120s)

Post the full promo video or 90-second version.

---

## Advanced Features

### Dynamic Compositions

To make compositions dynamic (e.g., different pricing tiers, company names):

1. Add props to composition in `Root.tsx`
2. Use props in component files
3. Pass different props when rendering:

```bash
npx remotion render src/index.ts PromoVideo \
  --props '{"company":"Competitor","price":"$99"}'
```

### Multi-Language Versions

Create separate voiceover files for each language and render:

```bash
npm run render:promo  # English
LANG=es npm run render:promo  # Spanish
```

Update `Root.tsx` to use `process.env.LANG` for audio selection.

### A/B Testing

Render multiple variations:

```bash
npm run render:all              # Original
npm run render:all -- --variation "variant-a"
npm run render:all -- --variation "variant-b"
```

Then test which performs better with your audience.

---

## Performance Benchmarks

Typical rendering times on modern hardware:

- **PromoVideo (90s)**: 3-5 minutes
- **FullDemo (210s)**: 7-12 minutes
- Both together: 12-18 minutes

Factors affecting speed:
- CPU cores (more = faster)
- Screenshot compression
- Codec choice (H264 faster than ProRes)
- System load

---

## Resources

- [Remotion Docs](https://www.remotion.dev/docs)
- [React 19 Docs](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Video Encoding Guide](https://www.remotion.dev/docs/encoding)

---

## Support

For issues or questions:

1. Check this guide's troubleshooting section
2. Review Remotion documentation
3. Check console output for error messages
4. Run with `--log verbose` for detailed logging

```bash
npx remotion render src/index.ts PromoVideo --log verbose
```
