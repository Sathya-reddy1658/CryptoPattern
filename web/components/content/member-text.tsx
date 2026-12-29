import { withoutOwnerNotes } from "@/lib/ui/sections";
import { render } from "./mdx";

/** PRO text. Never cached and never sent to the browser as source: only the finished HTML goes to the member who asked. */
export async function MemberText({ source }: { source: string }) {
  return <div className="prose blocks mt-10">{await render(withoutOwnerNotes(source), true)}</div>;
}
