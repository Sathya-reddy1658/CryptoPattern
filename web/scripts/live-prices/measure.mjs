/*
 * Measures free public price feeds from this computer. No keys, no accounts.
 *   node scripts/live-prices/measure.mjs [seconds] [feed,feed]
 * Delay = our clock minus the exchange's own trade time, corrected with an NTP offset passed as CLOCK_OFFSET_MS.
 */
const SECONDS = Number(process.argv[2] ?? 60);
const ONLY = process.argv[3]?.split(",");
const OFFSET = Number(process.env.CLOCK_OFFSET_MS ?? 0);
const COINS = ["BTC", "ETH", "SOL", "INJ"];
const j = JSON.stringify;

/** open: messages to send. read: [coin, exchange time in ms][] from one message. */
const FEEDS = {
  "binance-vision": {
    url: `wss://data-stream.binance.vision/stream?streams=${COINS.map((c) => `${c.toLowerCase()}usdt@aggTrade`).join("/")}`,
    open: [],
    read: (m) => (m.data?.e === "aggTrade" ? [[m.data.s.replace("USDT", ""), m.data.T]] : []),
  },
  "binance-main": {
    url: `wss://stream.binance.com:443/stream?streams=${COINS.map((c) => `${c.toLowerCase()}usdt@aggTrade`).join("/")}`,
    open: [],
    read: (m) => (m.data?.e === "aggTrade" ? [[m.data.s.replace("USDT", ""), m.data.T]] : []),
  },
  bybit: {
    url: "wss://stream.bybit.com/v5/public/spot",
    open: [{ op: "subscribe", args: COINS.map((c) => `publicTrade.${c}USDT`) }],
    read: (m) => (m.topic?.startsWith("publicTrade") ? m.data.map((t) => [t.s.replace("USDT", ""), t.T]) : []),
  },
  okx: {
    url: "wss://ws.okx.com:8443/ws/v5/public",
    open: [{ op: "subscribe", args: COINS.map((c) => ({ channel: "trades", instId: `${c}-USDT` })) }],
    read: (m) => (m.arg?.channel === "trades" && m.data ? m.data.map((t) => [t.instId.split("-")[0], Number(t.ts)]) : []),
  },
  "coinbase-exchange": {
    url: "wss://ws-feed.exchange.coinbase.com",
    open: [{ type: "subscribe", product_ids: COINS.map((c) => `${c}-USD`), channels: ["matches"] }],
    read: (m) => (m.type === "match" ? [[m.product_id.split("-")[0], Date.parse(m.time)]] : []),
  },
  kraken: {
    url: "wss://ws.kraken.com/v2",
    open: [{ method: "subscribe", params: { channel: "trade", symbol: COINS.map((c) => `${c}/USD`), snapshot: false } }],
    read: (m) => (m.channel === "trade" && m.type === "update" ? m.data.map((t) => [t.symbol.split("/")[0], Date.parse(t.timestamp)]) : []),
  },
  bitget: {
    url: "wss://ws.bitget.com/v2/ws/public",
    open: [{ op: "subscribe", args: COINS.map((c) => ({ instType: "SPOT", channel: "trade", instId: `${c}USDT` })) }],
    read: (m) => (m.action === "update" && m.data ? m.data.map((t) => [m.arg.instId.replace("USDT", ""), Number(t.ts)]) : []),
  },
  gate: {
    url: "wss://api.gateio.ws/ws/v4/",
    open: [{ time: 1, channel: "spot.trades", event: "subscribe", payload: COINS.map((c) => `${c}_USDT`) }],
    read: (m) => (m.event === "update" ? [[m.result.currency_pair.split("_")[0], Number(m.result.create_time_ms)]] : []),
  },
  hyperliquid: {
    url: "wss://api.hyperliquid.xyz/ws",
    open: COINS.map((coin) => ({ method: "subscribe", subscription: { type: "trades", coin } })),
    read: (m) => (m.channel === "trades" ? m.data.map((t) => [t.coin, t.time]) : []),
  },
  "crypto-com": {
    url: "wss://stream.crypto.com/exchange/v1/market",
    open: [{ id: 1, method: "subscribe", params: { channels: COINS.map((c) => `trade.${c}_USDT`) } }],
    read: (m) => (m.result?.channel === "trade" && m.method !== "subscribe" ? [] : (m.result?.data ?? []).map((t) => [m.result.instrument_name?.split("_")[0], t.t])),
    pong: (m) => (m.method === "public/heartbeat" ? { id: m.id, method: "public/respond-heartbeat" } : null),
  },
};

const pick = (list, q) => list.length ? Math.round([...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))]) : null;

/** Opens the feed once and waits for its first trade in any coin. */
function firstPrice(feed) {
  return new Promise((done) => {
    const start = performance.now();
    const ws = new WebSocket(feed.url);
    let opened = null;
    const end = (value) => { clearTimeout(timer); try { ws.close(); } catch {} done(value); };
    const timer = setTimeout(() => end({ opened, first: null }), 15_000);
    ws.onopen = () => { opened = performance.now() - start; feed.open.forEach((m) => ws.send(j(m))); };
    ws.onmessage = ({ data }) => { try { if (feed.read(JSON.parse(data)).length) end({ opened, first: performance.now() - start }); } catch {} };
    ws.onerror = () => end({ opened, first: null });
  });
}

async function run(name, feed) {
  const starts = [];
  for (let i = 0; i < 5; i++) starts.push(await firstPrice(feed));
  const stats = Object.fromEntries(COINS.map((c) => [c, { trades: 0, delays: [], messages: 0 }]));
  let drops = 0, longestGap = 0, last = null;
  const began = Date.now();
  await new Promise((done) => {
    let ws;
    const open = () => {
      ws = new WebSocket(feed.url);
      ws.onopen = () => feed.open.forEach((m) => ws.send(j(m)));
      ws.onmessage = ({ data }) => {
        const now = Date.now();
        let m;
        try { m = JSON.parse(data); } catch { return; }
        const reply = feed.pong?.(m);
        if (reply) ws.send(j(reply));
        const rows = feed.read(m);
        if (rows.length) { if (last) longestGap = Math.max(longestGap, now - last); last = now; }
        for (const c of new Set(rows.map((r) => r[0]))) if (stats[c]) stats[c].messages++;
        for (const [c, t] of rows) if (stats[c]) { stats[c].trades++; stats[c].delays.push(now + OFFSET - t); }
      };
      ws.onclose = () => { if (Date.now() - began < SECONDS * 1000) { drops++; setTimeout(open, 250); } };
    };
    open();
    setTimeout(() => { ws.onclose = null; ws.close(); done(); }, SECONDS * 1000);
  });
  return {
    feed: name,
    connectMs: pick(starts.map((s) => s.opened).filter(Boolean), 0.5),
    firstPriceMs: starts.map((s) => s.first && Math.round(s.first)),
    drops, longestGapMs: longestGap,
    coins: Object.fromEntries(COINS.map((c) => [c, { updatesPerSec: +(stats[c].messages / SECONDS).toFixed(2), delayP50: pick(stats[c].delays, 0.5), delayP95: pick(stats[c].delays, 0.95) }])),
  };
}

const chosen = Object.entries(FEEDS).filter(([n]) => !ONLY || ONLY.includes(n));
const results = await Promise.all(chosen.map(([n, f]) => run(n, f)));
console.log(j({ at: new Date().toISOString(), seconds: SECONDS, clockOffsetMs: OFFSET, results }, null, 1));
process.exit(0);
