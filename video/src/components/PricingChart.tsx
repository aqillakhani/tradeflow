import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  spring,
  useVideoConfig,
} from "remotion";

interface PricingRow {
  name: string;
  price: string;
  color: string;
  maxWidth: number;
  delay: number;
}

const BRAND_DARK = "#0f172a";
const BRAND_WHITE = "#f8fafc";

const PRICING_DATA: PricingRow[] = [
  {
    name: "TradeFlow",
    price: "$10/user/mo",
    color: "#22c55e",
    maxWidth: 0.15,
    delay: 0,
  },
  {
    name: "Jobber",
    price: "$39-349/mo",
    color: "#3b82f6",
    maxWidth: 0.4,
    delay: 0.3,
  },
  {
    name: "Housecall Pro",
    price: "$59-299/mo",
    color: "#a855f7",
    maxWidth: 0.55,
    delay: 0.6,
  },
  {
    name: "ServiceTitan",
    price: "$245-398/mo",
    color: "#ef4444",
    maxWidth: 1.0,
    delay: 0.9,
  },
];

interface PricingChartProps {
  startFrame?: number;
  duration?: number;
}

export const PricingChart: React.FC<PricingChartProps> = ({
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

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BRAND_DARK,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "60px 80px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 1200,
        }}
      >
        <h2
          style={{
            fontSize: 48,
            fontWeight: 700,
            color: BRAND_WHITE,
            marginBottom: 60,
            textAlign: "center",
          }}
        >
          Pricing Comparison
        </h2>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 30,
          }}
        >
          {PRICING_DATA.map((item) => {
            const itemDelayFrames = item.delay * fps;
            const itemStartFrame = itemDelayFrames;
            const itemFrame = Math.max(0, relativeFrame - itemStartFrame);
            const itemDuration = 0.8 * fps;

            const springValue = spring({
              frame: itemFrame,
              fps,
              config: {
                damping: 7,
                mass: 1,
                stiffness: 80,
              },
            });

            const width = interpolate(
              itemFrame,
              [0, itemDuration],
              [0, item.maxWidth * 100],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }
            );

            const opacity = interpolate(
              itemFrame,
              [0, itemDuration * 0.5],
              [0, 1],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }
            );

            return (
              <div
                key={item.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  opacity,
                }}
              >
                <div
                  style={{
                    minWidth: 180,
                    fontSize: 18,
                    fontWeight: 600,
                    color: BRAND_WHITE,
                  }}
                >
                  {item.name}
                </div>

                <div
                  style={{
                    flex: 1,
                    height: 40,
                    backgroundColor: "#1e293b",
                    borderRadius: 8,
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${width}%`,
                      backgroundColor: item.color,
                      borderRadius: 8,
                      transition: "width 0.1s ease-out",
                    }}
                  />
                </div>

                <div
                  style={{
                    minWidth: 140,
                    textAlign: "right",
                    fontSize: 16,
                    fontWeight: 600,
                    color: item.color,
                  }}
                >
                  {item.price}
                </div>
              </div>
            );
          })}
        </div>

        <p
          style={{
            textAlign: "center",
            fontSize: 24,
            color: "#cbd5e1",
            marginTop: 60,
            fontWeight: 500,
          }}
        >
          Same features. Fraction of the price.
        </p>
      </div>
    </AbsoluteFill>
  );
};
