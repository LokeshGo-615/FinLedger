import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import { LandingPage } from "../pages/landing/LandingPage";

import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";

import { DashboardPage } from "../pages/dashboard/DashboardPage";
import { AccountsPage } from "../pages/dashboard/AccountsPage";
import { AccountDetailsPage } from "../pages/dashboard/AccountDetailsPage";
import { TransferPage } from "../pages/dashboard/TransferPage";
import { TransactionsPage } from "../pages/dashboard/TransactionsPage";
import { NotificationsPage } from "../pages/dashboard/NotificationsPage";
import { StatementsPage } from "../pages/dashboard/StatementsPage";
import { SettingsPage } from "../pages/dashboard/SettingsPage";

import { NotFoundPage } from "../pages/error/NotFoundPage";
import { UnauthorizedPage } from "../pages/error/UnauthorizedPage";

import { AuthLayout } from "../layouts/AuthLayout";
import { DashboardLayout } from "../layouts/DashboardLayout";

import { ProtectedRoute } from "./guards/ProtectedRoute";
import { GuestRoute } from "./guards/GuestRoute";

import { ScrollToTop } from "./ScrollToTop";

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />

      <Routes>

        <Route path="/" element={<LandingPage />} />

        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>

          <Route path="/dashboard" element={<DashboardLayout />}>

            <Route index element={<DashboardPage />} />

            <Route path="accounts" element={<AccountsPage />} />

            <Route
              path="accounts/:accountId"
              element={<AccountDetailsPage />}
            />

            <Route path="transfer" element={<TransferPage />} />

            <Route
              path="transactions"
              element={<TransactionsPage />}
            />

            <Route
              path="notifications"
              element={<NotificationsPage />}
            />

            <Route
              path="statements"
              element={<StatementsPage />}
            />

            <Route path="settings" element={<SettingsPage />} />

          </Route>

          <Route
            path="/unauthorized"
            element={<UnauthorizedPage />}
          />

        </Route>

        <Route path="*" element={<NotFoundPage />} />

      </Routes>
    </BrowserRouter>
  );
}