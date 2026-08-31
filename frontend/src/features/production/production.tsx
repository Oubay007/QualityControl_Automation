import { Activity } from "lucide-react";

import { PagePlaceholder } from "../../components/shared/page-placeholder";

export function Production() {
  return (
    <PagePlaceholder
      icon={Activity}
      title="Production"
      description="Track manufacturing output and line performance."
    />
  );
}
