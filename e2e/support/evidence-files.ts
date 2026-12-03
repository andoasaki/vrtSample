import path from "node:path";

export const EVIDENCE_ROOT = path.resolve(process.cwd(), "evidence");
export const RAW_DIR = path.join(EVIDENCE_ROOT, ".raw");
export const SCREENSHOT_DIR = path.join(EVIDENCE_ROOT, "screenshots");

export type EvidenceStatus =
  | "passed"
  | "failed"
  | "timedOut"
  | "skipped"
  | "interrupted";

export interface EvidenceStep {
  no: number;
  title: string;
  expected: string;
  status: "passed" | "failed";
  timestamp: string;
  screenshot: string | null;
  error?: string;
}

export interface EvidenceCase {
  id: string;
  title: string;
  file: string;
  line: number;
  project: string;
  status: EvidenceStatus;
  startedAt: string;
  durationMs: number;
  retry: number;
  browser: string;
  userAgent: string;
  errors: string[];
  steps: EvidenceStep[];
}
