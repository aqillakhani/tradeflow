# Video Optimization Guide

Best practices for optimizing your TradeFlow demo videos for quality, file size, and rendering speed.

## Screenshot Optimization

### Compression

Before using screenshots, compress them to reduce file size and rendering time.

#### Using ImageOptim (macOS, free)

1. Download from https://imageoptim.com/
2. Drag PNG files to ImageOptim window
3. Files compress in-place
4. Typical compression: 30-50% smaller

#### Using TinyPNG (online, free)

1. Visit https://tinypng.com/
2. Upload PNG files
3. Download compressed versions
4. Typical compression: 40-60% smaller

#### Using ImageMagick (command line)

```bash
# Reduce color depth while maintaining quality
mogrify -quality 95 -colors 256 *.png

# Or compress all PNG files
for file in *.png; do
  convert "$file" -quality 95 -strip "$file"
done
```

#### Using FFMPEG (command line)

```bash
# Convert to optimized PNG
ffmpeg -i input.png -vf "scale=1920:1080" -pix_fmt rgba output.png
```

### Quality Settings

For 1920x1080 screenshots:
- Target size: 100-200 KB per screenshot
- Format: PNG (lossless)
- Color profile: sRGB
- Metadata: Remove EXIF

## Audio Optimization

### File Format

**Recommended**: MP3 at 128 kbps
- Quality: Transparent for voiceover
- File size: ~1 MB per minute
- Universal compatibility

```bash
# Convert WAV to MP3 with optimal settings
ffmpeg -i voiceover.wav -q:a 5 -codec:a libmp3lame voiceover.mp3
```

### Audio Levels

Target loudness: -16 to -14 LUFS (for YouTube)

```bash
# Check audio levels
ffmpeg-normalize input.mp3 -ar 44100 -c:a aac -b:a 192k -o output.mp3
```

### Remove Silence

Trim silence at beginning/end:

```bash
# Remove leading/trailing silence
ffmpeg-normalize input.mp3 -nt rms -t -27 -o output.mp3
```

### Multi-track Audio (optional)

Combine voiceover + background music:

```bash
# Mix voiceover and background music
ffmpeg -i voiceover.mp3 -i background.mp3 \
  -filter_complex "[0]volume=1.0[v0];[1]volume=0.3[v1];[v0][v1]amix=inputs=2" \
  output.mp3
```

## Rendering Optimization

### Codec Selection

#### H.264 (recommended)

Fastest, most compatible:

```bash
npx remotion render src/index.ts PromoVideo \
  --codec h264 \
  --output out/promo.mp4
```

Specifications:
- Speed: 100% (baseline)
- Compatibility: 99%
- File size: Medium
- Quality: Excellent

#### H.265/HEVC

Smaller file size, slower:

```bash
npx remotion render src/index.ts PromoVideo \
  --codec h265 \
  --output out/promo.mp4
```

Specifications:
- Speed: 50% (slower)
- Compatibility: 85% (newer devices)
- File size: 30% smaller
- Quality: Same or better

#### ProRes (professional)

Largest, archival quality:

```bash
npx remotion render src/index.ts PromoVideo \
  --codec prores \
  --output out/promo.mov
```

Specifications:
- Speed: 80% (medium)
- Compatibility: Professional workflows
- File size: Large (2-4x H264)
- Quality: Professional grade

### Concurrency

Control CPU usage:

```bash
# Use 2 cores (default is all)
npx remotion render src/index.ts PromoVideo \
  --concurrency 2 \
  --output out/promo.mp4

# Use 1 core for low-power systems
npx remotion render src/index.ts PromoVideo \
  --concurrency 1 \
  --output out/promo.mp4
```

### Pixel Format

Choose between:

#### yuv420p (default, recommended)

Most compatible:

```bash
npx remotion render src/index.ts PromoVideo \
  --pixel-format yuv420p \
  --output out/promo.mp4
```

**Use for**: YouTube, general web, mobile devices

#### yuv422p

Better color fidelity:

```bash
npx remotion render src/index.ts PromoVideo \
  --pixel-format yuv422p \
  --output out/promo.mp4
```

**Use for**: Professional/broadcast work

#### yuv444p

Highest quality (larger file):

```bash
npx remotion render src/index.ts PromoVideo \
  --pixel-format yuv444p \
  --output out/promo.mp4
```

**Use for**: Archival, professional editing

### Bitrate Control

Explicit bitrate setting:

