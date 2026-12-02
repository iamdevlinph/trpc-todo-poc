import { initTRPC, TRPCError } from '@trpc/server';
import { desc, eq, sql } from 'drizzle-orm';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import { z } from 'zod';
import { todos } from './schema.ts';

const t = initTRPC.context<{ db: LibSQLDatabase }>().create();
const todoId = z.object({ id: z.uuid() });
const title = z.string().trim().min(1, 'Enter a title.').max(200);

function requireTodo<T>(rows: T[]): T {
  const todo = rows[0];
  if (!todo) throw new TRPCError({ code: 'NOT_FOUND', message: 'This task no longer exists.' });
  return todo;
}

export const appRouter = t.router({
  todo: t.router({
    list: t.procedure.query(({ ctx }) =>
      ctx.db.select().from(todos).orderBy(desc(todos.createdAt), desc(todos.id)).all(),
    ),
    create: t.procedure.input(z.object({ title })).mutation(async ({ ctx, input }) => {
      const now = new Date();
      return requireTodo(await ctx.db.insert(todos).values({
        id: crypto.randomUUID(),
        title: input.title,
        createdAt: now,
        updatedAt: now,
      }).returning());
    }),
    update: t.procedure.input(todoId.extend({ title })).mutation(async ({ ctx, input }) =>
      requireTodo(await ctx.db.update(todos)
        .set({ title: input.title, updatedAt: new Date() })
        .where(eq(todos.id, input.id))
        .returning()),
    ),
    toggle: t.procedure.input(todoId).mutation(async ({ ctx, input }) =>
      requireTodo(await ctx.db.update(todos)
        .set({ completed: sql`not ${todos.completed}`, updatedAt: new Date() })
        .where(eq(todos.id, input.id))
        .returning()),
    ),
    delete: t.procedure.input(todoId).mutation(async ({ ctx, input }) =>
      requireTodo(await ctx.db.delete(todos)
        .where(eq(todos.id, input.id))
        .returning({ id: todos.id })),
    ),
  }),
});

export type AppRouter = typeof appRouter;
