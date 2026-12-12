import { prisma } from "./db";
import { emitToUser } from "./socket-server";
import type { NotificationType } from "@prisma/client";

export async function createNotification(params: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
}) {
  // Respect the recipient's in-app notification preference.
  const settings = await prisma.userSettings.findUnique({
    where: { userId: params.userId },
    select: { pushNotifications: true },
  });
  if (settings && !settings.pushNotifications) return null;

  const notification = await prisma.notification.create({ data: params });
  emitToUser(params.userId, "notification:new", notification);
  return notification;
}