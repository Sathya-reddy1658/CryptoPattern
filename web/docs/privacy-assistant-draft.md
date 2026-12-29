# Draft: privacy text for the assistant

**DRAFT for the owner and a lawyer. Not live, and not legal advice.** Since 29 December 2026 this text is also in `content/<locale>/pages/privacy.mdx`. That page is itself a draft: search engines may not have it, and the owner and a lawyer must approve it before launch. The assistant uses the Claude API, chosen by the owner on 29 December 2026. This text must be in `content/<locale>/pages/privacy.mdx`, after "If you join a waiting list", **before any visitor can use the assistant.**

## English

> ### If you ask the assistant something
>
> The answers are written by Claude, an AI made by a company called Anthropic. To get an answer we send Anthropic your question, the recent messages in that chat, and the parts of our lessons that match. We also send the title of the page you are on, any text you selected on it, and the details of a signal on that page if you are allowed to see it. For PRO members that can include the other open signals.
>
> We never add your name, email or account number. We try to remove emails, phone numbers, cards and similar details from what you type, but we can miss some. So please leave out names, passwords, keys and bank details.
>
> **Your journal is separate.** If a PRO member asks about their own trades, we ask first, every time. Say no and nothing is sent.
>
> **What we keep:** one number, how many questions you asked today. Not the words. It is stored under a scrambled code and removed by the next day's clean-up. The chat stays in your browser and is cleared when you sign out. If you have no account, a small cookie remembers for 30 days that you accepted this and confirmed your age. We set it only after you accept.
>
> **What Anthropic keeps:** it says it deletes questions and answers sent this way within 30 days. If its safety systems flag something as breaking its rules, it can keep that text for up to 2 years and the safety scores for up to 7 years. It can also keep data longer where the law requires it. It says it does not use this data to train its AI by default. [Read Anthropic's own page](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data).
>
> The assistant is for people who are 18 or older. Before your first question we ask you to confirm that.
>
> The assistant is AI and can be wrong. Check its facts yourself before you act on them.

**Row for the companies table:** `| Anthropic | Writes the assistant's answers | Your question, that chat, matching lesson text, page and signal details, and journal entries only if you say yes |`

## Hinglish

> ### Assistant se kuch poocha to
>
> Jawaab Claude likhta hai, jo Anthropic naam ki company ka AI hai. Jawaab ke liye hum Anthropic ko tumhara sawaal, usi chat ke pichhle message, aur hamare lesson ka milta hua hissa bhejte hain. Saath mein us page ka naam jahan tum ho, wahan jo text tumne select kiya, aur us page ke signal ki detail, agar woh tumhare liye khula hai. PRO mein baaki open signal bhi ja sakte hain.
>
> Tumhara naam, email ya account number hum kabhi nahi jodte. Tumhare likhe hue mein se email, phone, card jaisi cheezein hatane ki koshish karte hain, par kuch chhoot sakta hai. Isliye naam, password, key ya bank ki detail mat likhna.
>
> **Journal alag hai.** PRO member apne trade ke baare mein pooche to hum har baar pehle poochte hain. Nahi bola to kuch nahi jaata.
>
> **Hum kya rakhte hain:** ek ginti, aaj kitne sawaal pooche. Shabd nahi. Yeh ginti ek chhupe hue code ke saath rehti hai aur agle din ki safai mein hat jaati hai. Chat tumhare browser mein rehti hai aur sign-out par saaf ho jaati hai. Account nahi hai to ek chhoti cookie 30 din yaad rakhti hai ki tumne yeh maana aur apni umar batayi. Woh tumhari haan ke baad hi lagti hai.
>
> **Anthropic kya rakhta hai:** uska kehna hai ki aise bheje gaye sawaal aur jawaab 30 din ke andar delete ho jaate hain. Uska safety system kisi cheez ko rule ke khilaaf maane to woh text 2 saal tak aur safety score 7 saal tak rakh sakta hai. Kanoon maange to aur zyada bhi. Uske hisaab se is data se AI ko aam taur par train nahi kiya jaata. [Anthropic ka apna page padho](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data).
>
> Assistant sirf 18 saal ya usse upar walon ke liye hai. Pehle sawaal se pehle hum yeh poochte hain.
>
> Assistant AI hai aur galat ho sakta hai. Uski baat par kuch karne se pehle khud check karo.

**Table ki line:** `| Anthropic | Assistant ke jawaab likhna | Tumhara sawaal, woh chat, lesson ka milta hissa, page aur signal ki detail, aur journal sirf tumhari haan ke baad |`

## Where the facts come from

Read on 29 December 2026. Check them again on launch day.

| Statement | Source |
|---|---|
| Deleted within 30 days. Flagged text up to 2 years, scores up to 7 years. Longer if the law requires it | [Anthropic: how long data is stored](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data), dated 1 July 2026 |
| Not used for training by default. Sending feedback through Anthropic's own buttons is an exception | [Anthropic: model training](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training), dated 18 August 2026 |
| Users must be told that facts need checking | [Commercial terms](https://www.anthropic.com/legal/commercial-terms), section D.3 |
| Users must be told that they are talking to AI, at least at the start of each chat or in the panel | [Usage policy](https://www.anthropic.com/legal/aup), effective 8 December 2026 |
| A personal recommendation to buy, sell or hold needs review by a qualified person. General education does not | Same usage policy |
| India is supported | [Supported regions](https://www.anthropic.com/supported-countries) |

## Questions to settle before it goes live

1. **Checked with Backend on 29 December 2026:** their code sends no name, email, account number or user id field, and their tests confirm that no question or answer text is kept in our database, logs or error reports. The journal question appears every time. Check again if the code changes.
2. **Where is the data processed?** The pages we read did not say. The lawyer may need this for data leaving India. Anthropic's list of its own suppliers is at [anthropic.com/subprocessors](https://www.anthropic.com/subprocessors), not read yet.
3. **Under 18s.** Guests also confirm that they are 18 or older, in the same tap as the notice before the first question. This is a statement by the visitor, not a check. Ask the lawyer whether it is enough. The server refuses a guest's question without it, and the guest cookie remembers the answer.
4. **The model.** The plan uses Claude Haiku 5.5. Some other Claude models have their own data rules, so check again if the model changes.
5. **Journal and distress messages** can reveal money trouble or health. Ask the lawyer what that changes.

# Draft: live prices

Same status: **a draft for the owner and a lawyer, not live.** Needed before the public can open a page with live prices, with or without the assistant. Checked by the paper trading session: see its rows in `docs/data-map.md`.

> ### Live prices
>
> On pages with live prices, your browser connects directly to the crypto exchange Binance, or to Bybit when Binance cannot be reached. They can see your network address, your browser type and which coins you look at, even if you have no account here. We do not send them your name, email, account or trades. If you have used their websites before, your browser may also send them cookies they set then.

Hinglish:

> ### Live price
>
> Jin page par live price hota hai, wahan tumhara browser seedha Binance se judta hai, ya Bybit se jab Binance na mile. Unhe tumhara network address, browser ka type, aur tum kaunse coin dekh rahe ho, yeh dikh sakta hai, chahe yahan tumhara account na ho. Hum unhe tumhara naam, email, account ya trades nahi bhejte. Agar tum unki website pehle use kar chuke ho, to browser unki purani cookies bhi bhej sakta hai.
