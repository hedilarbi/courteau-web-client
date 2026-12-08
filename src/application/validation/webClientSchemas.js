// @ts-check
import { z } from "zod";

export const sessionTokenSchema = z.string().trim().min(1).max(4096);

export const unsubscribeBodySchema = z
  .object({
    email: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((value) => value.toLowerCase()),
  })
  .strict();
