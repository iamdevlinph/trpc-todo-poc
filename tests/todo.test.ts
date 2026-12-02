import { createTRPCClient, httpBatchLink, TRPCClientError } from '@trpc/client';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../server/app.ts';
import type { AppRouter } from '../server/router.ts';

async function start(databasePath: string) {
  const { app, closeDatabase } = await createApp(databasePath);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address !== 'string');
  const api = createTRPCClient<AppRouter>({
    links: [httpBatchLink({ url: `http://127.0.0.1:${address.port}/api/trpc` })],
  }).todo;
  return {
    api,
    async stop() {
      const closed = once(server, 'close');
      server.close();
      await closed;
      closeDatabase();
    },
  };
}

test('lists, creates, edits, toggles, persists, and deletes todos over HTTP', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'todo-poc-'));
  const database = join(directory, 'todos.db');
  let server: Awaited<ReturnType<typeof start>> | undefined;
  try {
    server = await start(database);
    assert.deepEqual(await server.api.list.query(), []);
    const task = await server.api.create.mutate({ title: '  Demo task  ' });
    assert.equal(task.title, 'Demo task');
    assert.equal(task.completed, false);
    assert.equal(task.createdAt, task.updatedAt);
    const edited = await server.api.update.mutate({ id: task.id, title: 'Edited task' });
    assert.equal(edited.title, 'Edited task');
    assert.equal(edited.createdAt, task.createdAt);
    assert.equal((await server.api.toggle.mutate({ id: task.id })).completed, true);
    await server.stop();
    server = undefined;

    server = await start(database);
    const [persisted] = await server.api.list.query();
    assert.equal(persisted?.id, task.id);
    assert.equal(persisted?.title, 'Edited task');
    assert.equal(persisted?.completed, true);
    assert.equal((await server.api.toggle.mutate({ id: task.id })).completed, false);
    assert.deepEqual(await server.api.delete.mutate({ id: task.id }), { id: task.id });
    assert.deepEqual(await server.api.list.query(), []);
  } finally {
    await server?.stop();
    await rm(directory, { recursive: true, force: true });
  }
});

test('rejects invalid input and reports when a task is missing', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'todo-poc-'));
  const server = await start(join(directory, 'todos.db'));
  const hasCode = (code: string) => (error: unknown) =>
    error instanceof TRPCClientError && error.data?.code === code;
  try {
    await assert.rejects(server.api.create.mutate({ title: '   ' }), hasCode('BAD_REQUEST'));
    await assert.rejects(server.api.create.mutate({ title: 'x'.repeat(201) }), hasCode('BAD_REQUEST'));
    await assert.rejects(server.api.toggle.mutate({ id: 'bad-id' }), hasCode('BAD_REQUEST'));
    await assert.rejects(server.api.delete.mutate({ id: crypto.randomUUID() }), hasCode('NOT_FOUND'));
  } finally {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  }
});
