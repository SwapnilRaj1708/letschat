/**
 * Database seed — creates realistic demo data:
 *   - 3 users (password: "password123")
 *   - 1 direct chat (Alice <-> Bob) with multi-day history + unread messages
 *   - 1 group chat (Alice, Bob, Carol) with a few messages
 *
 * Run with `pnpm db:seed` (after `pnpm db:push`).
 */
import { DeliveryStatus, MemberRole, MessageType, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

function daysAgo(days: number, hour = 9, minute = 0): Date {
  const d = new Date(Date.now() - days * DAY);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function preview(content: string): string {
  return content.length > 60 ? `${content.slice(0, 57)}...` : content;
}

async function clearDatabase(): Promise<void> {
  // Order matters: delete children before parents.
  await prisma.reaction.deleteMany();
  await prisma.messageStatus.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.chatMember.deleteMany();
  await prisma.chat.deleteMany();
  await prisma.pushSubscription.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();
}

async function main(): Promise<void> {
  console.info("🌱 Seeding database...");
  await clearDatabase();

  const passwordHash = await bcrypt.hash("password123", 12);

  const [alice, bob, carol] = await Promise.all([
    prisma.user.create({
      data: {
        email: "alice@letschat.dev",
        name: "Alice Johnson",
        username: "alice",
        passwordHash,
        about: "Designing the future, one pixel at a time.",
        avatarUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=Alice",
        lastSeenAt: daysAgo(0, 14, 30),
      },
    }),
    prisma.user.create({
      data: {
        email: "bob@letschat.dev",
        name: "Bob Martinez",
        username: "bob",
        passwordHash,
        about: "Backend engineer. Coffee enthusiast.",
        avatarUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=Bob",
        lastSeenAt: daysAgo(0, 13, 5),
      },
    }),
    prisma.user.create({
      data: {
        email: "carol@letschat.dev",
        name: "Carol Williams",
        username: "carol",
        passwordHash,
        about: "Always exploring.",
        avatarUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=Carol",
        lastSeenAt: daysAgo(1, 18, 0),
      },
    }),
  ]);

  console.info(`  • Created users: ${alice.name}, ${bob.name}, ${carol.name}`);

  // ── Direct chat: Alice <-> Bob ────────────────────────────────────────────
  const directChat = await prisma.chat.create({
    data: {
      type: "DIRECT",
      members: {
        create: [
          { userId: alice.id, role: MemberRole.MEMBER },
          { userId: bob.id, role: MemberRole.MEMBER },
        ],
      },
    },
  });

  type Seed = { from: string; text: string; at: Date };
  const directScript: Seed[] = [
    {
      from: alice.id,
      text: "Hey Bob! Did you get a chance to look at the PR?",
      at: daysAgo(2, 9, 12),
    },
    { from: bob.id, text: "Morning! Yeah, reviewing it now.", at: daysAgo(2, 9, 15) },
    { from: bob.id, text: "The cursor-based pagination looks solid 👌", at: daysAgo(2, 9, 16) },
    {
      from: alice.id,
      text: "Awesome, thanks. I was worried about the edge case with new messages arriving mid-scroll.",
      at: daysAgo(2, 9, 18),
    },
    {
      from: bob.id,
      text: "That's exactly why offset pagination breaks. Cursor is the right call.",
      at: daysAgo(2, 9, 20),
    },
    {
      from: alice.id,
      text: "Should we deploy the ws-server to Railway today?",
      at: daysAgo(1, 11, 2),
    },
    {
      from: bob.id,
      text: "Let's do it after lunch. I want to test reconnection first.",
      at: daysAgo(1, 11, 5),
    },
    { from: alice.id, text: "Perfect. I'll prep the Redis presence keys.", at: daysAgo(1, 11, 6) },
    { from: bob.id, text: "Did the typing indicator land?", at: daysAgo(0, 12, 58) },
    {
      from: alice.id,
      text: "Yep! Throttled to once per 3s, auto-stops after 5s of no input.",
      at: daysAgo(0, 13, 0),
    },
    { from: alice.id, text: "Check it out when you're free 🚀", at: daysAgo(0, 13, 1) },
  ];

  let lastDirectMessageId: string | null = null;
  let lastDirectAt: Date | null = null;
  let lastDirectPreview: string | null = null;

  for (const entry of directScript) {
    const recipientId = entry.from === alice.id ? bob.id : alice.id;
    // Bob hasn't opened the chat since Alice's last two messages → unread.
    const isUnreadForBob =
      recipientId === bob.id && entry.at.getTime() > daysAgo(0, 12, 59).getTime();

    const message = await prisma.message.create({
      data: {
        chatId: directChat.id,
        senderId: entry.from,
        type: MessageType.TEXT,
        content: entry.text,
        createdAt: entry.at,
        statuses: {
          create: {
            userId: recipientId,
            status: isUnreadForBob ? DeliveryStatus.DELIVERED : DeliveryStatus.READ,
            deliveredAt: new Date(entry.at.getTime() + MINUTE),
            readAt: isUnreadForBob ? null : new Date(entry.at.getTime() + 2 * MINUTE),
          },
        },
      },
    });
    lastDirectMessageId = message.id;
    lastDirectAt = entry.at;
    lastDirectPreview = preview(entry.text);
  }

  await prisma.chat.update({
    where: { id: directChat.id },
    data: {
      lastMessageId: lastDirectMessageId,
      lastMessageAt: lastDirectAt,
      lastMessagePreview: lastDirectPreview,
    },
  });

  // Alice has read everything; Bob has 2 unread.
  await prisma.chatMember.update({
    where: { chatId_userId: { chatId: directChat.id, userId: alice.id } },
    data: { unreadCount: 0, lastReadAt: daysAgo(0, 13, 2), lastReadMsgId: lastDirectMessageId },
  });
  await prisma.chatMember.update({
    where: { chatId_userId: { chatId: directChat.id, userId: bob.id } },
    data: { unreadCount: 2, lastReadAt: daysAgo(0, 12, 59) },
  });

  console.info("  • Created direct chat (Alice <-> Bob) with 11 messages");

  // ── Group chat: Alice, Bob, Carol ─────────────────────────────────────────
  const groupChat = await prisma.chat.create({
    data: {
      type: "GROUP",
      name: "Weekend Trip 🏔️",
      description: "Planning the mountain getaway",
      avatarUrl: "https://api.dicebear.com/9.x/shapes/svg?seed=WeekendTrip",
      members: {
        create: [
          { userId: alice.id, role: MemberRole.OWNER },
          { userId: bob.id, role: MemberRole.MEMBER },
          { userId: carol.id, role: MemberRole.ADMIN },
        ],
      },
    },
  });

  const groupScript: Seed[] = [
    { from: carol.id, text: "Who's in for the cabin this weekend?", at: daysAgo(3, 19, 0) },
    { from: alice.id, text: "Me! I'll book it.", at: daysAgo(3, 19, 4) },
    { from: bob.id, text: "Count me in. I'll drive 🚗", at: daysAgo(3, 19, 10) },
    {
      from: carol.id,
      text: "Amazing. I'll handle snacks and the playlist 🎶",
      at: daysAgo(3, 19, 12),
    },
    { from: alice.id, text: "Booked! Check-in is 3pm Saturday.", at: daysAgo(2, 8, 30) },
  ];

  let lastGroupMessageId: string | null = null;
  let lastGroupAt: Date | null = null;
  let lastGroupPreview: string | null = null;

  for (const entry of groupScript) {
    const recipients = [alice.id, bob.id, carol.id].filter((id) => id !== entry.from);
    const message = await prisma.message.create({
      data: {
        chatId: groupChat.id,
        senderId: entry.from,
        type: MessageType.TEXT,
        content: entry.text,
        createdAt: entry.at,
        statuses: {
          create: recipients.map((userId) => ({
            userId,
            status: DeliveryStatus.READ,
            deliveredAt: new Date(entry.at.getTime() + MINUTE),
            readAt: new Date(entry.at.getTime() + 5 * MINUTE),
          })),
        },
      },
    });
    lastGroupMessageId = message.id;
    lastGroupAt = entry.at;
    lastGroupPreview = preview(entry.text);
  }

  // A reaction on the last group message.
  if (lastGroupMessageId) {
    await prisma.reaction.create({
      data: { messageId: lastGroupMessageId, userId: bob.id, emoji: "🎉" },
    });
  }

  await prisma.chat.update({
    where: { id: groupChat.id },
    data: {
      lastMessageId: lastGroupMessageId,
      lastMessageAt: lastGroupAt,
      lastMessagePreview: lastGroupPreview,
    },
  });

  console.info("  • Created group chat 'Weekend Trip' with 5 messages");
  console.info("✅ Seed complete. Login with alice@letschat.dev / password123");
}

main()
  .catch((error) => {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
