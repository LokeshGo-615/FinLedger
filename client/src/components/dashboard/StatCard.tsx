import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 transition-shadow hover:shadow-md">

      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">
          {title}
        </p>

        <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
          <Icon size={20} strokeWidth={1.8} />
        </div>
      </div>

      <h3 className="mt-4 break-words font-heading text-2xl font-extrabold tracking-tight">
        {value}
      </h3>

      <p className="mt-2 text-xs text-muted">
        {description}
      </p>
    </div>
  );
}