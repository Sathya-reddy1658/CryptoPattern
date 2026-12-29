import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { searchPassages } from "@/db/schema";
import type { Locale } from "@/lib/contracts";
import { searchReady } from "./build";

export interface Hit extends Record<string, unknown> {
  path: string;
  title: string;
  heading: string;
  body: string;
}

/** Hindi words in Latin letters that carry no meaning for a search. Postgres already leaves out the English ones. */
const SMALL_WORDS = new Set(
  "hai hain ho hota hoti hote hua hui kya kyu kyun kaise kaisa kaun kaunsa kaunsi kitna kitni kitne kab kahan ka ki ke ko se mein me par pe aur ya bhi toh to na nahi nahin mat yeh ye yah woh wo is us isko usko iska uska mera meri mere mujhe tum tumhara aap aapka apna apne karo karu karun karna karte kar raha rahe rahi batao bataye samjhao samjha matlab kuch koi sab bas ek hi jo agar please sir bhai".split(
    " ",
  ),
);
/** English words that ask, but say nothing about what is asked. */
const ASKING = new Set(
  "explain matter matters much many work works mean means meaning difference different simple simpler simply words tell give show example examples please understand help know want need use used using get like really exactly thing things page lesson vs crypto trading farak fark tarah aasaan asan bhasha kaam karta karti kehte".split(" "),
);
const SHORT_FORMS: Record<string, string> = { sl: "stop loss", tp: "target", ta: "chart", rr: "risk reward", dca: "average", ob: "order block", fvg: "fair value gap", ma: "moving average", btc: "bitcoin", liq: "liquidation", candle: "candlestick", candles: "candlestick", fee: "costs", fees: "costs", taxed: "tax tds" };

function wordsOf(question: string): string {
  const all = question
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(" ")
    .filter((w) => w && !SMALL_WORDS.has(w))
    .slice(0, 60);
  const telling = all.filter((w) => !ASKING.has(w));
  // "Meaning?" alone is still better than nothing.
  return (telling.length > 0 ? telling : all)
    .map((w) => (SHORT_FORMS[w] ? `${w} ${SHORT_FORMS[w]}` : w))
    .join(" ");
}

/**
 * The best passages for a question, best first. A rare word counts more than a common one, so "liquidation" beats
 * "price". A page named after the words asked for beats a page that only uses them. `pro` must come from the server's own PRO check: without it, PRO text is not even looked at.
 */
export async function search(
  question: string,
  locale: Locale,
  { pro, page, limit = 5 }: { pro: boolean; page?: string; limit?: number },
): Promise<Hit[]> {
  await searchReady();
  const { rows } = await getDb().execute<Hit>(sql`
    with pool as (
      select * from ${searchPassages} where locale = ${locale} and (access = 'free' or ${pro}::boolean)
    ),
    terms as (
      select quote_literal(word)::tsquery as term from unnest(tsvector_to_array(to_tsvector('english', ${wordsOf(question)}))) word
    ),
    weights as (
      select term, ln(1 + (select count(*) from pool)::float / (1 + (select count(*) from pool where words @@ term))) as weight from terms
    ),
    scored as (
      select pool.id, pool.path, pool.title, pool.heading, pool.body,
        sum(weight * weight * ts_rank('{0.2, 0.4, 0.6, 1}', words, term, 1))
          * (1 + 3 * sum(case when to_tsvector('english', replace(regexp_replace(pool.path, '^.*/', ''), '-', ' ')) @@ term then weight else 0 end) / (select sum(weight) from weights))
          * case when pool.path = ${page ?? ""} then 1.6 else 1 end as score
      from pool join weights on words @@ term
      group by pool.id, pool.path, pool.title, pool.heading, pool.body
    ),
    ranked as (select *, row_number() over (partition by path order by score desc, id) as place from scored)
    select path, title, heading, body from ranked where place <= 2 order by score desc, id limit ${limit}`);
  return rows;
}

/** The first part of each of these pages, in the same order: that is where a page says what the thing is. */
export async function pageLeads(paths: string[], { pro }: { pro: boolean }): Promise<Hit[]> {
  if (paths.length === 0) return [];
  const { rows } = await getDb().execute<Hit>(sql`
    select distinct on (path) path, title, heading, body from ${searchPassages}
    where path in ${paths} and (access = 'free' or ${pro}::boolean)
    order by path, access desc, position`);
  return rows.sort((a, b) => paths.indexOf(a.path) - paths.indexOf(b.path));
}

/** The start of one page, for "explain this". */
export async function pageStart(path: string, { pro, limit = 3 }: { pro: boolean; limit?: number }): Promise<Hit[]> {
  await searchReady();
  const { rows } = await getDb().execute<Hit>(sql`
    select path, title, heading, body from ${searchPassages}
    where path = ${path} and (access = 'free' or ${pro}::boolean)
    order by access desc, position limit ${limit}`);
  return rows;
}
