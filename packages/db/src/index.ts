/**
 * Public surface of the shared database package.
 *
 * Re-exports the generated Prisma client (the `Prisma` namespace, all enums,
 * and the model row types), the configured `prisma` singleton, and the shared
 * mappers/services so both apps/web and apps/ws-server depend on a single
 * source of truth.
 */
export * from "@prisma/client";
export { prisma, type Database } from "./client";
export {
  messageInclude,
  toWireMessage,
  aggregateDeliveryState,
  type MessageWithRelations,
} from "./mappers";
export {
  createChatMessage,
  markChatRead,
  previewForMessage,
  type CreateChatMessageInput,
  type CreateMessageAttachment,
} from "./services/message";
