import { z } from "zod";

export const amountSchema = z
  .string()
  .trim()
  .regex(
    /^\d+(\.\d{1,2})?$/,
    "Enter a valid amount with up to two decimal places"
  )
  .refine(
    value => Number(value) > 0,
    "Amount must be greater than zero"
  )
  .refine(
    value => Number(value) <= 10_000_000,
    "Amount exceeds the supported limit"
  );

export const accountIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid account ID");