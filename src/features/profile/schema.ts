import { z } from "zod";
import {
  USERNAME_HAS_LETTER,
  USERNAME_MAX,
  USERNAME_MIN,
  USERNAME_PATTERN,
  normalizeUsername,
} from "@/features/auth/contract";

export const USERNAME_TAKEN = "That username is taken";

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .pipe(
    z
      .string()
      .min(USERNAME_MIN, "Too short")
      .max(USERNAME_MAX, "Too long")
      .regex(USERNAME_PATTERN, "Use letters, numbers, spaces and . _ - ' &")
      .regex(USERNAME_HAS_LETTER, "Include at least one letter or number"),
  );

export const usernameInputSchema = z.object({ username: usernameSchema });
