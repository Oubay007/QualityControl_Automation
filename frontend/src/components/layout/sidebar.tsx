import {
  Activity,
  BarChart3,
  ClipboardCheck,
  Factory,
  FileBarChart,
  LayoutDashboard,
  Package,
  Settings,
  ShieldAlert,
  Users,
} from "lucide-react";

interface SidebarProps {
  onNavigate: (page: "dashboard" | "inspections") => void;
}

const navigation = [
  {
    label: "OVERVIEW",
    items: [{ label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "QUALITY",
    items: [
      { label: "Inspections", icon: ClipboardCheck },
      { label: "Machines", icon: Factory },
      { label: "Defects", icon: ShieldAlert },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { label: "Production", icon: Activity },
      { label: "Articles", icon: Package },
    ],
  },
  {
    label: "INSIGHTS",
    items: [
      { label: "Analytics", icon: BarChart3 },
      { label: "Reports", icon: FileBarChart },
    ],
  },
];

export function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <aside className="hidden h-screen w-64 shrink-0 flex-col border-r bg-white lg:flex">
      <div className="flex h-16 items-center border-b px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900">
            <span className="text-sm font-bold text-white">Q</span>
          </div>

          <span className="text-lg font-semibold tracking-tight">
            QCFlow
          </span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        {navigation.map((section) => (
          <div key={section.label} className="mb-6">
            <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.16em] text-slate-400">
              {section.label}
            </p>

            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.label}
                    onClick={() => {
                      if (item.label === "Dashboard") {
                        onNavigate("dashboard");
                      }

                      if (item.label === "Inspections") {
                        onNavigate("inspections");
                      }
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950"
                  >
                    <Icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t p-3">
        <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600">
          <Settings className="h-[17px] w-[17px]" strokeWidth={1.8} />
          Settings
        </button>

        <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600">
          <Users className="h-[17px] w-[17px]" strokeWidth={1.8} />
          Users
        </button>

        <div className="mt-3 flex items-center gap-3 rounded-lg bg-slate-50 p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
            O
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">
              Quality Engineer
            </p>
            <p className="truncate text-xs text-slate-500">
              Administrator
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}