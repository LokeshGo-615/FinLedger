import { env } from "./env.js";

export const REDIS_NAMESPACE =
  env.NODE_ENV === "production"
    ? "prod"
    : env.NODE_ENV === "test"
      ? "test"
      : "dev";

export const REDIS_KEY_PREFIX =
  `finledger:${REDIS_NAMESPACE}:v1`;