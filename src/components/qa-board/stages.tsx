import { BookOpen, FileCheck, FlaskConical, GitCompare, ListChecks, Rocket, Wrench, type LucideIcon } from "lucide-react";
import type { Stage } from "../../../qa-board/lib/skills";

export const STAGE_ICONS: Record<Stage, LucideIcon> = {
  analyse: GitCompare,
  plan: ListChecks,
  prepare: Wrench,
  test: FlaskConical,
  report: FileCheck,
  release: Rocket,
  learn: BookOpen,
};

export const STAGE_NAMES: Record<Stage, string> = {
  analyse: "Analyse",
  plan: "Plan",
  prepare: "Prepare",
  test: "Test",
  report: "Report",
  release: "Release",
  learn: "Learn",
};
