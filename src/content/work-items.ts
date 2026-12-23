/** Server-side: projects joined with their resolved media. */
import { usableVideo } from "./media-server";
import { demoHref, publishedProjects, featuredProjects, type Project } from "./projects";
import type { WorkItem } from "@/components/work/types";

export function toWorkItem(project: Project): WorkItem {
  const video = usableVideo(project.slug);
  const parts: string[] = [];
  if (video) parts.push(video.kind === "recording" ? "Recording" : "Reconstruction video");
  if (project.demo) parts.push("Interactive demo");
  if (project.walkthrough) parts.push("Illustrated walkthrough");
  if (project.liveProductUrl) parts.push("Live product");
  return { project, video, demoHref: demoHref(project), mediaSummary: parts.join(" · ") || "Case study" };
}

export function featuredWorkItems(): WorkItem[] {
  return featuredProjects().map(toWorkItem);
}

export function allWorkItems(): WorkItem[] {
  return publishedProjects().map(toWorkItem);
}
