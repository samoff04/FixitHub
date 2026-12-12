import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { getToken } from "next-auth/jwt";
import { setIO } from "./src/lib/socket-server";
import { prisma } from "./src/lib/db";

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();
const port = parseInt(process.env.PORT || "3000", 10);

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  const io = new SocketIOServer(httpServer, {
    path: "/api/socket",
    cors: { origin: process.env.NEXTAUTH_URL || "*", credentials: true },
  });

  io.use(async (socket, next) => {
    try {
      const token = await getToken({
        req: socket.request as any,
        secret: process.env.NEXTAUTH_SECRET,
      });
      if (!token?.sub) return next(new Error("Unauthorized"));
      (socket.data as any).userId = token.sub;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  // Rooms a user may subscribe to are derived from the database — never from what the client asks for.
  const isParticipant = async (userId: string, conversationId: unknown) => {
    if (typeof conversationId !== "string" || conversationId.length > 40) return false;
    const row = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      select: { id: true },
    });
    return !!row;
  };

  io.on("connection", async (socket) => {
    const userId = (socket.data as any).userId as string;
    socket.join(`user:${userId}`);

    // Auto-subscribe to every conversation the user belongs to.
    const mine = await prisma.conversationParticipant.findMany({ where: { userId }, select: { conversationId: true } }).catch(() => []);
    for (const c of mine) socket.join(`conversation:${c.conversationId}`);

    await prisma.user.update({ where: { id: userId }, data: { isOnline: true } }).catch(() => {});
    broadcastPresence(userId, true);

    socket.on("conversation:join", async (conversationId: string) => {
      if (await isParticipant(userId, conversationId)) socket.join(`conversation:${conversationId}`);
    });
    socket.on("conversation:leave", (conversationId: string) => {
      if (typeof conversationId === "string") socket.leave(`conversation:${conversationId}`);
    });

    // Typing is only relayed if the sender is actually inside that room (i.e. a verified participant).
    const relayTyping = (isTyping: boolean) => ({ conversationId }: { conversationId: string }) => {
      if (typeof conversationId !== "string" || !socket.rooms.has(`conversation:${conversationId}`)) return;
      socket.to(`conversation:${conversationId}`).emit("typing:update", { userId, conversationId, isTyping });
    };
    socket.on("typing:start", relayTyping(true));
    socket.on("typing:stop", relayTyping(false));

    socket.on("disconnect", async () => {
      const remaining = await io.in(`user:${userId}`).fetchSockets();
      if (remaining.length === 0) {
        await prisma.user.update({ where: { id: userId }, data: { isOnline: false, lastSeenAt: new Date() } }).catch(() => {});
        broadcastPresence(userId, false);
      }
    });
  });

  // Presence goes only to people who share a connection or a conversation with the user, not the whole server.
  async function broadcastPresence(userId: string, isOnline: boolean) {
    try {
      const [conns, convos] = await Promise.all([
        prisma.connection.findMany({ where: { OR: [{ userAId: userId }, { userBId: userId }] }, select: { userAId: true, userBId: true } }),
        prisma.conversationParticipant.findMany({
          where: { conversation: { participants: { some: { userId } } }, userId: { not: userId } },
          select: { userId: true },
        }),
      ]);
      const audience = new Set<string>([
        ...conns.map((c) => (c.userAId === userId ? c.userBId : c.userAId)),
        ...convos.map((c) => c.userId),
      ]);
      for (const id of audience) io.to(`user:${id}`).emit("presence:update", { userId, isOnline });
    } catch {
      /* presence is best-effort */
    }
  }

  setIO(io);

  httpServer.listen(port, () => {
    console.log(`> FixitHub ready on http://localhost:${port}`);
  });
});