import { execSync } from "child_process";
import path from "path";

export default function globalSetup() {
  console.log("\n[global-setup] Running test data cleanup...");
  try {
    execSync(`npx tsx ${path.join(__dirname, "cleanup.ts")}`, {
      cwd: path.join(__dirname, ".."),
      stdio: "inherit",
      timeout: 30000,
    });
  } catch (e) {
    console.error("[global-setup] Cleanup failed (non-fatal):", (e as Error).message);
  }
}
