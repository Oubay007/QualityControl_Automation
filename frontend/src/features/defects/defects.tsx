import { ShieldAlert } from "lucide-react";

import { PagePlaceholder } from "../../components/shared/page-placeholder";

export function Defects() {
  return (
    <PagePlaceholder
      icon={ShieldAlert}
      title="Defects"
      description="Track, categorise and resolve quality defects."
    />
  );
}
