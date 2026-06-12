import React, { type ReactNode } from "react";
import { Button } from "../ui/button";
import { LuMessageCircleCode, LuMessageSquareText } from "react-icons/lu";
import { TbProgress } from "react-icons/tb";
import { MdGroups } from "react-icons/md";
import { useCurrentUser } from "@/hooks";
import { UserAvatar } from "../common/UserAvatar";
import { Images } from "lucide-react";
import Image from "next/image";
import { images } from "@/assets/images";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { cn } from "@/lib/utils";

export const ContextSelector = () => {
  const user = useCurrentUser();

  const CONTEXT_ITEMS: { label: string; icon: ReactNode; value: string }[] = [
    {
      label: "Chats",
      icon: <LuMessageSquareText className="size-6" />,
      value: "chats",
    },
    {
      label: "Status",
      icon: <TbProgress className="size-6" />,
      value: "status",
    },
    {
      label: "Channels",
      icon: <LuMessageCircleCode className="size-6" />,
      value: "channels",
    },
    {
      label: "Communities",
      icon: <MdGroups className="size-6" />,
      value: "communities",
    },
    {
      label: "Meta AI",
      icon: <Image src={images.meta} alt="Meta AI" width={24} height={24} />,
      value: "meta",
    },
    {
      label: "Media",
      icon: <Images className="size-6" />,
      value: "media",
    },
    {
      label: "You",
      icon: <UserAvatar name={user?.name ?? "Me"} src={user?.image} size="xs" />,
      value: "you",
    },
  ];

  const activeContext = CONTEXT_ITEMS[0];

  return (
    <div className="bg-muted box-content flex flex-col items-center justify-between gap-1 border-r p-3">
      <div className="flex flex-col items-center gap-1">
        {CONTEXT_ITEMS.slice(0, 4).map((item) => (
          <Tooltip key={item.value}>
            <TooltipTrigger>
              <Button
                variant="ghost"
                size="icon"
                aria-label={item.label}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-full p-0 transition-all [&_svg]:size-6",
                  item.value === activeContext.value && "bg-accent active:scale-90",
                  item.value !== activeContext.value && "cursor-not-allowed text-[#a5a5a5]",
                )}
              >
                {item.icon}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>{item.label}</p>
            </TooltipContent>
          </Tooltip>
        ))}
        <hr className="my-2 w-full border-t" />
        {CONTEXT_ITEMS.slice(4, 5).map((item) => (
          <Tooltip key={item.value}>
            <TooltipTrigger>
              <Button
                variant="ghost"
                size="icon"
                aria-label={item.label}
                className="flex aspect-square cursor-not-allowed items-center justify-center rounded-full p-0 text-[#a5a5a5] transition-all [&_svg]:size-6"
              >
                {item.icon}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>{item.label}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
      <div className="flex flex-col items-center gap-1">
        {CONTEXT_ITEMS.slice(5).map((item) => (
          <Tooltip key={item.value}>
            <TooltipTrigger>
              <Button
                variant="ghost"
                size="icon"
                aria-label={item.label}
                className="flex aspect-square cursor-not-allowed items-center justify-center rounded-full p-0 text-[#a5a5a5] transition-all [&_svg]:size-6"
              >
                {item.icon}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>{item.label}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </div>
  );
};
