import type { MessageDeliveryState } from "@letschat/types";
import { AlertCircle, Check, CheckCheck, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export function MessageStatusTicks({
  state,
  className,
}: {
  state?: MessageDeliveryState;
  className?: string;
}) {
  if (!state) return null;
  switch (state) {
    case "sending":
      return <Clock className={cn("size-3.5 opacity-60", className)} aria-label="Sending" />;
    case "failed":
      return (
        <AlertCircle className={cn("text-destructive size-3.5", className)} aria-label="Failed" />
      );
    case "sent":
      return <Check className={cn("size-3.5", className)} aria-label="Sent" />;
    case "delivered":
      return <CheckCheck className={cn("size-3.5", className)} aria-label="Delivered" />;
    case "read":
      return <CheckCheck className={cn("size-3.5 text-sky-400", className)} aria-label="Read" />;
    default:
      return null;
  }
}
