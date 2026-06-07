import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, getInitials } from "@/lib/utils";
import { PresenceDot } from "./PresenceDot";

const SIZE_CLASS = {
  xs: "size-[28px]",
  sm: "size-9",
  md: "size-10",
  lg: "size-12",
  xl: "size-20",
} as const;

interface UserAvatarProps {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZE_CLASS;
  online?: boolean | null;
  showPresence?: boolean;
  className?: string;
}

export function UserAvatar({
  name,
  src,
  size = "md",
  online,
  showPresence = false,
  className,
}: UserAvatarProps) {
  return (
    <div className={cn("relative shrink-0", className)}>
      <Avatar className={SIZE_CLASS[size]}>
        {src ? <AvatarImage src={src} alt={name} /> : null}
        <AvatarFallback>{getInitials(name)}</AvatarFallback>
      </Avatar>
      {showPresence && online != null ? (
        <PresenceDot online={online} className="absolute bottom-0 right-0" />
      ) : null}
    </div>
  );
}
