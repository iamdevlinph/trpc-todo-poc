# tRPC Todo POC

A local Todo app using React, Vite, TanStack Query, tRPC v11, Zod, Drizzle, and SQLite. The frontend infers its API types from the tRPC router. The built UI and API share one origin.

## tRPC vs. NestJS

tRPC is a library for building typed APIs. This POC mounts it on Express at `/api/trpc` and imports `AppRouter` as a type so the React client can infer the inputs and outputs of procedures like `todo.create`. NestJS is a Node.js framework for structuring a backend with modules, controllers, and dependency injection. A NestJS app can also expose a tRPC API. [tRPC quickstart](https://trpc.io/docs/quickstart) · [NestJS documentation](https://docs.nestjs.com/)

| Consideration | tRPC | NestJS with REST |
| --- | --- | --- |
| Type safety | TypeScript clients infer the API contract directly from the router, with no client code generation. A change to a procedure can surface as a client error during type checking. | The backend is typed. Clients need a way to get the API contract, such as generating a client from an [OpenAPI schema](https://docs.nestjs.com/openapi/introduction). |
| Backend structure | A small API needs little setup. You choose how to organize services, dependencies, and background jobs as the app grows. | Modules, providers, and dependency injection give teams shared conventions. Controllers and API schemas add setup for a small app. |
| API consumers | A good fit for first-party TypeScript apps. Clients need access to compatible router types to get the inference benefit. | REST endpoints and OpenAPI are easier to share with third parties and clients written in different languages. |

The Todo POC uses tRPC because the frontend and API live in one TypeScript project and the goal is to demonstrate type inference across the network.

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
