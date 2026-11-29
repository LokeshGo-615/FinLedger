import { useAuthStore } from "../../store/auth.store";
import { ThemeSwitcher } from "../../components/ui/ThemeSwitcher";

import {
  Panel,
  PageHeading,
} from "../../components/dashboard/DashboardUI";

export function SettingsPage() {
  const user = useAuthStore(state => state.user);

  return (
    <>
      <PageHeading
        title="Settings"
        description="Manage your profile and application preferences."
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <h3 className="mb-6 font-heading text-lg font-bold">
            Profile information
          </h3>

          <div className="space-y-5">
            <div>
              <p className="text-xs text-muted">Full name</p>
              <p className="mt-1 font-semibold">{user?.fullName}</p>
            </div>

            <div>
              <p className="text-xs text-muted">Email address</p>
              <p className="mt-1 break-all font-semibold">
                {user?.email}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted">Role</p>
              <p className="mt-1 font-semibold">{user?.role}</p>
            </div>
          </div>
        </Panel>

        <Panel>
          <h3 className="font-heading text-lg font-bold">
            Appearance
          </h3>

          <p className="mb-5 mt-2 text-sm text-muted">
            Choose light, dark or system appearance.
          </p>

          <ThemeSwitcher />
        </Panel>

        <Panel className="xl:col-span-2">
          <h3 className="font-heading text-lg font-bold">
            About FinLedger
          </h3>

          <p className="mt-3 text-sm leading-relaxed text-muted">
            FinLedger is an educational banking sandbox demonstrating
            secure authentication, double-entry accounting,
            idempotent transactions, distributed caching,
            background processing and financial analytics.
            No real money is processed.
          </p>
        </Panel>
      </div>
    </>
  );
}