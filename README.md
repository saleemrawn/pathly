# Pathly

Pathly finds job postings, ranks them against your background with reasons, and helps you through each application. It runs on your own computer.

It is being built one feature at a time. So far you can add jobs by hand, save the ones that interest you, and follow each application through its stages. [SPEC.md](SPEC.md) describes the plan and tracks progress.

## Run it

You need [Docker](https://docs.docker.com/get-started/get-docker/) 28 or later, with Docker Compose. Older versions can let other computers on your network open the app.

```sh
docker compose up
```

The first start takes a few minutes. When you see `Pathly is running`, open http://localhost:4000. Use that address exactly, because Pathly refuses requests sent to any other name. Only your computer can reach it.

Press Ctrl+C to stop. Your data is kept for next time.

- After updating the code, run `docker compose up --build`.
- **`docker compose down --volumes` deletes all your data.** Plain `docker compose down` does not.

## Develop

You need Node.js 22.12 or later and PostgreSQL 15 or later.

1. Install the libraries:

   ```sh
   npm install
   ```

2. Create two databases, one for the app and one for the tests:

   ```sh
   createdb pathly
   createdb pathly_test
   ```

3. Copy `apps/api/.env.example` to `apps/api/.env` and fill in both addresses.

4. Create the tables, then start the app:

   ```sh
   npm run db:migrate
   npm run dev
   ```

5. Open http://localhost:5173.

Stop the Docker version first, because both use port 4000.

## Test

**The tests empty the database in `DATABASE_URL_TEST`.** They refuse to start if it has the same name as the one in `DATABASE_URL`, or if its name doesn't have the word "test" in it.

```sh
npm test               # unit and API tests
npm run test:e2e       # browser tests, on the built app
npm run test:coverage  # fails below 80%
npm run lint
npm run typecheck
npm run format:check
```

Before the first browser test, run `npx playwright install chromium`.

## Layout

| Folder            | Contents                                    |
| ----------------- | ------------------------------------------- |
| `apps/web`        | The web app: React, Vite and TanStack Query |
| `apps/api`        | The server: Express and Prisma              |
| `packages/shared` | Types and validation used by both           |
| `e2e`             | Browser tests                               |
