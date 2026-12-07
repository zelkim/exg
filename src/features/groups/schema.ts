import { z } from "zod";
import { GROUP_NAME_MAX, MAX_INVITES_PER_REQUEST } from "./contract";

export const groupIdSchema = z.string().trim().min(1).max(64);

const name = z
  .string({ error: "Give your group a name." })
  .trim()
  .min(1, "Give your group a name.")
  .max(GROUP_NAME_MAX, `Keep it under ${GROUP_NAME_MAX} characters.`);

const eventAt = z
  .union([z.iso.datetime({ offset: true, error: "Pick a valid date." }), z.null()])
  .transform((value) => (value === null ? null : new Date(value)));

const budget = z.union([
  z
    .number({ error: "Enter the budget in pesos." })
    .int("Use whole pesos.")
    .min(1, "The budget must be at least ₱1.")
    .max(1_000_000, "That budget is too high."),
  z.null(),
]);

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

export const createGroupSchema = z.object({
  name,
  eventAt: eventAt.optional(),
  budget: budget.optional(),
  inviteEmails: z
    .array(z.string(), { error: "Invitee emails must be a list." })
    .max(MAX_INVITES_PER_REQUEST, `Invite up to ${MAX_INVITES_PER_REQUEST} people at a time.`),
});

export const updateGroupSchema = z.object({
  groupId: groupIdSchema,
  name: name.optional(),
  eventAt: eventAt.optional(),
  budget: budget.optional(),
});

export const groupRefSchema = z.object({ groupId: groupIdSchema });
