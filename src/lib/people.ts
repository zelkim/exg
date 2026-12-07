import type { PersonDTO } from "@/features/shared/types";

/** App-relative URL for an object stored in S3, served by /api/images/[...key]. */
export const imageUrl = (key: string | null | undefined): string | null => (key ? `/api/images/${key}` : null);

/** Prisma `select` for everything a PersonDTO needs. */
export const personSelect = { id: true, username: true, avatarKey: true, email: true } as const;

export function toPerson(user: { id: string; username: string | null; avatarKey: string | null; email?: string }): PersonDTO {
  return {
    id: user.id,
    // Only onboarded users can be members, but fall back to the email's local part just in case.
    username: user.username ?? user.email?.split("@")[0] ?? "someone",
    avatarUrl: imageUrl(user.avatarKey),
  };
}
