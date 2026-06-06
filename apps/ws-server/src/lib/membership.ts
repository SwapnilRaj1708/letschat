import { prisma } from "@letschat/db";

/** True when the user is a current (non-left) member of the chat. */
export async function isActiveMember(chatId: string, userId: string): Promise<boolean> {
  const member = await prisma.chatMember.findUnique({
    where: { chatId_userId: { chatId, userId } },
    select: { leftAt: true },
  });
  return Boolean(member && member.leftAt === null);
}
