import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";

import { notificationApi } from "../../api/notification.api";
import { useAuthStore } from "../../store/auth.store";

import { formatDateTime } from "../../utils/date";
import { getApiErrorMessage } from "../../utils/apiError";

import {
  Panel,
  PageHeading,
  LoadingState,
  ErrorState,
  EmptyState,
  buttonClass,
} from "../../components/dashboard/DashboardUI";

export function NotificationsPage() {
  const userId = useAuthStore(state => state.user?.id);
  const client = useQueryClient();

  const query = useQuery({
    queryKey: ["finledger", userId, "notifications", "list"],
    queryFn: () => notificationApi.getNotifications(50),
    enabled: Boolean(userId),
    refetchInterval: 15_000,
  });

  function refresh() {
    void client.invalidateQueries({
      queryKey: ["finledger", userId, "notifications"],
    });
  }

  const markRead = useMutation({
    mutationFn: notificationApi.markAsRead,
    onSuccess: refresh,
    onError: error => toast.error(getApiErrorMessage(error)),
  });

  const markAll = useMutation({
    mutationFn: notificationApi.markAllAsRead,
    onSuccess: refresh,
    onError: error => toast.error(getApiErrorMessage(error)),
  });

  return (
    <>
      <PageHeading
        title="Notifications"
        description="Stay updated with your account activity."
      />

      <Panel>
        <div className="mb-5 flex justify-end">
          <button
            disabled={markAll.isPending}
            onClick={() => markAll.mutate()}
            className={buttonClass}
          >
            <CheckCheck size={18} />
            Mark all as read
          </button>
        </div>

        {query.isPending ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState retry={() => void query.refetch()} />
        ) : !query.data?.length ? (
          <EmptyState message="You're all caught up." />
        ) : (
          <div className="divide-y divide-border">
            {query.data.map(notification => (
              <div
                key={notification._id}
                className="flex items-start gap-4 py-5"
              >
                <div className="rounded-xl bg-primary/10 p-3 text-primary">
                  <Bell size={20} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold">
                    {notification.title}
                  </h3>

                  <p className="mt-1 text-sm text-muted">
                    {notification.message}
                  </p>

                  <p className="mt-2 text-xs text-muted">
                    {formatDateTime(notification.createdAt)}
                  </p>
                </div>

                {!notification.isRead && (
                  <button
                    disabled={markRead.isPending}
                    onClick={() => markRead.mutate(notification._id)}
                    className="shrink-0 text-xs font-semibold text-primary"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </Panel>
    </>
  );
}