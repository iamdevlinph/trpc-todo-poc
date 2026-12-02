import { createClient } from '@libsql/client';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import express from 'express';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { appRouter } from './router.ts';

export async function createApp(databasePath: string) {
  const path = resolve(databasePath);
  mkdirSync(dirname(path), { recursive: true });
  const client = createClient({ url: pathToFileURL(path).href });
  const db = drizzle(client);

  try {
    await migrate(db, { migrationsFolder: fileURLToPath(new URL('../drizzle/', import.meta.url)) });
  } catch (error) {
    client.close();
    throw error;
  }

  const app = express();
  app.use('/api/trpc', createExpressMiddleware({
    router: appRouter,
    createContext: () => ({ db }),
  }));
  app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))));
  return { app, closeDatabase: () => client.close() };
}
