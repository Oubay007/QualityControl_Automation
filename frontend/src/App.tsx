import { AppShell } from "./components/layout/appshell";
import { Dashboard } from "./features/dashboard/dashboard";

function App() {
  return (
    <AppShell>
      <Dashboard />
    </AppShell>
  );
}

export default App;