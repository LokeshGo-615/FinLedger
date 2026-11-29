import { Bell, Menu } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { ThemeSwitcher } from "../ui/ThemeSwitcher";
import { useAuthStore } from "../../store/auth.store";
import { notificationApi } from "../../api/notification.api";

interface DashboardHeaderProps {
  onMenuClick: () => void;
}

const titles: Record<string, string> = {
  dashboard: "Overview",
  accounts: "Accounts",
  transfer: "Move money",
  transactions: "Transactions",
  statements: "Statements",
  notifications: "Notifications",
  settings: "Settings",
};

export function DashboardHeader({
  onMenuClick,
}: DashboardHeaderProps) {
  const location = useLocation();
  const user = useAuthStore(state => state.user);

  const section = location.pathname.split("/")[2] || "dashboard";

  const unread = useQuery({
    queryKey: ["finledger", user?.id, "notifications", "unread"],
    queryFn: () => notificationApi.getUnreadCount(),
    enabled: Boolean(user?.id),
    refetchInterval: 30_000,
  });

  const count = unread.data?.unreadCount ?? 0;

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-xl sm:px-8">

      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 hover:bg-background lg:hidden"
        >
          <Menu size={23} />
        </button>

        <div>
          <p className="hidden text-xs text-muted sm:block">
            Personal workspace
          </p>

          <h1 className="font-heading text-lg font-bold">
            {titles[section] || "Dashboard"}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:block">
          <ThemeSwitcher />
        </div>

        <Link
          to="/dashboard/notifications"
          aria-label="Notifications"
          className="relative rounded-full border border-border p-3 hover:bg-background"
        >
          <Bell size={19} />

          {count > 0 && (
            <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </Link>

        <Link
          to="/dashboard/settings"
          aria-label="Profile settings"
          className="flex size-10 items-center justify-center rounded-full bg-primary/10 font-bold text-primary"
        >
          {user?.fullName?.charAt(0).toUpperCase() || "U"}
        </Link>
      </div>
    </header>
  );
}