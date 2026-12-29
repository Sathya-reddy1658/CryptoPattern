# Prompt 2: Frontend and design (start after the setup session says "Scaffold ready")

You are designing and building the public website for Crypto Pattern, a crypto education site for Indian beginners.

**First, read both of these fully:**
1. `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/build/00-shared-brief.md` (rules, stack, folder ownership, API contracts)
2. `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/reports/Indian crypto trader psychology.md`, plus `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/research_notes/Indian crypto trader psychology/design_motion_gamification.md`

The git repo is `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/` (already on GitHub) and the website app is in its `web/` folder, set up by an earlier session. Do not scaffold it again or run `git init`. Create your own git worktree of the repo on a new branch `frontend` taken from `main`, and work in that worktree's `web/` folder. If `web/` is missing on `main`, stop and tell the owner. Use mock data matching `lib/contracts/` until the backend is merged.

## What the owner wants
A website that looks crazy good and hooks Indian visitors in seconds, yet still feels professional and trustworthy. Bold motion and effects are welcome. **No scroll-story section.** The owner liked the structure of tradinggain.io but wants something more gripping and more honest. Do not copy its design, words or neon-green look.

## Design direction
- **Signature idea: candle patterns as rangoli.** India already has a pattern art everyone knows. Explore coloured powder forming candlestick patterns, and a visitor drawing in it with a finger. This is a starting point: propose something better if you find it, but give the site one memorable idea, not ten.
- Bold through colour, large type and a few striking moments on a simple layout. Research found Indians do not prefer crowded, loud pages.
- The opening animation is short, skippable and never blocks the headline. Prices, risk text and sign-up steps stay still.
- Hinglish that sounds like a friend talking, not a translation. Icons always have labels.
- Design at 360x800 first, then scale up. Show the owner two or three visual directions and let them pick before building everything.

## Pages and features
1. **Homepage:** the hook, then "play before you sign up": the candle game right on the page.
2. **Guess the next candle:** real past charts, 10-second rounds, streaks, score compared with pure chance. No prizes.
3. **"Kaunsa trader hai tu?" quiz:** 30 seconds, funny, sorts people by experience and sends them to the right lesson. Shareable result card for Instagram, with no profit claims on it.
4. **Liquidation simulator:** drag leverage up and watch a rupee account get wiped out. Reward surviving, not profit.
5. **Rupee tools:** position size calculator and a crypto tax and TDS estimator. Do not show one definitive figure for futures tax; say it is disputed.
6. **"Is this a scam?" checker:** a guided checklist for Telegram groups, apps and "experts".
7. **Academy:** lesson pages (video first, notes below), animated pattern pages, guides, glossary with one A-Z page. Each pattern page shows its real failure rate from `study/results/`.
8. **Signal log page:** built, but hidden behind the feature flag. It shows the full log, never a headline win rate.
9. **Trust pages:** About (owner's real story placeholder), Method, Corrections, official handles ("we never message you first, we never hold your money"), Privacy, Terms, Risk.
10. Language switch, sign-in, progress and streak display.

## Quality bar
- Meets the performance targets in the shared brief; test on a throttled mid-range phone profile and report the numbers.
- Keyboard accessible, readable contrast, works with reduced motion.
- Every page works with JavaScript slow or animation off: text first.
- No dark patterns: no fake countdowns, fake scarcity or fake activity.

## Not in scope
Database, API, admin panel, writing lesson content, SEO files, the mobile app, payments.

## Finish
Run the site, check every page at phone and desktop sizes yourself, fix what you find, then write `docs/handover-frontend.md` with screenshots and measured load numbers.
