
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

import { analyticsQuerySchema } from "./analytics.validation.js";

import {
  getDashboardSummary,
  getAccountDistribution,
} from "./analytics.service.js";

import {
  getCachedCashFlow,
  getCachedBreakdown,
} from "./analytics.cache.js";

export const getDashboardController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const data = await getDashboardSummary(req.user.id);

    res.setHeader("Cache-Control", "private, no-store");

    res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Dashboard summary fetched"
      )
    );
  }
);

export const getCashFlowController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = analyticsQuerySchema.safeParse(
      req.query
    );

    if (!parsed.success) {
      throw new ApiError(400, "Invalid analytics query");
    }

    const data = await getCachedCashFlow(
      req.user.id,
      parsed.data.months
    );

    res.setHeader("Cache-Control", "private, no-store");

    res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Cash flow analytics fetched"
      )
    );
  }
);

export const getBreakdownController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = analyticsQuerySchema.safeParse(
      req.query
    );

    if (!parsed.success) {
      throw new ApiError(400, "Invalid analytics query");
    }

    const data = await getCachedBreakdown(
      req.user.id,
      parsed.data.months
    );

    res.setHeader("Cache-Control", "private, no-store");

    res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Transaction breakdown fetched"
      )
    );
  }
);

export const getDistributionController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const data = await getAccountDistribution(
      req.user.id
    );

    res.setHeader("Cache-Control", "private, no-store");

    res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Account distribution fetched"
      )
    );
  }
);
