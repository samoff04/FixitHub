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

const eventTones: Record<string, string> = {
  Hackathon: "bg-[#E4F1EC] text-[#166552] dark:bg-[#34A88A]/20 dark:text-[#6ECDB2]",
  Workshop: "bg-[#FFF1D6] text-[#B45309] dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]",
  "Project sprint": "bg-[#E3F6EC] text-[#047857] dark:bg-[#10B981]/20 dark:text-[#86EFC0]",
  Meetup: "bg-[#E0F2FE] text-[#0369A1] dark:bg-[#0EA5E9]/20 dark:text-[#7DD3FC]",
  Competition: "bg-[#FFE4E9] text-[#BE123C] dark:bg-[#F43F5E]/20 dark:text-[#FDA4AF]",
};

export function eventTone(type: string) {
  return eventTones[type] ?? "bg-ink/[0.06] text-ink-muted";
}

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
const roleTones: Record<string, { chip: string; dot: string }> = {
  frontend: { chip: "bg-[#E8F0FF] text-[#1D4ED8] dark:bg-[#2563EB]/20 dark:text-[#A8C3FF]", dot: "bg-[#2563EB]" },
  backend: { chip: "bg-[#E3F6EC] text-[#047857] dark:bg-[#10B981]/20 dark:text-[#86EFC0]", dot: "bg-[#10B981]" },
  designer: { chip: "bg-[#FDE8F1] text-[#BE185D] dark:bg-[#EC4899]/20 dark:text-[#F9A8D4]", dot: "bg-[#EC4899]" },
  ml: { chip: "bg-[#EFE8FF] text-[#6D28D9] dark:bg-[#8B5CF6]/20 dark:text-[#C4B0FF]", dot: "bg-[#8B5CF6]" },
  pm: { chip: "bg-[#FFF1D6] text-[#B45309] dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]", dot: "bg-[#F59E0B]" },
  mobile: { chip: "bg-[#FFE9DD] text-[#C2410C] dark:bg-[#F97316]/20 dark:text-[#FDBA74]", dot: "bg-[#F97316]" },
  devops: { chip: "bg-[#DFF4F8] text-[#0E7490] dark:bg-[#06B6D4]/20 dark:text-[#7DD3E8]", dot: "bg-[#06B6D4]" },
  data: { chip: "bg-[#E6F0D9] text-[#3F6212] dark:bg-[#84CC16]/20 dark:text-[#BEF264]", dot: "bg-[#84CC16]" },
};

export function roleTone(value: string) {
  return roleTones[value] ?? { chip: "bg-raised text-ink-muted", dot: "bg-ink-faint" };
}
