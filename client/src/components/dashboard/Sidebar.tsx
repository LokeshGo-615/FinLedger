import { NavLink, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  History,
  FileText,
  Bell,
  Settings,
  LogOut,
  X,
  ShieldCheck,
} from "lucide-react";

import { Logo } from "../brand/Logo";
import { useAuthStore } from "../../store/auth.store";
import { getApiErrorMessage } from "../../utils/apiError";
import { cn } from "../../utils/cn";

const navigation = [
  {
    label: "Overview",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Accounts",
    path: "/dashboard/accounts",
    icon: Wallet,
  },
  {
    label: "Move money",
    path: "/dashboard/transfer",
    icon: ArrowLeftRight,
  },
  {
    label: "Transactions",
    path: "/dashboard/transactions",
    icon: History,
  },
  {
    label: "Statements",
    path: "/dashboard/statements",
    icon: FileText,
  },
  {
    label: "Notifications",
    path: "/dashboard/notifications",
    icon: Bell,
  },
  {
    label: "Settings",
    path: "/dashboard/settings",
    icon: Settings,
  },
];

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const navigate = useNavigate();

  const user = useAuthStore(state => state.user);
  const logout = useAuthStore(state => state.logout);
  const isLoading = useAuthStore(state => state.isLoading);

  async function handleLogout() {
    try {
      await logout();
      toast.success("Signed out successfully");
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-surface">

      <div className="flex h-20 items-center justify-between px-6">
        <Logo />

        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close navigation"
            className="lg:hidden"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <div className="px-5 py-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
          Workspace
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {navigation.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/dashboard"}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted hover:bg-background hover:text-foreground"
              )
            }
          >
            <Icon size={19} strokeWidth={1.8} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mx-4 mb-4 rounded-2xl border border-border bg-background p-4">
        <ShieldCheck size={20} className="text-primary" />

        <p className="mt-2 text-sm font-semibold">
          Secure sandbox
        </p>

        <p className="mt-1 text-xs leading-relaxed text-muted">
          Simulated banking. No real money involved.
        </p>
      </div>

      <div className="border-t border-border p-4">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
            {user?.fullName?.charAt(0).toUpperCase() || "U"}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {user?.fullName}
            </p>

            <p className="truncate text-xs text-muted">
              {user?.email}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          disabled={isLoading}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-red-500 hover:bg-red-500/10 disabled:opacity-50"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </aside>
  );
}