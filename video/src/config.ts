// Brand colors - matching TradeFlow main app
export const COLORS = {
  PRIMARY_GREEN: "#22c55e",
  ACCENT_BLUE: "#3b82f6",
  DARK_BG: "#0f172a",
  WHITE_TEXT: "#f8fafc",
  GRAY_TEXT: "#cbd5e1",
  LIGHT_GRAY: "#94a3b8",
  SLATE_BG: "#1e293b",
  RED_ERROR: "#ef4444",
  PURPLE_SECONDARY: "#a855f7",
} as const;

// Video configuration
export const VIDEO_CONFIG = {
  FPS: 30,
  WIDTH: 1920,
  HEIGHT: 1080,
  PROMO_DURATION_SECONDS: 90,
  DEMO_DURATION_SECONDS: 210,
} as const;

// Calculate frame counts from duration
export const FRAME_COUNT = {
  PROMO: VIDEO_CONFIG.PROMO_DURATION_SECONDS * VIDEO_CONFIG.FPS,
  DEMO: VIDEO_CONFIG.DEMO_DURATION_SECONDS * VIDEO_CONFIG.FPS,
} as const;

// Spring animation presets
export const SPRING_PRESETS = {
  SMOOTH: {
    damping: 8,
    mass: 1,
    stiffness: 100,
  },
  BOUNCY: {
    damping: 6,
    mass: 1,
    stiffness: 120,
  },
  SLOW: {
    damping: 10,
    mass: 1,
    stiffness: 80,
  },
} as const;

// Timing constants (in seconds)
export const TIMINGS = {
  FADE_IN_FAST: 0.3,
  FADE_IN_NORMAL: 0.5,
  FADE_OUT_FAST: 0.3,
  FADE_OUT_NORMAL: 0.5,
  SLIDE_IN: 0.6,
  ZOOM_DURATION_SHORT: 2.5,
  ZOOM_DURATION_MEDIUM: 8,
  ZOOM_DURATION_LONG: 15,
  ZOOM_DURATION_VERY_LONG: 20,
} as const;

// Screenshot paths
export const SCREENSHOTS = {
  DASHBOARD: "screenshots/dashboard.png",
  DISPATCH: "screenshots/dispatch.png",
  ESTIMATES: "screenshots/estimates.png",
  INVOICES: "screenshots/invoices.png",
  JOBS: "screenshots/jobs.png",
  CUSTOMERS: "screenshots/customers.png",
  LEADS: "screenshots/leads.png",
  AGREEMENTS: "screenshots/agreements.png",
  COMMUNICATIONS: "screenshots/communications.png",
  PRICEBOOK: "screenshots/pricebook.png",
  REPORTS: "screenshots/reports.png",
  MOBILE_DASHBOARD: "screenshots/mobile-dashboard.png",
} as const;

// Audio paths
export const AUDIO = {
  PROMO_VOICEOVER: "audio/promo-voiceover.mp3",
  DEMO_VOICEOVER: "audio/demo-voiceover.mp3",
  BACKGROUND_MUSIC: "audio/background-music.mp3",
} as const;