```bash
# 8 Mbps bitrate (high quality)
npx remotion render src/index.ts PromoVideo \
  --bitrate 8m \
  --output out/promo.mp4

# 4 Mbps bitrate (balanced)
npx remotion render src/index.ts PromoVideo \
  --bitrate 4m \
  --output out/promo.mp4

# 2 Mbps bitrate (smaller file)
npx remotion render src/index.ts PromoVideo \
  --bitrate 2m \
  --output out/promo.mp4
```

### Output Quality

Quality preset (H.264):

```bash
# Slow (best quality, slower)
npx remotion render src/index.ts PromoVideo \
  -q slow \
  --output out/promo.mp4

# Medium (balanced)
npx remotion render src/index.ts PromoVideo \
  -q medium \
  --output out/promo.mp4

# Fast (smaller file, lower quality)
npx remotion render src/index.ts PromoVideo \
  -q fast \
  --output out/promo.mp4
```

## Platform-Specific Recommendations

### YouTube

**Settings**:
- Codec: H.264
- Bitrate: 8-12 Mbps
- Format: MP4
- Resolution: 1920x1080p

```bash
npx remotion render src/index.ts PromoVideo \
  --codec h264 \
  --bitrate 10m \
  --output out/promo-youtube.mp4
```

**File size**: 100-150 MB for 90s video

### Vimeo

**Settings**:
- Codec: H.265 (preferred) or H.264
- Bitrate: 10-15 Mbps
- Format: MP4
- Resolution: 1920x1080p

```bash
npx remotion render src/index.ts PromoVideo \
  --codec h265 \
  --bitrate 12m \
  --output out/promo-vimeo.mp4
```

**File size**: 80-120 MB for 90s video

### Landing Page (self-hosted)

**Settings**:
- Codec: H.264 or H.265
- Bitrate: 4-6 Mbps
- Format: MP4
- Resolution: 1920x1080p

```bash
npx remotion render src/index.ts PromoVideo \
  --codec h264 \
  --bitrate 5m \
  --output out/promo-web.mp4
```

**File size**: 37-55 MB for 90s video

### Social Media (TikTok, Instagram, Reels)

First, render short version (15-60 seconds):

```bash
# 15 seconds (0-450 frames at 30fps)
npx remotion render src/index.ts PromoVideo \
  --frame-range 0-450 \
  --codec h264 \
  --bitrate 3m \
  --output out/promo-15s.mp4

# 30 seconds (0-900 frames at 30fps)
npx remotion render src/index.ts PromoVideo \
  --frame-range 0-900 \
  --codec h264 \
  --bitrate 3m \
  --output out/promo-30s.mp4
```

**File size**: 8-20 MB

### Mobile Devices

**Settings**:
- Codec: H.264
- Bitrate: 2-3 Mbps
- Resolution: 1280x720p or 1920x1080p

```bash
# Scale down to 720p for mobile
ffmpeg -i promo-90s.mp4 -scale 1280:720 \
  -c:v h264 -b:v 2m -c:a aac \
  promo-720p.mp4
```

## File Size Comparison

For 90-second PromoVideo:

| Codec | Bitrate | File Size | Quality | Speed |
|-------|---------|-----------|---------|-------|
| H.264 | 2 Mbps | 22 MB | Good | Fast |
| H.264 | 4 Mbps | 45 MB | Very Good | Fast |
| H.264 | 8 Mbps | 90 MB | Excellent | Fast |
| H.265 | 4 Mbps | 35 MB | Very Good | Medium |
| H.265 | 6 Mbps | 52 MB | Excellent | Medium |
| ProRes | Default | 300+ MB | Professional | Slow |

## Rendering Performance Tips

### Speed Up Rendering

1. **Lower quality for preview**:
   ```bash
   npx remotion render src/index.ts PromoVideo \
     --frame-range 0-150 \  # First 5 seconds only
     --codec h264 \
     --output out/test.mp4
   ```

2. **Reduce concurrency strategically**:
   ```bash
   # On powerful system: use all cores
   npx remotion render src/index.ts PromoVideo \
     --concurrency 8 \
     --output out/promo.mp4
   ```

3. **Compress screenshots before rendering** (saves 30-50% time)

4. **Use H.264 instead of H.265** (H.264 is faster)

5. **Close other applications** to free up system resources

### Slow Down for Quality

If rendering too fast causes issues:

```bash
npx remotion render src/index.ts PromoVideo \
  --concurrency 1 \
  --codec h264 \
  --quality slow \
  --output out/promo.mp4
```

