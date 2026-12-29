import { adminForm } from "@/server/admin/form";
import { emailSoon } from "@/server/alerts/send";
import { seeOther } from "@/server/html";
import { actionForm } from "@/server/signals/input";
import { cancelSignal } from "@/server/signals/tracker";

export const POST = adminForm(actionForm, async ({ signalId, text }, admin) => {
  await cancelSignal(admin.id, signalId, text);
  emailSoon();
  return seeOther(`/admin/signals/${signalId}`);
});
