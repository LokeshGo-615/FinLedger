import { Router } from "express";

import { authenticate } from "../../middleware/auth.middleware.js";

import {
  getDashboardController,
  getCashFlowController,
  getBreakdownController,
  getDistributionController,
} from "./analytics.controller.js";

const router = Router();

router.use(authenticate);

router.get("/dashboard", getDashboardController);

router.get("/cash-flow", getCashFlowController);

router.get("/breakdown", getBreakdownController);

router.get("/account-distribution", getDistributionController);

export default router;