"use client";

import type {
  MessageTypeValue,
  SendAttachmentInput,
  SendMessagePayload,
  WireAttachment,
  WireMessage,
  WireReplyPreview,
} from "@letschat/types";
import { useCallback } from "react";
import { MESSAGES_PAGE_SIZE } from "@/lib/constants";
import { addMessageToCache, markTempFailed, replaceTempMessage } from "@/lib/query-utils";
import { trpc } from "@/lib/trpc/client";
import { generateTempId } from "@/lib/utils";
import { useCurrentUser } from "./useCurrentUser";
import { useSocket } from "./useSocket";

export interface SendMessageArgs {
  content?: string | null;
  type?: MessageTypeValue;
  attachments?: SendAttachmentInput[];
  replyTo?: WireReplyPreview | null;
}

function toWireAttachment(
  input: SendAttachmentInput,
  index: number,
  tempId: string,
): WireAttachment {
  return {
    id: `${tempId}-att-${index}`,
    type: input.type,
    url: input.url,
    key: input.key,
    filename: input.filename ?? null,
    mimeType: input.mimeType,
    size: input.size,
    width: input.width ?? null,
    height: input.height ?? null,
    duration: input.duration ?? null,
    thumbnailUrl: input.thumbnailUrl ?? null,
    blurhash: input.blurhash ?? null,
  };
}

/**
 * Optimistic message send. Inserts a `sending` placeholder immediately, emits
 * over Socket.io with an ack to reconcile the server id, and falls back to the
 * tRPC HTTP mutation when the socket is unavailable. Failures are flagged for
 * retry rather than dropped.
 */
export function useSendMessage(chatId: string) {
  const socket = useSocket();
  const user = useCurrentUser();
  const utils = trpc.useUtils();
  const httpSend = trpc.messages.send.useMutation();

  return useCallback(
    (args: SendMessageArgs): string => {
      const tempId = generateTempId();
      const input = { chatId, limit: MESSAGES_PAGE_SIZE };
      const type: MessageTypeValue = args.type ?? "TEXT";
      const attachments = args.attachments ?? [];

      const optimistic: WireMessage = {
        id: tempId,
        tempId,
        chatId,
        senderId: user?.id ?? "",
        sender: user
          ? { id: user.id, name: user.name ?? "You", username: null, avatarUrl: user.image ?? null }
          : undefined,
        type,
        content: args.content ?? null,
        replyToId: args.replyTo?.id ?? null,
        replyTo: args.replyTo ?? null,
        forwardedFromId: null,
        isEdited: false,
        editedAt: null,
        deletedAt: null,
        deletedForAll: false,
        isSystem: false,
        systemAction: null,
        createdAt: new Date().toISOString(),
        attachments: attachments.map((a, i) => toWireAttachment(a, i, tempId)),
        reactions: [],
        deliveryState: "sending",
      };

      utils.messages.list.setInfiniteData(input, (old) => addMessageToCache(old, optimistic));

      const reconcile = (message: WireMessage) => {
        utils.messages.list.setInfiniteData(input, (old) =>
          replaceTempMessage(old, tempId, { ...message, deliveryState: "sent" }),
        );
        void utils.chats.list.invalidate();
      };
      const fail = () =>
        utils.messages.list.setInfiniteData(input, (old) => markTempFailed(old, tempId));

      const sendViaHttp = () =>
        httpSend.mutate(
          {
            chatId,
            tempId,
            type,
            content: args.content ?? undefined,
            replyToId: args.replyTo?.id ?? undefined,
            attachments,
          },
          { onSuccess: reconcile, onError: fail },
        );

      if (socket?.connected) {
        const payload: SendMessagePayload = {
          chatId,
          tempId,
          type,
          content: args.content ?? null,
          replyToId: args.replyTo?.id ?? null,
          attachments,
        };
        socket.emit("send_message", payload, (res) => {
          if (res.success) reconcile(res.data);
          else sendViaHttp();
        });
      } else {
        sendViaHttp();
      }

      return tempId;
    },
    [chatId, socket, user, utils, httpSend],
  );
}
