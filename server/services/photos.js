import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../db.js";

const creditsFile = path.join(ROOT, "server", "seed", "photo-credits.json");
let cache = null;

/** Built-in photo library (Wikimedia Commons) with author and licence for each image. */
export function photoCredits() {
  if (!cache) cache = JSON.parse(fs.readFileSync(creditsFile, "utf8"));
  return cache;
}

export const UPLOAD_DIR = path.join(ROOT, "server", "uploads");