## Testing Recommendations

### Test Different Settings

Create test renders of first 10 seconds:

```bash
# Fast test (H.264, low bitrate)
npx remotion render src/index.ts PromoVideo \
  --frame-range 0-300 \
  --codec h264 \
  --bitrate 2m \
  --output out/test-fast.mp4

# Quality test (H.264, high bitrate)
npx remotion render src/index.ts PromoVideo \
  --frame-range 0-300 \
  --codec h264 \
  --bitrate 8m \
  --output out/test-quality.mp4

# H.265 test
npx remotion render src/index.ts PromoVideo \
  --frame-range 0-300 \
  --codec h265 \
  --bitrate 4m \
  --output out/test-h265.mp4
```

Compare output quality and file size to choose best settings.

### Verify on Target Platforms

Test final MP4 on:
- YouTube (upload, check quality)
- Vimeo (embed, check playback)
- Landing page (browser playback)
- Mobile devices (verify responsiveness)
- Different browsers (Safari, Chrome, Firefox, Edge)

## Delivery Checklist

Before publishing:

- [ ] Audio is clear and properly leveled
- [ ] Video plays smoothly on target platform
- [ ] Colors accurate on different displays
- [ ] File size within limits
- [ ] Duration matches composition length
- [ ] No visual artifacts or glitches
- [ ] Screenshots display clearly
- [ ] Text is readable at all sizes
- [ ] Animations feel smooth
- [ ] Mobile viewing works (if applicable)

## Advanced Optimization

### Create Multiple Versions

```bash
# Archive quality (professional)
npm run render:promo  # Default H.264, 8 Mbps

# Web quality (optimized for web)
npx remotion render src/index.ts PromoVideo \
  --codec h264 \
  --bitrate 5m \
  --output out/promo-web.mp4

# Mobile quality (optimized for mobile)
npx remotion render src/index.ts PromoVideo \
  --codec h264 \
  --bitrate 3m \
  --output out/promo-mobile.mp4

# Social quality (short clips)
npx remotion render src/index.ts PromoVideo \
  --frame-range 0-900 \
  --codec h264 \
  --bitrate 3m \
  --output out/promo-social.mp4
```

### Adaptive Streaming (HLS/DASH)

For advanced implementations:

```bash
# Generate multiple quality levels
ffmpeg -i promo.mp4 -vf scale=1280:720 \
  -c:v h264 -b:v 2.5m output_720p.mp4

ffmpeg -i promo.mp4 -vf scale=1920:1080 \
  -c:v h264 -b:v 5m output_1080p.mp4
```

Create HLS playlist for adaptive streaming.

## Performance Benchmarks

Expected file sizes:

```
PromoVideo (90s):
- H.264, 2 Mbps: 22 MB (fast, web)
- H.264, 5 Mbps: 56 MB (balanced)
- H.264, 8 Mbps: 90 MB (high quality)
- H.265, 4 Mbps: 45 MB (modern browsers)

FullDemo (210s):
- H.264, 2 Mbps: 52 MB (fast, web)
- H.264, 5 Mbps: 131 MB (balanced)
- H.264, 8 Mbps: 210 MB (high quality)
- H.265, 4 Mbps: 105 MB (modern browsers)
```

## Recommended Settings by Use Case

### Social Media (YouTube Shorts, TikTok)
```bash
npx remotion render src/index.ts PromoVideo \
  --frame-range 0-900 \
  --codec h264 \
  --bitrate 3m
```
Result: ~30 MB, excellent quality, fast upload

### Landing Page Hero
```bash
npx remotion render src/index.ts PromoVideo \
  --codec h264 \
  --bitrate 5m
```
Result: ~56 MB, excellent quality, fast loading

### Email Campaign
```bash
npx remotion render src/index.ts PromoVideo \
  --frame-range 0-900 \
  --codec h264 \
  --bitrate 2m
```
Result: ~20 MB, good quality, fast loading

### Sales/Onboarding
```bash
npx remotion render src/index.ts FullDemo \
  --codec h264 \
  --bitrate 6m
```
Result: ~156 MB, excellent quality, premium feel

### Archival
```bash
npx remotion render src/index.ts PromoVideo \
  --codec h265 \
  --bitrate 6m
```
Result: ~67 MB, excellent quality, modern codec

---

**Pro Tip**: Always test your final video on the actual platform where it will be used before publishing.
