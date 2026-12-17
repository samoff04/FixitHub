import { Server as SocketIOServer } from "socket.io";

let io: SocketIOServer | null = null;

export function setIO(server: SocketIOServer) {
  io = server;
}

export function getIO(): SocketIOServer | null {
  return io;
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  io?.to(`user:${userId}`).emit(event, payload);
}

export function emitToConversation(conversationId: string, event: string, payload: unknown) {
  io?.to(`conversation:${conversationId}`).emit(event, payload);
}

/** Put all of a user's live sockets into / out of a conversation room. */
export function joinUserToConversation(userId: string, conversationId: string) {
  io?.in(`user:${userId}`).socketsJoin(`conversation:${conversationId}`);
}

export function removeUserFromConversation(userId: string, conversationId: string) {
  io?.in(`user:${userId}`).socketsLeave(`conversation:${conversationId}`);
}

export function emitToUsers(userIds: string[], event: string, payload: unknown) {
  if (!io) return;
  for (const id of userIds) io.to(`user:${id}`).emit(event, payload);
}
