# CryptoPattern
# CryptoPattern

## Folder layout

| Folder | What it holds |
|---|---|
| `web/` | The website app (Next.js) |
| `build/` | Shared brief and the prompt for each build session |
| `reports/` | Research report |
| `research_notes/` | Notes behind the report |

**Hosting:** set the root directory to `web/`, not the repo root.

## Branches

Each build session works on its own branch, in its own git worktree. Only the owner merges into `main`.

| Branch | Work |
|---|---|
| `backend` | Database, accounts, API, admin |
| `frontend` | Pages, components, design |
| `content-seo` | Lessons, pattern study, SEO |

Folder ownership is listed in `build/00-shared-brief.md`.
