import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  spring,
  useVideoConfig,
} from "remotion";

interface TextSlideProps {
  text: string;
  subtitle?: string;
  delay?: number;
  duration?: number;
}

const BRAND_DARK = "#0f172a";
const BRAND_WHITE = "#f8fafc";

export const TextSlide: React.FC<TextSlideProps> = ({
  text,
  subtitle,
  delay = 0,
  duration = 60,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const relativeFrame = frame - delay * fps;

  if (relativeFrame < 0) {
    return null;
  }

  if (relativeFrame > duration * fps) {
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

  const scale = interpolate(relativeFrame, [0, fps * 0.4], [0.8, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const opacity = interpolate(relativeFrame, [0, fps * 0.3], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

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
          maxWidth: "90%",
        }}
      >
        <h1
          style={{
            fontSize: 72,
            fontWeight: 700,
            color: BRAND_WHITE,
            margin: "0 0 24px 0",
            lineHeight: 1.2,
          }}
        >
          {text}
        </h1>
        {subtitle && (
          <p
            style={{
              fontSize: 28,
              color: "#cbd5e1",
              margin: 0,
              lineHeight: 1.4,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </AbsoluteFill>
  );
};
