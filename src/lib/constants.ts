export const ROLE_OPTIONS = [
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "designer", label: "Design" },
  { value: "pm", label: "Product" },
  { value: "ml", label: "ML / AI" },
  { value: "mobile", label: "Mobile" },
  { value: "devops", label: "DevOps" },
  { value: "data", label: "Data" },
];

export const GOAL_OPTIONS = [
  { value: "hackathon", label: "Hackathons" },
  { value: "startup", label: "Startup" },
  { value: "research", label: "Research" },
  { value: "portfolio", label: "Portfolio" },
  { value: "open-source", label: "Open source" },
];

export const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const AVAILABILITY_OPTIONS = [
  { value: "weekday-eve", label: "Weekday evenings" },
  { value: "weekends", label: "Weekends" },
  { value: "full-time", label: "Full-time during events" },
  { value: "flexible", label: "Flexible" },
];

export const ROLE_VALUES = ROLE_OPTIONS.map((r) => r.value);
export const GOAL_VALUES = GOAL_OPTIONS.map((g) => g.value);
export const AVAILABILITY_VALUES = AVAILABILITY_OPTIONS.map((a) => a.value);

export const EVENT_TYPES = ["Hackathon", "Workshop", "Project sprint", "Meetup", "Competition"];

export const REPORT_REASONS = [
  "Spam or scam",
  "Harassment or abuse",
  "Fake profile",
  "Inappropriate content",
  "Other",
];

const roleMap: Record<string, string> = Object.fromEntries(ROLE_OPTIONS.map((r) => [r.value, r.label]));
const goalMap: Record<string, string> = Object.fromEntries(GOAL_OPTIONS.map((g) => [g.value, g.label]));

export function roleLabel(value: string) {
  return roleMap[value] ?? value;
}

export function availabilityLabel(value: string) {
  return AVAILABILITY_OPTIONS.find((a) => a.value === value)?.label ?? value;
}

export function goalLabel(value: string) {
  return goalMap[value] ?? value;
}

export function matchLabel(score: number): { label: string; tone: "success" | "brand" | "neutral" } | null {
  if (score >= 65) return { label: "Strong fit", tone: "success" };
  if (score >= 40) return { label: "Good fit", tone: "brand" };
  if (score > 0) return { label: "Some overlap", tone: "neutral" };
  return null;
}