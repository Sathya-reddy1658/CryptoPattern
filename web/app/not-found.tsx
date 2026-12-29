import { SiteShell } from "@/components/shell/site-shell";
import { NotFoundView } from "@/components/views/not-found";

/** For addresses that match no route at all. */
export default function NotFound() {
  return (
    <SiteShell locale="en">
      <NotFoundView locale="en" />
    </SiteShell>
  );
}
