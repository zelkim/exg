import { z } from "zod";

const groupId = z.string({ error: "Missing group." }).min(1, "Missing group.").max(64, "That group does not exist.");

export const startPresentationSchema = z.object({ groupId });

export const goToStepSchema = z.object({
  groupId,
  step: z.number({ error: "Missing step." }).int("The step must be a whole number."),
});
