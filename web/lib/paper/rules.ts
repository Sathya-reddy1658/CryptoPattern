/** Every number that decides how paper trading behaves. The page shows them under "How this works". */

export const START_BALANCE = "10000";
export const MAX_LEVERAGE = 20;
/** Smallest position, in USDT. */
export const MIN_POSITION = "10";
/** Waiting orders and open positions together. */
export const MAX_ACTIVE = 30;
/** Per account until it is reset. Far above real use: stops one account from filling the database. */
export const MAX_TRADES = 1000;
export const MAX_IMPORT = 60;
/** Changes to one guest trade that can be brought over. */
export const MAX_ACTIONS = 100;
export const RECENT = 50;
export const CURVE_POINTS = 400;

/** Share of the position value, each time. Usual public rates for futures on large exchanges. */
export const TAKER_FEE = "0.0005";
export const MAKER_FEE = "0.0002";
/** How much worse than the last price a market or stop order fills. */
export const SLIPPAGE = "0.0002";
/** The exchange ends a trade slightly before the money is fully gone. Same number as the site's calculators. */
export const MAINTENANCE = "0.005";

/** Candles need a moment to become final. */
export const SETTLE_MS = 2_500;

/** Market replay: how much of the past is shown before the day starts. */
export const REPLAY_BEFORE = 2 * 86_400_000;
