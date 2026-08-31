import type { LucideIcon } from "lucide-react";

interface PagePlaceholderProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function PagePlaceholder({
  icon: Icon,
  title,
  description,
}: PagePlaceholderProps) {
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Quality Control
        </p>

        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
          {title}
        </h1>

        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center shadow-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100">
          <Icon className="h-6 w-6 text-slate-400" strokeWidth={1.8} />
        </div>

        <p className="mt-4 text-sm font-medium text-slate-700">
          {title} module coming soon
        </p>

        <p className="mt-1 max-w-sm text-sm text-slate-500">
          This section is part of the QCFlow application and will be wired up
          next.
        </p>
      </div>
    </div>
  );
}
