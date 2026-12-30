import type { CheckedInsight, Interview } from "../../core/types.ts";

export interface ReviewedInsight extends CheckedInsight {
  id: number;
  decision: "undecided" | "keep" | "drop";
}

export interface Project {
  question: string;
  interviews: Interview[];
  insights: ReviewedInsight[];
  isSample: boolean;
}

const KEY = "receipts-project";

/** Interviews are private, so the project lives in this browser and nowhere else. */
export function loadProject(): Project | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Project | null;
  } catch {
    return null;
  }
}

export function saveProject(project: Project | null) {
  try {
    if (project) localStorage.setItem(KEY, JSON.stringify(project));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is full or blocked. The project still works until the tab closes.
  }
}

export function review(insights: CheckedInsight[]): ReviewedInsight[] {
  return insights.map((insight, id) => ({ ...insight, id, decision: "undecided" }));
}
