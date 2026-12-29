# Draft: privacy text for the assistant

**DRAFT for the owner and a lawyer. Not live, and not legal advice.** It is true only while the assistant's model runs on the owner's own computer. Add it to `content/<locale>/pages/privacy.mdx`, after "If you join a waiting list", on the day the assistant is switched on.

## English

> ### If you ask the assistant something
>
> Your question is answered by AI that runs on our own computer for now. We don't send it to an AI company. The chat stays in your browser, and it is cleared when you sign out. We don't save your questions or the answers. We keep one number: how many questions you asked today, so that the daily limit works.
>
> The assistant reads your journal only if you are a PRO member and ask about it. Please don't type passwords, keys or bank details. It never needs them.

## Hinglish

> ### Assistant se kuch poocha to
>
> Abhi jawaab dene wala AI hamare apne computer par chalta hai. Tumhara sawaal kisi AI company ko nahi jaata. Chat tumhare browser mein rehti hai aur sign-out karte hi saaf ho jaati hai. Na sawaal save hota hai, na jawaab. Hum bas ek ginti rakhte hain: aaj kitne sawaal pooche, taaki roz ki limit chal sake.
>
> Journal woh tabhi padhta hai jab tum PRO mein ho aur khud uske baare mein poocho. Password, key ya bank ki detail mat likhna. Use kabhi zaroorat nahi padti.

## Check before it goes live

1. **Is every sentence true in the code?** Backend confirms: no question text in the database, server logs, error reports or the model program's own logs or history. How long is the daily count kept, and what is it tied to for guests (a scrambled network address)? Add that to the table in the privacy page.
2. **If the model moves to a company** (the plan names Claude Haiku 5.5), "our own computer" becomes false. Name the company, say what it receives, how long it keeps it and in which country, and ask for consent before any journal text is sent. Do this before the switch, not after.
3. **Hosting.** Once the site is public, the host also sees network addresses. That is already in the privacy page.
4. **Distress messages** can reveal something about a person's health. Ask the lawyer whether that changes what must be said here.
