import { createApp } from './app.ts';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
const { app, closeDatabase } = await createApp(process.env.DB_PATH ?? 'data/todos.db');
const server = app.listen(port, host, () => console.log(`Todo POC listening on http://${host}:${port}`));
server.on('close', closeDatabase);
