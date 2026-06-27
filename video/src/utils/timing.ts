import { useVideoConfig } from "remotion";

/**
 * Convert seconds to frames based on video FPS
 */
export function secondsToFrames(seconds: number, fps: number): number {
  return Math.round(seconds * fps);
}

/**
 * Convert frames to seconds based on video FPS
 */
export function framesToSeconds(frames: number, fps: number): number {
  return frames / fps;
}

/**
 * Calculate time ranges for sequence segments
 * @param startSeconds - Start time in seconds
 * @param durationSeconds - Duration in seconds
 * @param fps - Frames per second
 * @returns Object with frame-based timing info
 */
export function getTimingRange(
  startSeconds: number,
  durationSeconds: number,
  fps: number
) {
  const startFrame = secondsToFrames(startSeconds, fps);
  const durationFrames = secondsToFrames(durationSeconds, fps);
  const endFrame = startFrame + durationFrames;

  return {
    startFrame,
    durationFrames,
    endFrame,
    startSeconds,
    durationSeconds,
  };
}

/**
 * Get relative frame within a sequence
 * Useful for animations within a Sequence component
 */
export function getRelativeFrame(
  currentFrame: number,
  sequenceStartFrame: number,
  fps: number
): number {
  return Math.max(0, currentFrame - sequenceStartFrame);
}

/**
 * Check if animation should be visible
 */
export function isAnimationVisible(
  relativeFrame: number,
  totalFrames: number
): boolean {
  return relativeFrame >= 0 && relativeFrame <= totalFrames;
}
