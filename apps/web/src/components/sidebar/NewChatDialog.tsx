"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/uiStore";

interface UserResult {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
}

function UserResults({
  users,
  loading,
  onPick,
  selectedIds,
}: {
  users: UserResult[];
  loading: boolean;
  onPick: (user: UserResult) => void;
  selectedIds?: Set<string>;
}) {
  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <Spinner className="size-5" />
      </div>
    );
  }
  if (users.length === 0) {
    return <p className="text-muted-foreground py-6 text-center text-sm">No people found.</p>;
  }
  return (
    <div className="max-h-64 space-y-1 overflow-y-auto">
      {users.map((user) => {
        const selected = selectedIds?.has(user.id);
        return (
          <button
            key={user.id}
            type="button"
            onClick={() => onPick(user)}
            className={cn(
              "hover:bg-accent flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors",
              selected && "bg-accent",
            )}
          >
            <UserAvatar name={user.name} src={user.avatarUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              {user.username ? (
                <p className="text-muted-foreground truncate text-xs">@{user.username}</p>
              ) : null}
            </div>
            {selected ? <Check className="text-primary size-4" /> : null}
          </button>
        );
      })}
    </div>
  );
}

export function NewChatDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const setActiveChat = useUIStore((s) => s.setActiveChat);
  const utils = trpc.useUtils();
  const createDirect = trpc.chats.createDirect.useMutation();
  const createGroup = trpc.chats.createGroup.useMutation();

  const [directQuery, setDirectQuery] = useState("");
  const directSearch = trpc.users.search.useQuery(
    { query: directQuery },
    { enabled: directQuery.trim().length >= 2 },
  );

  const [groupName, setGroupName] = useState("");
  const [groupQuery, setGroupQuery] = useState("");
  const groupSearch = trpc.users.search.useQuery(
    { query: groupQuery },
    { enabled: groupQuery.trim().length >= 2 },
  );
  const [selected, setSelected] = useState<Map<string, string>>(new Map());

  const reset = () => {
    setDirectQuery("");
    setGroupName("");
    setGroupQuery("");
    setSelected(new Map());
  };

  const close = () => {
    onOpenChange(false);
    reset();
  };

  const startDirect = (user: UserResult) =>
    createDirect.mutate(
      { userId: user.id },
      {
        onSuccess: ({ id }) => {
          void utils.chats.list.invalidate();
          setActiveChat(id);
          close();
        },
      },
    );

  const submitGroup = () => {
    if (!groupName.trim() || selected.size === 0) return;
    createGroup.mutate(
      { name: groupName.trim(), memberIds: [...selected.keys()] },
      {
        onSuccess: ({ id }) => {
          void utils.chats.list.invalidate();
          setActiveChat(id);
          close();
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New conversation</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="direct">
          <TabsList className="w-full">
            <TabsTrigger value="direct">Direct</TabsTrigger>
            <TabsTrigger value="group">Group</TabsTrigger>
          </TabsList>

          <TabsContent value="direct" className="space-y-3">
            <Input
              value={directQuery}
              onChange={(event) => setDirectQuery(event.target.value)}
              placeholder="Search people by name or @username"
              autoFocus
            />
            <UserResults
              users={directSearch.data ?? []}
              loading={directSearch.isFetching && directQuery.trim().length >= 2}
              onPick={startDirect}
            />
          </TabsContent>

          <TabsContent value="group" className="space-y-3">
            <Input
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
              placeholder="Group name"
            />
            <Input
              value={groupQuery}
              onChange={(event) => setGroupQuery(event.target.value)}
              placeholder="Add members"
            />
            {selected.size > 0 ? (
              <div className="flex flex-wrap gap-1">
                {[...selected].map(([id, name]) => (
                  <span key={id} className="bg-accent rounded-full px-2 py-0.5 text-xs">
                    {name}
                  </span>
                ))}
              </div>
            ) : null}
            <UserResults
              users={groupSearch.data ?? []}
              loading={groupSearch.isFetching && groupQuery.trim().length >= 2}
              selectedIds={new Set(selected.keys())}
              onPick={(user) =>
                setSelected((prev) => {
                  const next = new Map(prev);
                  if (next.has(user.id)) next.delete(user.id);
                  else next.set(user.id, user.name);
                  return next;
                })
              }
            />
            <Button
              className="w-full"
              disabled={!groupName.trim() || selected.size === 0 || createGroup.isPending}
              onClick={submitGroup}
            >
              {createGroup.isPending ? <Spinner /> : "Create group"}
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
