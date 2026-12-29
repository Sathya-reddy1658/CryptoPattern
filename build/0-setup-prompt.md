# Prompt 0: Project setup only (run this first, alone)

You are setting up the empty project for Crypto Pattern, a crypto education website. Three other sessions will build inside it afterwards. Your job is ONLY the setup. Do not build features, pages, database tables or content.

**First, read:** `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/build/00-shared-brief.md` (tech stack, folder ownership, shared contracts).

## What already exists (do not redo or overwrite)
- `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/` is ALREADY a git repo on branch `main`, with a first commit and a remote `origin` on GitHub. Do not run `git init`, do not change the remote, and do not rewrite history.
- It already holds `README.md`, `build/` (prompts), `reports/` and `research_notes/`. Leave their contents as they are.

## Layout
The website app lives in a `web/` subfolder of this repo: `/Users/amarendarreddyamudala/Desktop/Crypto Pattern/web/`. It is a normal folder inside the existing repo, NOT a separate repo. Never create a `.git` inside `web/`. Where the shared brief says "repo folder", it means this `web/` app folder; the git root is one level up.

## Do this
1. Run `git status` and `git remote -v` first and confirm the above. If `web/` already has files, stop and tell the owner instead of overwriting.
2. Scaffold Next.js (App Router) with TypeScript and Tailwind into `web/`. If the scaffolding tool creates its own git repo there, remove that nested `.git` straight away. Add Drizzle ORM as a dependency, with no tables yet. Check current official docs for versions; do not rely on memory.
3. Inside `web/`, create every folder named in the shared brief's ownership table, each with a one-line README saying which session owns it.
4. Write the shared TypeScript types in `web/lib/contracts/` for the content frontmatter, the pattern study output and the API routes listed in the shared brief. Types only, no logic.
5. Add `web/config/brand.ts` holding the working name "Crypto Pattern", tagline and social handles as placeholders.
6. Add a root `.gitignore` covering `node_modules`, build output, `.env*` files (but not `.env.example`), `.DS_Store` and worktree folders. Add `web/.env.example` with names only, no values.
7. Add to the existing root `README.md` (keep what is there): the folder layout, the three branches (`backend`, `frontend`, `content-seo`), and a note that the hosting root directory is `web/`.
8. Confirm the app installs, builds and starts with no errors from `web/`. Fix anything that fails.
9. Commit the scaffold to `main` in clear commits. Also commit `build/`, `reports/` and `research_notes/` so the build sessions can see them in their worktrees.

## Pushing to GitHub
Before any push, check whether the GitHub repo is public or private (`gh repo view --json visibility`).
- **Private:** push `main` to `origin`.
- **Public:** do NOT push. Tell the owner that `build/`, `reports/` and `research_notes/` contain their business plan and research, and ask whether to make the repo private, leave those folders out, or push anyway.

Never commit secrets. Do not deploy, and do not create any accounts or paid resources.

## Then stop
Reply with exactly this line, followed by a short summary of what you created and whether it was pushed:

**Scaffold ready: the three build sessions can start.**

Do not continue into backend, frontend or content work.
