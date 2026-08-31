import type { ReactNode } from "react";
import { PAGE_LABELS } from "./page-labels";
import { Sidebar, type Page } from "./sidebar";
import { Topbar } from "./topbar";

interface AppShellProps {
  children: ReactNode;
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

export function AppShell({ children, currentPage, onNavigate }: AppShellProps) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar currentPage={currentPage} onNavigate={onNavigate} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar pageLabel={PAGE_LABELS[currentPage]} />

        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
