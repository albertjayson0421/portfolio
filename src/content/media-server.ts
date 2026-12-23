/**
 * Server-only (runs at build time): resolves a project's video entry against
 * the files actually present in public/. A missing required file means "no
 * video", so a play control is never rendered without a usable asset.
 * Optional assets that are missing are dropped individually.
 */
import fs from "node:fs";
import path from "node:path";
import { videoEntry, type VideoEntry } from "./projects";

const PUBLIC_DIR = path.join(process.cwd(), "public");

function exists(publicPath: string | undefined): publicPath is string {
  if (!publicPath || !publicPath.startsWith("/")) return false;
  const file = path.join(PUBLIC_DIR, publicPath);
  try {
    return fs.statSync(file).size > 0;
  } catch {
    return false;
  }
}

export function usableVideo(slug: string): VideoEntry | null {
  const entry = videoEntry(slug);
  if (!entry) return null;
  if (!exists(entry.poster) || !exists(entry.full.mp4)) return null;
  return {
    ...entry,
    posterWebp: exists(entry.posterWebp) ? entry.posterWebp : undefined,
    full: { mp4: entry.full.mp4, webm: exists(entry.full.webm) ? entry.full.webm : undefined },
    preview:
      entry.preview && exists(entry.preview.mp4)
        ? {
            mp4: entry.preview.mp4,
            webm: exists(entry.preview.webm) ? entry.preview.webm : undefined,
            durationSec: entry.preview.durationSec,
          }
        : undefined,
    descriptions: exists(entry.descriptions) ? entry.descriptions : undefined,
    chaptersVtt: exists(entry.chaptersVtt) ? entry.chaptersVtt : undefined,
    captions: exists(entry.captions) ? entry.captions : undefined,
  };
}
