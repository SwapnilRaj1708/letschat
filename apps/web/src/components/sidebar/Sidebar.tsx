import { ChatList } from "./ChatList";
import { SidebarHeader } from "./SidebarHeader";

export function Sidebar() {
  return (
    <aside className="bg-background flex h-full flex-col border-r">
      <SidebarHeader />
      <ChatList />
    </aside>
  );
}
