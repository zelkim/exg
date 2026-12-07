import { z } from "zod";
import { SHOPPING_QUERY_MAX, SHOPPING_QUERY_MIN } from "./contract";

export const searchQuerySchema = z
  .string({ error: `Type at least ${SHOPPING_QUERY_MIN} characters.` })
  .trim()
  .min(SHOPPING_QUERY_MIN, `Type at least ${SHOPPING_QUERY_MIN} characters.`)
  .max(SHOPPING_QUERY_MAX, `Keep it under ${SHOPPING_QUERY_MAX} characters.`);
