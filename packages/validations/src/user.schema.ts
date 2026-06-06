import { z } from "zod";
import { sanitizedText } from "./primitives";

export const visibilitySchema = z.enum(["EVERYONE", "CONTACTS", "NOBODY"]);
export type VisibilityInput = z.infer<typeof visibilitySchema>;

export const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username is too long")
  .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers and underscores");

export const updateProfileSchema = z.object({
  name: sanitizedText(50).optional(),
  username: usernameSchema.optional(),
  about: sanitizedText(140).optional(),
  avatarUrl: z.string().url().nullable().optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const updatePrivacySchema = z.object({
  lastSeenVisibility: visibilitySchema.optional(),
  profilePhotoVisible: visibilitySchema.optional(),
  aboutVisible: visibilitySchema.optional(),
});
export type UpdatePrivacyInput = z.infer<typeof updatePrivacySchema>;

export const searchUsersSchema = z.object({
  query: z.string().min(1, "Enter a search term").max(50),
});
export type SearchUsersInput = z.infer<typeof searchUsersSchema>;
