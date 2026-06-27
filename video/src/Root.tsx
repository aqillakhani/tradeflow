import React from "react";
import { Composition, calculateMetadata } from "remotion";
import { PromoVideo } from "./PromoVideo";
import { FullDemo } from "./FullDemo";

const FPS = 30;
const WIDTH = 1920;
const HEIGHT = 1080;

// Promo video: 90 seconds = 2700 frames
const PROMO_DURATION = 90;
const PROMO_FRAMES = PROMO_DURATION * FPS;

// Full demo: 210 seconds = 6300 frames
const FULL_DEMO_DURATION = 210;
const FULL_DEMO_FRAMES = FULL_DEMO_DURATION * FPS;

export interface VideoProps {
  screenshotsPath?: string;
  audioPath?: string;
}

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="PromoVideo"
        component={PromoVideo}
        durationInFrames={PROMO_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{
          screenshotsPath: "screenshots",
          audioPath: "audio/promo-voiceover.mp3",
        }}
      />

      <Composition
        id="FullDemo"
        component={FullDemo}
        durationInFrames={FULL_DEMO_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{
          screenshotsPath: "screenshots",
          audioPath: "audio/demo-voiceover.mp3",
        }}
      />
    </>
  );
};
