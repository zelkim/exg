import type { PersonDTO } from "@/features/shared/types";

/** The signed-in user. `username` is null until onboarding is finished. */
export type CurrentUserDTO = {
  id: string;
  email: string;
  username: string | null;
  avatarUrl: string | null;
  onboarded: boolean;
};

/** A signed-in user who has finished onboarding. */
export type OnboardedUserDTO = PersonDTO & { email: string };

export type AuthOptionsDTO = {
  /** False when Google OAuth keys are not configured: hide the Google button. */
  googleEnabled: boolean;
  /**
   * True when no email provider is configured (local dev): magic links are
   * printed to the server console instead of being emailed.
   */
  emailsPrintedToConsole: boolean;
};

/**
 * Username rules (enforced by the backend, mirrored in the UI for instant
 * feedback): 3-20 characters; letters, digits, underscore, period; unique
 * regardless of letter case.
 */
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const USERNAME_PATTERN = /^[A-Za-z0-9_.]+$/;
