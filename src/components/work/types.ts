import type { Project, VideoEntry } from "@/content/projects";

/** A project plus its resolved media, prepared on the server. */
export interface WorkItem {
  project: Project;
  video: VideoEntry | null;
  demoHref: string | null;
  /** e.g. "Reconstruction video · Demo" */
  mediaSummary: string;
}
