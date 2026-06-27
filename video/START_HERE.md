# START HERE - TradeFlow Video Composition Project

Welcome! This document will get you started in 2 minutes.

## What This Is

A professional Remotion-based video composition system that generates beautiful demo videos for TradeFlow HVAC CRM. Includes:

- **PromoVideo**: 90-second hero promo for landing page/ads
- **FullDemo**: 210-second feature walkthrough for sales/onboarding
- **4 Reusable Components**: TextSlide, ScreenCapture, PricingChart, EndCard
- **Complete Documentation**: 7 comprehensive guides (40+ pages)
- **Automation Scripts**: Screenshot capture and audio setup

## 5-Second Summary

```bash
npm install              # Install dependencies (2 min)
npm run preview         # Open Remotion Studio (interactive editing)
npm run capture         # Auto-capture all screenshots (5 min)
# Add audio files to public/audio/
npm run render:all      # Generate MP4 videos (20 min)
```

**Result**: Two professional MP4 videos in `out/` folder

## What You Need

### Assets (Provide These)
- **12 screenshots** (1920x1080 PNG)
  - dashboard, dispatch, estimates, invoices, jobs, customers, leads, agreements, communications, pricebook, reports, mobile-dashboard
- **2 audio files** (MP3)
  - promo-voiceover.mp3 (90 seconds)
  - demo-voiceover.mp3 (210 seconds)

### System
- Node.js 16+
- 8GB RAM
- 500MB disk space

## Next Steps

### Option 1: Quick Start (Recommended)
Go to [QUICKSTART.md](./QUICKSTART.md) - 5-step checklist, 10 minutes total

### Option 2: Detailed Setup
Go to [SETUP.md](./SETUP.md) - Complete instructions with all options

### Option 3: Full Documentation
Go to [INDEX.md](./INDEX.md) - Navigation guide to all docs

## File Locations

Everything is here:

```
video/
├── START_HERE.md (you are here)
├── INDEX.md (navigation guide)
├── QUICKSTART.md (fast start)
├── SETUP.md (detailed guide)
├── PROJECT_SUMMARY.md (architecture)
├── OPTIMIZATION.md (quality tips)
├── README.md (API reference)
├── src/ (source code - ready to use)
├── scripts/ (automation)
├── public/ (screenshots & audio go here)
└── package.json, tsconfig.json
```

## The Plan

1. **Understand** (you're doing this now) - 2 min
2. **Setup** - [QUICKSTART.md](./QUICKSTART.md) - 10 min
3. **Capture Screenshots** - `npm run capture` - 5 min
4. **Add Audio** - Place MP3 files - 5 min
5. **Generate Videos** - `npm run render:all` - 20 min
6. **Done!** - Watch your videos in `out/` folder

**Total time: 40-50 minutes**

## Commands You Need

```bash
# Development
npm run preview              # Edit in real-time

# Getting Assets
npm run capture             # Auto-screenshot from app
npm run audio               # Check audio setup

# Creating Videos
npm run render:promo        # 90-second video only
npm run render:demo         # 210-second video only
npm run render:all          # Both videos

# Everything at Once
npm run build               # Full pipeline
```

## FAQ

**Q: What if I don't have screenshot capability?**
A: Edit `scripts/capture-screenshots.ts` to use your own screenshot method, or manually screenshot each page and save to `public/screenshots/`

**Q: Can I customize the videos?**
A: Absolutely! Edit:
- Colors: `src/config.ts`
- Text: `src/PromoVideo.tsx` or `src/FullDemo.tsx`
- Timings: `src/config.ts`
- Components: Edit files in `src/components/`

**Q: How long does rendering take?**
A: 
- Promo (90s): 3-5 minutes
- Demo (210s): 7-12 minutes

**Q: What are the output videos for?**
A: 
- PromoVideo: Landing page hero, ads, social media
- FullDemo: Sales calls, onboarding, customer education

**Q: Can I use different audio/screenshots?**
A: Yes! Just place them in `public/audio/` and `public/screenshots/` with the same filenames.

**Q: What if rendering fails?**
A: Check [SETUP.md](./SETUP.md) troubleshooting section or [README.md](./README.md) for solutions.

## Quality Assurance

Videos generated are:
- ✓ 1920x1080 broadcast quality
- ✓ 30fps smooth playback
- ✓ Professional animations
- ✓ Brand-compliant colors
- ✓ Ready for YouTube/Vimeo

## Key Files to Know

**Compositions** (the actual videos):
- `src/PromoVideo.tsx` - 90-second video
- `src/FullDemo.tsx` - 210-second video

**Components** (reusable building blocks):
- `src/components/TextSlide.tsx` - Animated text
- `src/components/ScreenCapture.tsx` - Screenshots
- `src/components/PricingChart.tsx` - Pricing chart
- `src/components/EndCard.tsx` - CTA screen

**Configuration**:
- `src/config.ts` - All colors, timings, paths

## The Process

```
You provide screenshots + audio
            ↓
Remotion reads config and compositions
            ↓
Renders videos frame-by-frame
            ↓
Generates MP4 files
            ↓
Ready to upload/embed
```

## Getting Help

1. **First time?** → Read [QUICKSTART.md](./QUICKSTART.md)
2. **Setup issue?** → Read [SETUP.md](./SETUP.md) troubleshooting
3. **Want to customize?** → Read [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)
4. **Optimize quality?** → Read [OPTIMIZATION.md](./OPTIMIZATION.md)
5. **API details?** → Read [README.md](./README.md)
6. **Lost?** → Read [INDEX.md](./INDEX.md) for navigation

## What Happens Next

1. You follow [QUICKSTART.md](./QUICKSTART.md)
2. Run `npm run preview` to see compositions
3. Run `npm run capture` to get screenshots
4. Add audio files to `public/audio/`
5. Run `npm run render:all`
6. **Two beautiful MP4 videos are created!**

## Ready?

**Start here**: [QUICKSTART.md](./QUICKSTART.md) (5-step checklist)

Or if you prefer detailed instructions: [SETUP.md](./SETUP.md)

---

**Questions?** Check the relevant documentation file above.

**Let's create amazing demo videos for TradeFlow!**
