import { StatusBadge } from "@/components/ui/Display";

export function SampleDataNotice() {
  return (
    <aside className="sample-data-notice">
      <StatusBadge label="Development sample" />
      <span>Scores, fixtures, and team details are illustrative and not live tournament data.</span>
    </aside>
  );
}
