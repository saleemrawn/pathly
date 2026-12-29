# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Pathly is a job search app that runs on its owner's computer, for one person, with no sign-in. A public demo comes later. [SPEC.md](SPEC.md) is the source of truth for behaviour, data and build order; section 12 lists the features and which are done. How to work through them (agree, build, review, stop) is in `.claude/rules/`.

## Commands

Run from the repository root.

```sh
npm run dev            # API on 4000 and Vite on 5173; open http://localhost:5173
npm run db:migrate     # create and apply a migration after editing schema.prisma
npm run build          # shared, then api, then web
scripts/with-test-db.sh npm test               # unit and API tests in every workspace
scripts/with-test-db.sh npm run test:coverage  # fails below 80%
scripts/with-test-db.sh npm run test:e2e       # Playwright; builds the app and serves it on 4100
npm run lint
npm run typecheck
npm run format:check
docker compose up --build   # the app as users run it, on http://localhost:4000

# One test file or test
scripts/with-test-db.sh npm test -w @pathly/api -- src/core/db.test.ts -t "never answers"
npm test -w @pathly/web -- src/app/app.test.tsx -t "lists only"
scripts/with-test-db.sh npm run test:e2e -- --project=phone -g "missing page"
```

Development needs PostgreSQL and `apps/api/.env`, copied from `.env.example`. API and browser tests need `DATABASE_URL_TEST` and **empty that database**.

**Always run API and browser tests through `scripts/with-test-db.sh`.** It starts a temporary PostgreSQL server, sets `DATABASE_URL_TEST` to an empty database on it, runs the command you give it (the tests apply the migrations), and then stops and deletes the server, even if the tests fail. It needs PostgreSQL's server programs on the `PATH`, but no running server, so it also works in a sandbox that can't reach `localhost:5432`. Still don't run the API and browser tests at the same time: both regenerate the Prisma client.

## Architecture

npm workspaces: `apps/web` (React, Vite), `apps/api` (Express 5, Prisma 7) and `packages/shared` (Zod schemas and the types inferred from them, used by both). In production, and in the browser tests, the API also serves the built web app, so there is one address and no CORS. In development, Vite passes `/api` to the API.

**Shared code has no build step in development.** Its `package.json` exports a custom `@pathly/source` condition pointing at `src/`. TypeScript, `tsx`, Vite and Vitest are each set up to use it; only `npm run build` output uses `dist/`.

**Imports:** the API and shared package are NodeNext, so relative imports end in `.js`. The web app uses `@/` for `src/` and no extensions. ESLint enforces the feature boundaries: a feature is imported only through its `index.ts`, and `core/` (API) and `shared/` (web) never import from features.

### API request flow

`app.ts` applies, in order: security headers, `localOnly`, then for `/api` also `sameSiteOnly`, JSON parsing and the feature routers, and last `errorHandler`.

- **`core/middleware/localOnly.ts` stands in for sign-in.** It refuses any `Host` or `Origin` not in `ALLOWED_ORIGINS`, which stops other websites and DNS rebinding. Two settings depend on it: Vite's proxy keeps `changeOrigin: false`, and `compose.yaml` publishes the port on `127.0.0.1` only. In tests, use `get`/`post` from `apps/api/test/request.ts`, which send an accepted `Host`; plain supertest gets a 403.
- **Errors:** throw `AppError(code, message)` with a message fit for the user. Codes live in `packages/shared/src/errors.ts` and their statuses in `core/errors.ts`. Anything else becomes a generic 500, or `DATABASE_UNAVAILABLE` (503) when `isDatabaseUnavailable` recognises it.
- **Logs must not contain personal data.** That is why Prisma uses `errorFormat: 'minimal'` and `errorHandler` logs only the stack.
- **`/api/health` must not use the database**, so that hosting checks don't keep the demo's database awake.

### Workspaces

Every record belongs to a `Workspace`, and every query must be limited to one. Jobs are soft-deleted, so their queries also need `deletedAt: null`; `features/jobs/jobs.service.ts` adds both in `jobsOf`, and `applicationsOf` builds on it. A local installation has a single workspace with a fixed id, created on first use by `getCurrentWorkspace()`. The demo will have one per visitor. `apps/api/test/emptyDatabase.ts` deletes only workspaces, so new tables must either cascade from `Workspace` or be added there.

### Web app

- `app/routes.tsx` nests everything in `AppLayout`, then an error page, then `WorkspaceGate`. The gate shows the loading and "can't reach the server or database" screens, so pages inside it can assume both were reachable.
- A page joins the menu by being added to `app/navItems.ts`, and only once its first feature exists.
- Fetch through `getJson` in `shared/api/client.ts` with a shared Zod schema, inside a TanStack Query hook, and save with `sendJson` or `sendDelete`. Every failure is an `ApiError` with a code.
- Jobs and applications show parts of each other, so a change to one must refresh the other's queries, whose root keys are in `shared/api/queryKeys.ts`. The `applications` feature imports from `jobs`, never the reverse.
- The board shows its changes before the server answers. It lays the pending ones over the list (`usePendingBoardChanges`) and never writes a guess to the query cache, so a failed move undoes itself.
- Show fetched data through `QueryGate`, which handles the loading, problem and "not found" screens.
- Forms use `react-hook-form` with a Zod schema that turns the typed text into the shared input type (`features/jobs/jobForm.ts`), and `useUnsavedChanges`.
- Wrap each page in `Page`, which sets its heading and the browser tab's title.
- Colours are roles defined in `index.css` (`bg-surface`, `text-ink-muted`), which switch with the system's light or dark setting. Don't use `dark:` or Tailwind's own palette.
- The content security policy forbids inline scripts, inline styles and `eval`, so a library that adds its own `<style>` element will not work. That is why the board uses Pragmatic Drag and Drop. `main.tsx` must import `configureZod` first, because Zod otherwise tries `eval` when a schema is created.

## Version constraints

- **Prisma stays on 7** (SPEC.md section 9). `latest` on npm is 8, so give the version when installing. The client is generated into `apps/api/src/generated`; import it from there, not from `@prisma/client`.
- **TypeScript stays on 6.0** until `typescript-eslint` supports 7.
- `overrides` in `package.json` replaces two packages with known vulnerabilities inside Prisma's command-line tool. After changing an override, reinstall from scratch, because npm keeps the versions already in the lockfile.
- `allowScripts` permits only Prisma's engine download. It is pinned to a version, so approve it again after updating Prisma.
