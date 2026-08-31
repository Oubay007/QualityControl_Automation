import { useState } from "react";
import { AppShell } from "./components/layout/appshell";
import type { Page } from "./components/layout/sidebar";
import { Analytics } from "./features/analytics/analytics";
import { Articles } from "./features/articles/articles";
import { Dashboard } from "./features/dashboard/dashboard";
import { Defects } from "./features/defects/defects";
import { Inspections } from "./features/inspections/inspections";
import { Machines } from "./features/machines/machines";
import { Production } from "./features/production/production";
import { Reports } from "./features/reports/reports";

function App() {
  const [page, setPage] = useState<Page>("dashboard");

  const renderPage = () => {
    switch (page) {
      case "inspections":
        return <Inspections />;
      case "machines":
        return <Machines />;
      case "defects":
        return <Defects />;
      case "production":
        return <Production />;
      case "articles":
        return <Articles />;
      case "analytics":
        return <Analytics />;
      case "reports":
        return <Reports />;
      case "dashboard":
      default:
        return <Dashboard />;
    }
  };

  return (
    <AppShell currentPage={page} onNavigate={setPage}>
      {renderPage()}
    </AppShell>
  );
}

export default App;
