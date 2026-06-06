"use client";

import { useSession } from "next-auth/react";

export interface CurrentUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

/** Returns the authenticated user (or null) from the client session. */
export function useCurrentUser(): CurrentUser | null {
  const { data } = useSession();
  if (!data?.user?.id) return null;
  return data.user as CurrentUser;
}
