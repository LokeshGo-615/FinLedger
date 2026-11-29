import { Router } from "express";

import {
  register,
  login,
  refresh,
  logout,
  getCurrentUser,
} from "./auth.controller.js";

import {
  verifyOrigin,
} from "../../middleware/origin.middleware.js";

import {
  authenticate,
} from "../../middleware/auth.middleware.js";

import {
  authorize,
} from "../../middleware/role.middleware.js";

import {
  refreshLimiter,
} from "../../middleware/rateLimit.middleware.js";

import {
  authRateLimiter,
  refreshRateLimiter,

} from "../../middleware/distributedRateLimit.js";

import { UserRole } from "../users/user.types.js";

const router = Router();

router.post("/register", authRateLimiter, register);

router.post("/login", authRateLimiter, login);

router.post("/refresh", refreshLimiter, refresh);

router.post("/logout", logout);

router.get("/me", authenticate, getCurrentUser);

router.get(
  "/admin",
  authenticate,
  authorize(UserRole.ADMIN),
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome to the admin panel",
    });
  }
);
router.post(
  "/register",
  verifyOrigin,
  authRateLimiter,
  register
);

router.post(
  "/login",
  verifyOrigin,
  authRateLimiter,
  login
);

router.post(
  "/refresh",
  verifyOrigin,
  refreshRateLimiter,
  refresh
);

router.post(
  "/logout",
  verifyOrigin,
  logout
);

export default router;