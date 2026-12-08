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
 * feedback). A username is how people in your groups see you, so it can read
 * like a name: "Tita Baby", "Jun-jun", "Ma'am Joy", "Ñora". 2-30 characters
 * of letters in any language, numbers, spaces and . _ - ' ’ &, with at least
 * one letter or number. Unique regardless of letter case and spacing.
 */
export const USERNAME_MIN = 2;
export const USERNAME_MAX = 30;
export const USERNAME_PATTERN = /^[\p{L}\p{M}\p{N} ._'’&-]+$/u;
/** At least one of these, so a name is never only punctuation. */
export const USERNAME_HAS_LETTER = /[\p{L}\p{N}]/u;

/** Trims and collapses runs of spaces, so "  Tita   Baby " is "Tita Baby". */
export const normalizeUsername = (raw: string) => raw.trim().replace(/\s+/g, " ");

/** What uniqueness is checked on: "Tita Baby", "tita  baby" and "TITA BABY" are the same name. */
export const usernameKeyOf = (username: string) => normalizeUsername(username).normalize("NFKC").toLowerCase();
