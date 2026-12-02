# tRPC Todo POC

A local Todo app using React, Vite, TanStack Query, tRPC v11, Zod, Drizzle, and SQLite. The frontend infers its API types from the tRPC router. The built UI and API share one origin.

## Run with Docker

Start Docker Desktop or Docker Engine with Compose, then run:

```sh
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). SQLite migrations run on startup. The `todos` volume keeps tasks across container restarts and rebuilds. `docker compose down` stops the app and leaves that volume in place.

## Run with Node

Use Node 24.12+ (within Node 24) and pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Open [http://localhost:3000](http://localhost:3000). The database defaults to `data/todos.db`. Set `DB_PATH` to use a different local file.

For hot reload, run `pnpm dev` and open [http://localhost:5173](http://localhost:5173). Vite forwards tRPC requests to the local API on port 3000.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Run Vite and the local API with reload. |
| `pnpm build` | Build the frontend into `dist/`. |
| `pnpm start` | Serve the built UI and the tRPC API. |
| `pnpm typecheck` | Check strict TypeScript types. |
| `pnpm lint` | Check source code with ESLint. |
| `pnpm test` | Verify CRUD over HTTP and persistence across server restarts. |
| `pnpm db:generate` | Generate a migration after updating `server/schema.ts`. |

The app binds to localhost by default and has no authentication. The Compose port is published on localhost.
