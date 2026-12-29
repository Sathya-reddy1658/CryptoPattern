import { adminForm } from "@/server/admin/form";
import { seeOther } from "@/server/html";
import { actionForm } from "@/server/signals/input";
import { addNote } from "@/server/signals/log";

export const POST = adminForm(actionForm, async ({ signalId, text }, admin) => {
  await addNote(admin.id, signalId, text);
  return seeOther(`/admin/signals/${signalId}`);
});
