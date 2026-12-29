# Website app

Next.js (App Router), TypeScript, Tailwind CSS and Drizzle ORM. Needs Node 20.9 or newer.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
npm start
npm run lint
```

Each folder has a README naming the session that owns it. Notes for all sessions:

- `app/layout.tsx` is not in the shared brief's ownership table. Treat it as the frontend session's file; others should ask through `docs/requests/`.
- Next.js 16 renamed `middleware.ts` to `proxy.ts` and deprecated the old name. Where the brief says `middleware.ts`, the backend session should create `proxy.ts`.
- Import shared types with `import type { ... } from "@/lib/contracts"`.
