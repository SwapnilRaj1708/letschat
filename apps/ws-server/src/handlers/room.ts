import { rooms } from "@letschat/types";
import { isActiveMember } from "../lib/membership";
import type { AppSocket } from "../types";

export function registerRoomHandlers(socket: AppSocket): void {
  socket.on("join_chat", async (chatId) => {
    if (await isActiveMember(chatId, socket.data.userId)) {
      await socket.join(rooms.chat(chatId));
    } else {
      socket.emit("error", { message: "You are not a member of this chat." });
    }
  });

  socket.on("leave_chat", async (chatId) => {
    await socket.leave(rooms.chat(chatId));
  });
}
