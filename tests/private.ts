import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Any Philippine mobile number in its usual written forms. The guard never
 * spells out the real number, so publishing the tests cannot publish it.
 */
export const PH_MOBILE = /(?:\+\s?63\)?|\b0)[\s.-]?9\d{2}[\s.-]?\d{3}[\s.-]?\d{4}\b/;

/**
 * Strings that must never be published (for example parts of the private
 * street address). They are kept out of the repository: when the git-ignored
 * `tests/private-markers.local.json` (a JSON array of strings) exists, the
 * tests check for them; without it only the generic checks run.
 */
export function privateMarkers(): string[] {
  const file = path.resolve(process.cwd(), "tests", "private-markers.local.json");
  if (!existsSync(file)) return [];
  const list: unknown = JSON.parse(readFileSync(file, "utf8"));
  return Array.isArray(list) ? list.filter((s): s is string => typeof s === "string" && s.trim().length > 0) : [];
}
