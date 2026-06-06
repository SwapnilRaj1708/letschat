import { Prisma } from "@letschat/db";
import { searchMessagesSchema } from "@letschat/validations";
import { protectedProcedure } from "../middleware";
import { createTRPCRouter } from "../trpc";

interface SearchRow {
  id: string;
  chatId: string;
  content: string | null;
  createdAt: Date;
  senderId: string;
  senderName: string;
  chatName: string | null;
  chatType: string;
}

export const searchRouter = createTRPCRouter({
  /**
   * Global full-text message search using the PostgreSQL `tsvector` GIN index
   * (scoped to the caller's chats). Raw SQL is required because the search
   * vector is an Unsupported Prisma column.
   */
  messages: protectedProcedure.input(searchMessagesSchema).query(async ({ ctx, input }) => {
    const term = input.query.trim();
    const chatFilter = input.chatId ? Prisma.sql`AND m."chatId" = ${input.chatId}` : Prisma.empty;

    const rows = await ctx.prisma.$queryRaw<SearchRow[]>(Prisma.sql`
      SELECT m.id, m."chatId", m.content, m."createdAt", m."senderId",
             u.name AS "senderName",
             c.name AS "chatName", c.type::text AS "chatType"
      FROM "Message" m
      JOIN "ChatMember" cm ON cm."chatId" = m."chatId"
        AND cm."userId" = ${ctx.session.user.id}
        AND cm."leftAt" IS NULL
      JOIN "User" u ON u.id = m."senderId"
      JOIN "Chat" c ON c.id = m."chatId"
      WHERE m."searchVector" @@ plainto_tsquery('english', ${term})
        AND m."deletedForAll" = false
        ${chatFilter}
      ORDER BY ts_rank(m."searchVector", plainto_tsquery('english', ${term})) DESC
      LIMIT ${input.limit}
    `);

    return rows.map((row) => ({
      messageId: row.id,
      chatId: row.chatId,
      content: row.content,
      createdAt: row.createdAt.toISOString(),
      senderId: row.senderId,
      senderName: row.senderName,
      chatName: row.chatName,
      chatType: row.chatType,
    }));
  }),
});
