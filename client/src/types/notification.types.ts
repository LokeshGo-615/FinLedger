export interface Notification {
  _id: string;
  transactionId: string;
  type: "TRANSACTION";
  title: string;
  message: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface UnreadCount {
  unreadCount: number;
}