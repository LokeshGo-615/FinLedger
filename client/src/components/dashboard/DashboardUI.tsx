import type { ReactNode } from "react";
import { Loader2, AlertCircle } from "lucide-react";

export const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30";

export const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50";

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border bg-surface p-5 sm:p-6 ${className}`}>
      {children}
    </section>
  );
}

export function PageHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-7">
      <h2 className="font-heading text-3xl font-extrabold tracking-tight">
        {title}
      </h2>

      <p className="mt-2 text-sm text-muted">
        {description}
      </p>
    </div>
  );
}

export function LoadingState() {
  return (
    <div role="status" className="flex min-h-40 items-center justify-center gap-3 text-muted">
      <Loader2 size={22} className="animate-spin text-primary" />
      Loading...
    </div>
  );
}

export function ErrorState({
  retry,
}: {
  retry: () => void;
}) {
  return (
    <div role="alert" className="flex min-h-40 flex-col items-center justify-center gap-3 text-sm">
      <AlertCircle className="text-red-500" />
      Unable to load data.

      <button onClick={retry} className={buttonClass}>
        Try again
      </button>
    </div>
  );
}

export function EmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="py-12 text-center text-sm text-muted">
      {message}
    </div>
  );
}