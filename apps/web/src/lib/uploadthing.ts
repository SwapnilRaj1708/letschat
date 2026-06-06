import { generateReactHelpers } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";

/** Strongly-typed UploadThing client helpers bound to {@link OurFileRouter}. */
export const { useUploadThing, uploadFiles } = generateReactHelpers<OurFileRouter>();
