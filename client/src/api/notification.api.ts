import { api } from "./axios";

import type { ApiResponse } from "../types/api.types";

import type {
  Notification,
  UnreadCount,
} from "../types/notification.types";

export const notificationApi = {
  async getNotifications(limit = 20) {
    const response = await api.get<
      ApiResponse<Notification[]>
    >("/notifications", {
      params: { limit },
    });

    return response.data.data;
  },

  async getUnreadCount() {
    const response = await api.get<
      ApiResponse<UnreadCount>
    >("/notifications/unread-count");

    return response.data.data;
  },

  async markAsRead(notificationId: string) {
    const response = await api.patch<
      ApiResponse<Notification>
    >(`/notifications/${notificationId}/read`);

    return response.data.data;
  },

  async markAllAsRead() {
    const response = await api.patch(
      "/notifications/read-all"
    );

    return response.data.data;
  },
};