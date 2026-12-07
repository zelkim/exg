import { z } from "zod";
import { USERNAME_MAX, USERNAME_MIN, USERNAME_PATTERN } from "@/features/auth/contract";

export const USERNAME_TAKEN = "That username is taken";

export const usernameSchema = z
  .string()
  .trim()
  .min(USERNAME_MIN, "Too short")
  .max(USERNAME_MAX, "Too long")
  .regex(USERNAME_PATTERN, "Use letters, numbers, underscores or periods");

export const usernameInputSchema = z.object({ username: usernameSchema });
