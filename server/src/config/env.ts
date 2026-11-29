
import dotenv from "dotenv";
import { z } from "zod";
import process from "node:process";

dotenv.config({
  path: process.env.NODE_ENV === "test"
    ? ".env.test"
    : ".env",
});

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),

  NODE_ENV: z.enum([
    "development",
    "production",
    "test",
  ]).default("development"),

  MONGODB_URI: z.string().min(1),

  CLIENT_URL: z.string().url(),

  JWT_ACCESS_SECRET: z.string().min(32),

  JWT_REFRESH_SECRET: z.string().min(32),

  REDIS_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform(value => value === "true"),

  REDIS_URL: z.string().url().optional(),

  QUEUE_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform(value => value === "true"),

  QUEUE_REDIS_URL: z.string().url().optional(),

}).superRefine((data, ctx) => {
  if (data.REDIS_ENABLED && !data.REDIS_URL) {
    ctx.addIssue({
      code: "custom",
      path: ["REDIS_URL"],
      message: "Redis URL is required when Redis is enabled",
    });
  }

  if (data.QUEUE_ENABLED && !data.QUEUE_REDIS_URL) {
    ctx.addIssue({
      code: "custom",
      path: ["QUEUE_REDIS_URL"],
      message: "Queue Redis URL is required when queues are enabled",
    });
  }

  if (data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET) {
  ctx.addIssue({
    code: "custom",
    path: ["JWT_REFRESH_SECRET"],
    message: "Access and refresh token secrets must be different",
  });
}


});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "Invalid environment variables:",
    result.error.flatten().fieldErrors
  );

  process.exit(1);
}

export const env = result.data;
