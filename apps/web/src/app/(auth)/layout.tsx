import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { auth } from "@/lib/auth";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <div className="bg-muted/30 flex min-h-dvh items-center justify-center p-4">
      <div className="bg-card w-full max-w-sm rounded-2xl border p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-col items-center gap-1 text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-emerald-600 text-xl font-bold text-white">
            L
          </div>
          <h1 className="text-xl font-semibold">LetsChat</h1>
        </div>
        {children}
      </div>
    </div>
  );
}
