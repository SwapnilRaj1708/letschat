import { rooms } from "@letschat/types";
import type { AppSocket } from "../types";

export function registerTypingHandlers(socket: AppSocket): void {
  const userId = socket.data.userId;

  socket.on("typing_start", ({ chatId }) => {
    socket.to(rooms.chat(chatId)).emit("user_typing", { chatId, userId, isTyping: true });
  });

  socket.on("typing_stop", ({ chatId }) => {
    socket.to(rooms.chat(chatId)).emit("user_typing", { chatId, userId, isTyping: false });
  });
}
