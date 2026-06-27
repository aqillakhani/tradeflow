import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  spring,
  useVideoConfig,
} from "remotion";

interface EndCardProps {
  startFrame?: number;
  duration?: number;
}

const BRAND_GREEN = "#22c55e";
const BRAND_BLUE = "#3b82f6";
const BRAND_DARK = "#0f172a";
const BRAND_WHITE = "#f8fafc";

export const EndCard: React.FC<EndCardProps> = ({
  startFrame = 0,
  duration = 15,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const relativeFrame = Math.max(0, frame - startFrame * fps);
  const totalFrames = duration * fps;

  if (relativeFrame > totalFrames) {
    return null;
  }

  const springValue = spring({
    frame: relativeFrame,
    fps,
    config: {
      damping: 8,
      mass: 1,
      stiffness: 100,
    },
  });

  const opacity = interpolate(relativeFrame, [0, fps * 0.4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const scale = interpolate(relativeFrame, [0, fps * 0.5], [0.9, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const pulseScale = 1 + Math.sin((relativeFrame / fps) * Math.PI * 2) * 0.03;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BRAND_DARK,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        opacity,
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          textAlign: "center",
        }}
      >
        <h1
          style={{
            fontSize: 80,
            fontWeight: 800,
            margin: "0 0 40px 0",
            letterSpacing: -2,
          }}
        >
          <span style={{ color: BRAND_WHITE }}>Trade</span>
          <span style={{ color: BRAND_GREEN }}>Flow</span>
        </h1>

        <button
          style={{
            backgroundColor: BRAND_GREEN,
            color: BRAND_DARK,
            border: "none",
            padding: "16px 48px",
            fontSize: 20,
            fontWeight: 700,
            borderRadius: 8,
            cursor: "pointer",
            marginBottom: 24,
            transform: `scale(${pulseScale})`,
            transition: "transform 0.05s ease-out",
          }}
        >
          Start Free Trial
        </button>

        <p
          style={{
            fontSize: 16,
            color: "#94a3b8",
            margin: "0 0 32px 0",
          }}
        >
          No credit card required
        </p>

        <p
          style={{
            fontSize: 24,
            fontWeight: 600,
            color: BRAND_GREEN,
            margin: 0,
          }}
        >
          tradeflow.app
        </p>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 20,
            marginTop: 48,
            fontSize: 14,
            color: "#cbd5e1",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 20,
                height: 20,
                backgroundColor: BRAND_GREEN,
                borderRadius: "50%",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                color: BRAND_DARK,
                fontWeight: 700,
              }}
            >
              ✓
            </span>
            Built for HVAC
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 20,
                height: 20,
                backgroundColor: BRAND_GREEN,
                borderRadius: "50%",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                color: BRAND_DARK,
                fontWeight: 700,
              }}
            >
              ✓
            </span>
            No Learning Curve
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 20,
                height: 20,
                backgroundColor: BRAND_GREEN,
                borderRadius: "50%",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                color: BRAND_DARK,
                fontWeight: 700,
              }}
            >
              ✓
            </span>
            1-Click Setup
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
