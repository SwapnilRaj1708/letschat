"use client";

import { ArrowLeft, MoreVertical, Search } from "lucide-react";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";

interface ChatHeaderProps {
  name: string;
  avatarUrl?: string | null;
  subtitle?: string;
  isOnline?: boolean | null;
  showPresence?: boolean;
  onBack: () => void;
}

export function ChatHeader({
  name,
  avatarUrl,
  subtitle,
  isOnline,
  showPresence = false,
  onBack,
}: ChatHeaderProps) {
  return (
    <header className="bg-card flex h-16 shrink-0 items-center gap-3 border-b px-3">
      <Button variant="ghost" size="icon" className="md:hidden" onClick={onBack} aria-label="Back">
        <ArrowLeft className="size-5" />
      </Button>
      <UserAvatar
        name={name}
        src={avatarUrl}
        size="sm"
        online={isOnline}
        showPresence={showPresence}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium leading-tight">{name}</p>
        {subtitle ? <p className="text-muted-foreground truncate text-xs">{subtitle}</p> : null}
      </div>
      <Button variant="ghost" size="icon" aria-label="Search messages">
        <Search className="size-5" />
      </Button>
      <Button variant="ghost" size="icon" aria-label="Chat menu">
        <MoreVertical className="size-5" />
      </Button>
    </header>
  );
}
