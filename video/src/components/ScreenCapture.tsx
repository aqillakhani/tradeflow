import React from "react";
import {
  AbsoluteFill,
  Img,
  useCurrentFrame,
  interpolate,
  staticFile,
  useVideoConfig,
} from "remotion";

interface ScreenCaptureProps {
  src: string;
  label?: string;
  zoomStart?: number;
  zoomEnd?: number;
  fadeInDuration?: number;
  fadeOutDuration?: number;
  totalDuration?: number;
}

const BRAND_GREEN = "#22c55e";

export const ScreenCapture: React.FC<ScreenCaptureProps> = ({
  src,
  label,
  zoomStart = 1.0,
  zoomEnd = 1.05,
  fadeInDuration = 0.5,
  fadeOutDuration = 0.5,
  totalDuration = 8,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const totalFrames = totalDuration * fps;
  const fadeInFrames = fadeInDuration * fps;
  const fadeOutFrames = fadeOutDuration * fps;

  // Fade in at start
  const fadeInOpacity = interpolate(frame, [0, fadeInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Fade out at end
  const fadeOutOpacity = interpolate(
    frame,
    [totalFrames - fadeOutFrames, totalFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const opacity = Math.min(fadeInOpacity, fadeOutOpacity);

  // Ken Burns zoom effect
  const zoom = interpolate(
    frame,
    [fadeInFrames, totalFrames - fadeOutFrames],
    [zoomStart, zoomEnd],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#000",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
        opacity,
      }}
    >
      <Img
        src={staticFile(src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${zoom})`,
          transformOrigin: "center center",
        }}
      />

      {label && (
        <div
          style={{
            position: "absolute",
            bottom: 40,
            left: 40,
            backgroundColor: BRAND_GREEN,
            color: "#0f172a",
            padding: "8px 16px",
            borderRadius: 20,
            fontSize: 14,
            fontWeight: 600,
            zIndex: 10,
          }}
        >
          {label}
        </div>
      )}
    </AbsoluteFill>
  );
};
