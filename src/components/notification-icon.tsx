import { Bell, CalendarDays, MessageSquare, Send, UserCheck, UserMinus, UserPlus, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = {
  CONNECTION_REQUEST: UserPlus,
  CONNECTION_ACCEPTED: UserCheck,
  TEAM_JOIN: Users,
  TEAM_REMOVED: UserMinus,
  MESSAGE: MessageSquare,
  EVENT_UPDATE: CalendarDays,
  TEAM_REQUEST: UserPlus,
  TEAM_INVITE: Send,
  TEAM_DECISION: UserCheck,
  SYSTEM: Bell,
};

export function NotificationIcon({ type, size = 16 }: { type: string; size?: number }) {
  const Icon = icons[type] ?? Bell;
  return <Icon size={size} />;
}