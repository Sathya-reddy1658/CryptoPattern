/** Looks at pages in the Chrome that is already on this computer, without any package: what is visible with JavaScript off, and what loads with it on. */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Runs in the page: with the page's own scripts off, and again with them on. */
const LOOK = `(() => {
  const main = document.querySelector("main") ?? document.body;
  const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  const out = { words: 0, folded: 0, hidden: [], h1Top: null, h1Seen: false, textTop: null, height: document.documentElement.scrollHeight };
  while (walk.nextNode()) {
    const node = walk.currentNode, el = node.parentElement, text = node.data.replace(/\\s+/g, " ").trim();
    if (!text || el.closest("script,style,noscript,template,option,[aria-hidden=true],[id^='S:']")) continue;
    const n = text.split(" ").length;
    if (el.closest("details:not([open])") && !el.closest("summary")) { out.folded += n; continue; }
    const seen = el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    if (!seen) { out.hidden.push(text); continue; }
    out.words += n;
    if (out.textTop === null && n >= 8) { const r = document.createRange(); r.selectNodeContents(node); out.textTop = Math.round(r.getBoundingClientRect().top + scrollY); }
  }
  const h1 = document.querySelector("h1");
  if (h1) { out.h1Top = Math.round(h1.getBoundingClientRect().top + scrollY); out.h1Seen = h1.checkVisibility({ opacityProperty: true, visibilityProperty: true }); }
  return out;
})()`;

/** Runs with scripts on, after loading. */
const LOADED = `new Promise((done) => {
  const files = performance.getEntriesByType("resource");
  const sum = (test) => Math.round(files.filter((f) => test.test(new URL(f.name).pathname)).reduce((n, f) => n + f.encodedBodySize, 0) / 1024);
  const answer = { scriptKb: sum(/\\.js$/), fontKb: sum(/\\.woff2?$/), overflow: document.documentElement.scrollWidth > innerWidth + 1, largest: null, largestMs: null };
  new PerformanceObserver((list) => {
    const last = list.getEntries().at(-1);
    answer.largestMs = Math.round(last.startTime);
    answer.largest = last.element ? last.element.tagName.toLowerCase() + ": " + (last.element.textContent || last.element.alt || "").replace(/\\s+/g, " ").trim().slice(0, 50) : null;
    done(answer);
  }).observe({ type: "largest-contentful-paint", buffered: true });
  setTimeout(() => done(answer), 1500);
})`;

export async function lookAt(base, paths) {
  if (!existsSync(CHROME)) return null;
  const folder = mkdtempSync(path.join(tmpdir(), "seo-guard-"));
  const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${folder}`, "--no-first-run", "--no-default-browser-check", "--mute-audio", "about:blank"], { stdio: "ignore" });
  const end = () => chrome.kill();
  process.on("exit", end);
  try {
    const portFile = path.join(folder, "DevToolsActivePort");
    for (let i = 0; i < 300 && !existsSync(portFile); i++) await wait(100);
    await wait(100);
    const [port, address] = readFileSync(portFile, "utf8").split("\n");
    const socket = new WebSocket(`ws://127.0.0.1:${port}${address}`);
    await new Promise((ok, no) => ((socket.onopen = ok), (socket.onerror = no)));
    let id = 0;
    const waiting = new Map();
    const heard = [];
    socket.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (!m.id) return void heard.push(m);
      waiting.get(m.id)?.(m);
      waiting.delete(m.id);
    };
    const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
      const n = ++id;
      const late = setTimeout(() => no(new Error(`${method} took too long`)), 60_000);
      waiting.set(n, (m) => (clearTimeout(late), m.error ? no(new Error(`${method}: ${m.error.message}`)) : ok(m.result)));
      socket.send(JSON.stringify({ id: n, method, params, sessionId }));
    });

    async function visit(url, scripts) {
      const { targetId } = await send("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
      const tell = (method, params) => send(method, params, sessionId);
      await Promise.all([tell("Page.enable"), tell("Runtime.enable")]);
      await tell("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      if (!scripts) await tell("Emulation.setScriptExecutionDisabled", { value: true });
      heard.length = 0;
      await tell("Page.navigate", { url });
      const until = Date.now() + 45_000;
      while (Date.now() < until && !heard.some((m) => m.sessionId === sessionId && m.method === "Page.loadEventFired")) await wait(30);
      // A busy computer loads slowly: wait until no new file has come for 1.5 seconds.
      let files = -1;
      if (scripts) for (let i = 0; i < 12; i++) {
        await wait(1500);
        const { result: { value } } = await tell("Runtime.evaluate", { expression: 'performance.getEntriesByType("resource").length', returnByValue: true });
        if (value === files) break;
        files = value;
      }
      // An entrance animation is not hidden text: let it finish.
      else await wait(1200);
      const { result, exceptionDetails } = await tell("Runtime.evaluate", { expression: scripts ? `${LOADED}.then((a) => ({ ...a, hidden: ${LOOK}.hidden }))` : LOOK, returnByValue: true, awaitPromise: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? "the page could not be read");
      const errors = heard.filter((m) => m.sessionId === sessionId && m.method === "Runtime.exceptionThrown").map((m) => (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).split("\n")[0]);
      await send("Target.closeTarget", { targetId });
      return { ...result.value, errors };
    }

    const seen = {};
    for (const p of paths) {
      try {
        seen[p] = { plain: await visit(base + p, false), loaded: await visit(base + p, true) };
      } catch (error) {
        seen[p] = { failed: error.message };
      }
    }
    socket.close();
    return seen;
  } finally {
    process.off("exit", end);
    end();
    await wait(500);
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}
