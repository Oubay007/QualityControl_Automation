import { FileBarChart } from "lucide-react";

import { PagePlaceholder } from "../../components/shared/page-placeholder";

export function Reports() {
  return (
    <PagePlaceholder
      icon={FileBarChart}
      title="Reports"
      description="Generate and export quality control reports."
    />
  );
}
