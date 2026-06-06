import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { auth } from "@/lib/auth";

const f = createUploadthing();

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new UploadThingError("Unauthorized");
  return { userId: session.user.id };
}

/**
 * UploadThing file router. `messageMedia` backs the chat composer; `avatar`
 * backs profile/group images. The middleware enforces an authenticated session
 * and the completion handler returns the canonical file URL + key to the client.
 */
export const ourFileRouter = {
  messageMedia: f({
    image: { maxFileSize: "8MB", maxFileCount: 10 },
    video: { maxFileSize: "64MB", maxFileCount: 5 },
    audio: { maxFileSize: "16MB", maxFileCount: 5 },
    blob: { maxFileSize: "32MB", maxFileCount: 5 },
  })
    .middleware(requireUser)
    .onUploadComplete(({ metadata, file }) => {
      const url = (file as { ufsUrl?: string; url?: string }).ufsUrl ?? file.url;
      return { uploadedBy: metadata.userId, url, key: file.key };
    }),

  avatar: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(requireUser)
    .onUploadComplete(({ metadata, file }) => {
      const url = (file as { ufsUrl?: string; url?: string }).ufsUrl ?? file.url;
      return { uploadedBy: metadata.userId, url, key: file.key };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
