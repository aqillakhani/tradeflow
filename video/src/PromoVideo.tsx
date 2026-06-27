import React from "react";
import {
  AbsoluteFill,
  Sequence,
  Audio,
  staticFile,
  useCurrentFrame,
  interpolate,
  spring,
  useVideoConfig,
} from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { TextSlide } from "./components/TextSlide";
import { ScreenCapture } from "./components/ScreenCapture";
import { PricingChart } from "./components/PricingChart";
import { EndCard } from "./components/EndCard";

interface PromoVideoProps {
  screenshotsPath?: string;
  audioPath?: string;
}

const BRAND_DARK = "#0f172a";
const BRAND_WHITE = "#f8fafc";
const FPS = 30;
const CF = 15; // crossfade frames (0.5s)

const PainPointCard: React.FC<{
  title: string;
  iconText: string;
  delay: number;
}> = ({ title, iconText, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const delayFrames = delay * fps;
  const relativeFrame = Math.max(0, frame - delayFrames);

  const springVal = spring({
    frame: relativeFrame,
    fps,
    config: { damping: 12, mass: 0.8, stiffness: 100 },
  });

  const translateY = interpolate(springVal, [0, 1], [60, 0]);
  const opacity = interpolate(springVal, [0, 1], [0, 1]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 16,
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      <div
        style={{
          width: 80,
          height: 80,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #ef4444, #dc2626)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          fontSize: 14,
          fontWeight: 700,
          color: "#fff",
          boxShadow: "0 8px 24px rgba(239,68,68,0.3)",
        }}
      >
        {iconText}
      </div>
      <p
        style={{
          fontSize: 22,
          fontWeight: 600,
          color: BRAND_WHITE,
          margin: 0,
          textAlign: "center",
        }}
      >
        {title}
      </p>
    </div>
  );
};

const SolutionIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const springVal = spring({
    frame,
    fps,
    config: { damping: 12, mass: 1, stiffness: 80 },
  });

  const scale = interpolate(springVal, [0, 1], [0.85, 1]);
  const opacity = interpolate(springVal, [0, 1], [0, 1]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BRAND_DARK,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div style={{ textAlign: "center", opacity, transform: `scale(${scale})` }}>
        <h2
          style={{
            fontSize: 64,
            fontWeight: 700,
            color: BRAND_WHITE,
            margin: 0,
            lineHeight: 1.2,
          }}
        >
          One dashboard.
          <br />
          <span style={{ color: "#22c55e" }}>Everything you need.</span>
        </h2>
      </div>
    </AbsoluteFill>
  );
};

const PainPointsScene: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: BRAND_DARK,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 60,
        padding: "0 120px",
      }}
    >
      <PainPointCard title="Missed Callbacks" iconText="!" delay={0.2} />
      <PainPointCard title="Double-Booked" iconText="!!" delay={0.8} />
      <PainPointCard title="Forgotten Invoices" iconText="$" delay={1.4} />
      <PainPointCard title="Money Lost" iconText="X" delay={2.0} />
    </AbsoluteFill>
  );
};

export const PromoVideo: React.FC<PromoVideoProps> = ({
  screenshotsPath = "screenshots",
  audioPath = "audio/promo-voiceover-timed.mp3",
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND_DARK }}>
      {/* Timed voiceover audio */}
      <Audio src={staticFile(audioPath)} />

      {/* Smooth transitions between all scenes */}
      <TransitionSeries>
        {/* [0-7s] Hook text */}
        <TransitionSeries.Sequence durationInFrames={7 * FPS}>
          <TextSlide
            text="You're running a $500K business on sticky notes and spreadsheets."
            delay={0}
            duration={7}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [7-18s] Pain Points */}
        <TransitionSeries.Sequence durationInFrames={11 * FPS}>
          <PainPointsScene />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [18-23s] Solution Intro */}
        <TransitionSeries.Sequence durationInFrames={5 * FPS}>
          <SolutionIntro />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [23-31s] Dashboard */}
        <TransitionSeries.Sequence durationInFrames={8 * FPS}>
          <ScreenCapture
            src={`${screenshotsPath}/dashboard.png`}
            label="Central Dashboard"
            zoomStart={1.0}
            zoomEnd={1.04}
            totalDuration={8}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [31-39s] Dispatch Board */}
        <TransitionSeries.Sequence durationInFrames={8 * FPS}>
          <ScreenCapture
            src={`${screenshotsPath}/dispatch.png`}
            label="Drag & Drop Scheduling"
            zoomStart={1.0}
            zoomEnd={1.05}
            totalDuration={8}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [39-47s] Estimates */}
        <TransitionSeries.Sequence durationInFrames={8 * FPS}>
          <ScreenCapture
            src={`${screenshotsPath}/estimate-detail.png`}
            label="Good-Better-Best Estimates"
            zoomStart={1.0}
            zoomEnd={1.05}
            totalDuration={8}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [47-52s] Invoices */}
        <TransitionSeries.Sequence durationInFrames={5 * FPS}>
          <ScreenCapture
            src={`${screenshotsPath}/invoices.png`}
            label="One-Click Invoicing"
            zoomStart={1.0}
            zoomEnd={1.03}
            totalDuration={5}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [52-56s] Leads */}
        <TransitionSeries.Sequence durationInFrames={4 * FPS}>
          <ScreenCapture
            src={`${screenshotsPath}/leads.png`}
            label="Lead Pipeline"
            zoomStart={1.0}
            zoomEnd={1.03}
            totalDuration={4}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [56-60s] Reports */}
        <TransitionSeries.Sequence durationInFrames={4 * FPS}>
          <ScreenCapture
            src={`${screenshotsPath}/reports.png`}
            label="Revenue Analytics"
            zoomStart={1.0}
            zoomEnd={1.03}
            totalDuration={4}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [60-64s] Communications */}
        <TransitionSeries.Sequence durationInFrames={4 * FPS}>
          <ScreenCapture
            src={`${screenshotsPath}/communications.png`}
            label="Built-In Messaging"
            zoomStart={1.0}
            zoomEnd={1.03}
            totalDuration={4}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [64-68s] Mobile */}
        <TransitionSeries.Sequence durationInFrames={4 * FPS}>
          <ScreenCapture
            src={`${screenshotsPath}/mobile-dashboard.png`}
            label="Mobile Ready"
            zoomStart={1.0}
            zoomEnd={1.03}
            totalDuration={4}
          />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [68-80s] Pricing Comparison */}
        <TransitionSeries.Sequence durationInFrames={12 * FPS}>
          <PricingChart startFrame={0} duration={12} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: CF })}
        />

        {/* [80-90s] End Card */}
        <TransitionSeries.Sequence durationInFrames={10 * FPS}>
          <EndCard startFrame={0} duration={10} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
