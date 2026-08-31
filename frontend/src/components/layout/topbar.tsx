import { Bell, Menu, Search } from "lucide-react";

interface TopbarProps {
  pageLabel: string;
}

export function Topbar({ pageLabel }: TopbarProps) {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden">
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
          <span>QCFlow</span>
          <span>/</span>
          <span className="font-medium text-slate-900">{pageLabel}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button className="hidden items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm text-slate-500 shadow-sm transition-colors hover:bg-slate-50 md:flex">
          <Search className="h-4 w-4" />
          <span>Search</span>
          <kbd className="ml-4 rounded border bg-slate-50 px-1.5 py-0.5 text-[10px]">
            ⌘ K
          </kbd>
        </button>

        <button className="relative rounded-lg p-2.5 text-slate-500 hover:bg-slate-100">
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-red-500" />
        </button>

        <div className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
          O
        </div>
      </div>
    </header>
  );
}