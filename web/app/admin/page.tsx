import { count } from "drizzle-orm";
import { getDb } from "@/db/client";
import { proLessons, users } from "@/db/schema";
import { listContent } from "@/server/admin/content-status";
import { adminPage } from "@/server/admin/page";
import { recentSpend } from "@/server/assistant/spend";
import { listFlags } from "@/server/flags";
import { checkLog } from "@/server/signals/log";
import { lastChecked } from "@/server/signals/tracker";
import { listSignals } from "@/server/signals/view";
import { AdminHeader, Table, Time } from "./ui";

const dollars = (n: number) => `$${n.toFixed(4)}`;
const NO_CALLS = (day: string) => ({ day, nanoDollars: 0, calls: 0, inputTokens: 0, outputTokens: 0, problem: null, problemAt: null });
const PROBLEMS: Record<string, string> = {
  "daily-stop": "Daily stop reached",
  "no-credit": "No credit left at Anthropic",
  "bad-key": "Anthropic did not accept the key",
  busy: "Anthropic was busy",
  slow: "Took too long",
  failed: "Did not work",
};

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function OverviewPage() {
  await adminPage("/admin");
  const [[{ total }], flags, check, { counts }, checkedAt, content, proFiles, assistant] = await Promise.all([
    getDb().select({ total: count() }).from(users),
    listFlags(),
    checkLog(),
    listSignals({}, { seesAll: true }),
    lastChecked(),
    listContent(),
    getDb().$count(proLessons),
    recentSpend(),
  ]);
  const groups = Object.entries(Object.groupBy(content, (p) => `${p.locale} / ${p.type}`));
  const unfinished = content.filter((p) => p.status !== "reviewed");
  return (
    <>
      <AdminHeader title="Overview" />
      <main className="space-y-8">
        <Table head={["What", "Now"]}>
          <tr>
            <td>Registered users</td>
            <td>{total.toLocaleString("en-IN")}</td>
          </tr>
          <tr>
            <td>Signals</td>
            <td>
              {counts.waiting} waiting, {counts.active} active, {counts.closed} closed
            </td>
          </tr>
          <tr>
            <td>Signals last compared with the market</td>
            <td>{checkedAt ? <Time at={checkedAt} /> : "Never"}</td>
          </tr>
          <tr>
            <td>Signal log check</td>
            <td>{check.ok ? "Intact" : `PROBLEM at entry ${check.brokenAt}: ${check.reason}`}</td>
          </tr>
          <tr>
            <td>PRO lessons in the database (both languages)</td>
            <td>{proFiles}</td>
          </tr>
          {flags.map((f) => (
            <tr key={f.key}>
              <td>Switch: {f.key}</td>
              <td>{f.enabled ? "ON" : "Off"}</td>
            </tr>
          ))}
        </Table>
        <section>
          <h2 className="mb-2 text-xl font-bold">Assistant</h2>
          <p className="mb-2">
            Model {assistant.model}. Key: {assistant.keySet ? "set" : "missing, so it only searches"}. Daily stop: {dollars(assistant.dailyStopUsd)}, then
            search only until midnight India time.
          </p>
          <Table head={["Day", "Spent", "Calls", "Tokens in", "Tokens out", "Last problem"]}>
            {(assistant.days[0]?.day === assistant.today ? assistant.days : [NO_CALLS(assistant.today), ...assistant.days]).map((d) => (
              <tr key={d.day}>
                <td>{d.day}</td>
                <td>{dollars(d.nanoDollars / 1e9)}</td>
                <td>{d.calls}</td>
                <td>{d.inputTokens.toLocaleString("en-IN")}</td>
                <td>{d.outputTokens.toLocaleString("en-IN")}</td>
                <td>{d.problem && d.problemAt ? <>{PROBLEMS[d.problem] ?? d.problem}, <Time at={d.problemAt} /></> : "None"}</td>
              </tr>
            ))}
          </Table>
        </section>
        <section>
          <h2 className="mb-2 text-xl font-bold">Content</h2>
          {content.length === 0 && <p>No content files yet.</p>}
          {content.length > 0 && (
            <Table head={["Section", "Reviewed", "Draft", "Status missing"]}>
              {groups.map(([name, pages = []]) => (
                <tr key={name}>
                  <td>{name}</td>
                  {(["reviewed", "draft", "unknown"] as const).map((status) => (
                    <td key={status}>{pages.filter((p) => p.status === status).length}</td>
                  ))}
                </tr>
              ))}
            </Table>
          )}
          {unfinished.length > 0 && (
            <details className="mt-4">
              <summary className="cursor-pointer">Pages not reviewed yet ({unfinished.length})</summary>
              <ul className="list-disc pl-6">
                {unfinished.map((p) => (
                  <li key={`${p.locale}/${p.type}/${p.slug}`}>
                    {p.locale}/{p.type}/{p.slug}: {p.title || "no title"} (updated {p.updated || "unknown"})
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      </main>
    </>
  );
}
