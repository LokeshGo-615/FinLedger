
import { z } from "zod";

import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

import {
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "./notification.service.js";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

const idSchema = z.string().regex(/^[a-fA-F0-9]{24}$/);

export const getNotificationsController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = querySchema.safeParse(req.query);

    if (!parsed.success) {
      throw new ApiError(400, "Invalid query parameters");
    }

    const notifications = await getNotifications(
      req.user.id,
      parsed.data.limit
    );

    res.status(200).json(
      new ApiResponse(
        200,
        notifications,
        "Notifications fetched successfully"
      )
    );
  }
);

export const getUnreadCountController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const count = await getUnreadCount(req.user.id);

    res.status(200).json(
      new ApiResponse(200, { count }, "Unread count fetched")
    );
  }
);

export const markAsReadController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const parsed = idSchema.safeParse(
      req.params.notificationId
    );

    if (!parsed.success) {
      throw new ApiError(400, "Invalid notification ID");
    }

    const result = await markNotificationAsRead(
      req.user.id,
      parsed.data
    );

    res.status(200).json(
      new ApiResponse(200, result, "Notification marked as read")
    );
  }
);

export const markAllAsReadController = asyncHandler(
  async (req, res) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const result = await markAllNotificationsAsRead(
      req.user.id
    );

    res.status(200).json(
      new ApiResponse(200, result, "All notifications marked as read")
    );
  }
);
