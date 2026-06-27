import React from "react";
import {
  AbsoluteFill,
  Sequence,
  Audio,
  staticFile,
  useCurrentFrame,
  interpolate,
} from "remotion";
import { TextSlide } from "./components/TextSlide";
import { ScreenCapture } from "./components/ScreenCapture";
import { PricingChart } from "./components/PricingChart";
import { EndCard } from "./components/EndCard";

interface FullDemoProps {
  screenshotsPath?: string;
  audioPath?: string;
}

const BRAND_DARK = "#0f172a";

export const FullDemo: React.FC<FullDemoProps> = ({
  screenshotsPath = "screenshots",
  audioPath = "audio/demo-voiceover.mp3",
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: BRAND_DARK }}>
      {/* Audio track */}
      <Audio src={staticFile(audioPath)} />

      {/* [0-10s] Intro */}
      <Sequence from={0} durationInFrames={300}>
        <TextSlide
          text="TradeFlow"
          subtitle="Complete HVAC Management Platform"
          delay={0}
          duration={10}
        />
      </Sequence>

      {/* [10-25s] Dashboard */}
      <Sequence from={300} durationInFrames={450}>
        <ScreenCapture
          src={`${screenshotsPath}/dashboard.png`}
          label="Central Dashboard"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={15}
          fadeInDuration={0.5}
          fadeOutDuration={0.5}
        />
      </Sequence>

      {/* [25-45s] Dispatch Board */}
      <Sequence from={750} durationInFrames={600}>
        <ScreenCapture
          src={`${screenshotsPath}/dispatch.png`}
          label="Dispatch & Scheduling"
          zoomStart={1.0}
          zoomEnd={1.04}
          totalDuration={20}
          fadeInDuration={0.5}
          fadeOutDuration={0.5}
        />
      </Sequence>

      {/* [45-60s] Jobs */}
      <Sequence from={1350} durationInFrames={450}>
        <ScreenCapture
          src={`${screenshotsPath}/jobs.png`}
          label="Job Management"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={15}
          fadeInDuration={0.5}
          fadeOutDuration={0.5}
        />
      </Sequence>

      {/* [60-75s] Customers */}
      <Sequence from={1800} durationInFrames={450}>
        <ScreenCapture
          src={`${screenshotsPath}/customers.png`}
          label="Customer Management"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={15}
          fadeInDuration={0.5}
          fadeOutDuration={0.5}
        />
      </Sequence>

      {/* [75-95s] Estimates */}
      <Sequence from={2250} durationInFrames={600}>
        <ScreenCapture
          src={`${screenshotsPath}/estimates.png`}
          label="Online Estimates"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={20}
          fadeInDuration={0.5}
          fadeOutDuration={0.5}
        />
      </Sequence>

      {/* [95-110s] Invoices */}
      <Sequence from={2850} durationInFrames={450}>
        <ScreenCapture
          src={`${screenshotsPath}/invoices.png`}
          label="Professional Invoicing"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={15}
          fadeInDuration={0.5}
          fadeOutDuration={0.5}
        />
      </Sequence>

      {/* [110-125s] Leads */}
      <Sequence from={3300} durationInFrames={450}>
        <ScreenCapture
          src={`${screenshotsPath}/leads.png`}
          label="Lead Pipeline"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={15}
          fadeInDuration={0.5}
          fadeOutDuration={0.5}
        />
      </Sequence>

      {/* [125-135s] Agreements */}
      <Sequence from={3750} durationInFrames={300}>
        <ScreenCapture
          src={`${screenshotsPath}/agreements.png`}
          label="Maintenance Agreements"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={10}
          fadeInDuration={0.4}
          fadeOutDuration={0.4}
        />
      </Sequence>

      {/* [135-145s] Communications */}
      <Sequence from={4050} durationInFrames={300}>
        <ScreenCapture
          src={`${screenshotsPath}/communications.png`}
          label="Customer Communications"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={10}
          fadeInDuration={0.4}
          fadeOutDuration={0.4}
        />
      </Sequence>

      {/* [145-155s] PriceBook */}
      <Sequence from={4350} durationInFrames={300}>
        <ScreenCapture
          src={`${screenshotsPath}/pricebook.png`}
          label="Service Catalog"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={10}
          fadeInDuration={0.4}
          fadeOutDuration={0.4}
        />
      </Sequence>

      {/* [155-175s] Reports */}
      <Sequence from={4650} durationInFrames={600}>
        <ScreenCapture
          src={`${screenshotsPath}/reports.png`}
          label="Analytics & Reports"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={20}
          fadeInDuration={0.5}
          fadeOutDuration={0.5}
        />
      </Sequence>

      {/* [175-190s] Mobile */}
      <Sequence from={5250} durationInFrames={450}>
        <ScreenCapture
          src={`${screenshotsPath}/mobile-dashboard.png`}
          label="Mobile Ready"
          zoomStart={1.0}
          zoomEnd={1.03}
          totalDuration={15}
          fadeInDuration={0.5}
          fadeOutDuration={0.5}
        />
      </Sequence>

      {/* [190-200s] Pricing Comparison */}
      <Sequence from={5700} durationInFrames={300}>
        <PricingChart startFrame={0} duration={10} />
      </Sequence>

      {/* [200-210s] End Card */}
      <Sequence from={6000} durationInFrames={300}>
        <EndCard startFrame={0} duration={10} />
      </Sequence>
    </AbsoluteFill>
  );
};
