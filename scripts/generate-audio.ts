import * as fs from "fs";
import * as path from "path";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

// Configuration
const API_KEY = process.env.FISH_AUDIO_API_KEY ?? "";
if (!API_KEY) {
  throw new Error("FISH_AUDIO_API_KEY is not set. Add it to your environment before running this script.");
}
const VOICE_ID = process.env.FISH_AUDIO_VOICE_ID ?? "";
const MODEL = "s1";
const FORMAT = "mp3";
const API_ENDPOINT = "https://api.fish.audio/v1/tts";

// Audio output directory
const AUDIO_DIR = path.join(__dirname, "../public/audio");

// Ensure audio directory exists
if (!fs.existsSync(AUDIO_DIR)) {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
}

// Define audio files to generate
interface AudioFile {
  filename: string;
  text: string;
}

const audioFiles: AudioFile[] = [
  {
    filename: "promo-voiceover.mp3",
    text: `You're running a half-million dollar HVAC business on sticky notes and spreadsheets.

Missed callbacks. Double-booked techs. Invoices you forgot to send. You're leaving money on the table every single day.

TradeFlow replaces your spreadsheets, sticky notes, and five different apps with one clean dashboard.

Drag jobs onto your dispatch board. Your techs get notified instantly.

Send a Good Better Best estimate. Customers sign right from their phone.

Invoice automatically. Get paid online. Done.

Lead pipeline. Maintenance agreements. Customer communications. Reporting. Everything a contractor needs.

Modern. Mobile-ready. And starting at just ten dollars per user per month. That's eighty percent less than ServiceTitan, and seventy percent less than Jobber.

Stop running your business on paper. Start your free trial today. No credit card required.`,
  },
  {
    filename: "demo-voiceover.mp3",
    text: `Welcome to TradeFlow, the modern platform for home service contractors.

Let's start with your dashboard. At a glance, you see your total customers, team members, active jobs, and revenue for the month. Quick actions let you jump to any part of the system.

The dispatch board is where the magic happens. Your technicians appear as rows on the timeline. Jobs are color-coded by status. Blue for scheduled, orange for en route, amber for in progress, green for completed. Drag unassigned jobs from the queue directly onto a technician's schedule. They get notified instantly.

Your job list shows every job in the system with status badges and priority levels. Click any job to see the full detail page with line items, technician notes, time entries, and equipment information.

Customer profiles store everything: contact info, address, equipment history, and tags. When a customer calls, you have their entire history at your fingertips.

Estimates are where TradeFlow really shines. Create a Good Better Best estimate with three pricing tiers. Your customer receives a clean, professional page where they can compare options and sign digitally right from their phone.

Once the work is done, generate an invoice with one click. Customers pay online with their credit card. No more chasing checks.

Track every lead from first contact to closed deal with the Kanban pipeline. Drag leads between stages as they progress. See estimated values and follow-up dates at a glance.

Maintenance agreements keep your recurring revenue on track. Set up plans with visit schedules, billing frequencies, and included benefits. The system tracks visits used versus included automatically.

Every customer interaction is logged. SMS messages, emails, phone calls, and internal notes all in one timeline. Use message templates for consistent communication.

Your price book keeps all your services, materials, and labor rates organized. Standard pricing means consistent estimates and invoices across your team.

The reports dashboard gives you the big picture. Revenue trends over time. Job metrics by status and type. Lead source ROI shows which marketing channels are actually converting. Invoice aging helps you stay on top of collections.

TradeFlow is fully mobile responsive. Every page adapts beautifully to phone screens. Your technicians can access everything they need in the field.

And the best part? All of this starts at just ten dollars per user per month. That's sixty to eighty percent less than ServiceTitan, Jobber, or Housecall Pro. Same features. Fraction of the price.

Start your free trial today at tradeflow dot app. No credit card required.`,
  },
];

/**
 * Generate audio using Fish Audio TTS API
 */
async function generateAudio(text: string, outputPath: string): Promise<void> {
  const request = {
    text,
    reference_id: VOICE_ID,
    format: FORMAT,
    mp3_bitrate: 192,
    latency: "normal",
    streaming: false,
  };

  try {
    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `API Error ${response.status}: ${errorText || response.statusText}`
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    fs.writeFileSync(outputPath, buffer);

    const fileSizeKB = (buffer.length / 1024).toFixed(2);
    console.log(
      `✓ Generated ${path.basename(outputPath)} (${fileSizeKB} KB)`
    );
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : String(error);
    throw new Error(
      `Failed to generate audio for ${path.basename(outputPath)}: ${errorMessage}`
    );
  }
}

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Main entry point
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const forceRegenerate = args.includes("--force");

  console.log("Fish Audio TTS Generator");
  console.log("========================\n");

  let allSkipped = true;

  for (let i = 0; i < audioFiles.length; i++) {
    const { filename, text } = audioFiles[i];
    const outputPath = path.join(AUDIO_DIR, filename);

    // Check if file exists and skip unless --force flag is set
    if (fs.existsSync(outputPath) && !forceRegenerate) {
      const fileSizeKB = (fs.statSync(outputPath).size / 1024).toFixed(2);
      console.log(`⊘ Skipped ${filename} (already exists, ${fileSizeKB} KB)`);
      console.log(`  Use --force flag to regenerate`);
      continue;
    }

    allSkipped = false;

    // Show progress
    console.log(`Generating ${filename}...`);

    try {
      await generateAudio(text, outputPath);
    } catch (error) {
      console.error(`✗ ${error}`);
      process.exit(1);
    }

    // Add 2-second delay between API calls to avoid rate limiting
    if (i < audioFiles.length - 1) {
      await sleep(2000);
    }
  }

  if (allSkipped) {
    console.log("\nAll audio files already exist.");
    console.log('Run with --force flag to regenerate: npx tsx scripts/generate-audio.ts --force');
  } else {
    console.log("\nAudio generation complete!");
    console.log(`Files saved to: ${AUDIO_DIR}`);
  }
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
