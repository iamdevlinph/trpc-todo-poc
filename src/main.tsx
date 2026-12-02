import { QueryClient, QueryClientProvider, useMutation, useQuery } from '@tanstack/react-query';
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import { createTRPCContext } from '@trpc/tanstack-react-query';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { AppRouter } from '../server/router.ts';
import './styles.css';

const { TRPCProvider, useTRPC } = createTRPCContext<AppRouter>();
const trpcClient = createTRPCClient<AppRouter>({ links: [httpBatchLink({ url: '/api/trpc' })] });
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

function App() {
  const trpc = useTRPC();
  const [title, setTitle] = useState('');
  const [edit, setEdit] = useState<{ id: string; title: string } | null>(null);
  const [error, setError] = useState('');
  const list = useQuery(trpc.todo.list.queryOptions());
  const refresh = () => queryClient.invalidateQueries({ queryKey: trpc.todo.list.queryKey() });
  const options = {
    onMutate: () => setError(''),
    onError: (error: { message: string }) => setError(error.message),
    onSuccess: refresh,
  };
  const create = useMutation(trpc.todo.create.mutationOptions({
    ...options,
    onSuccess: () => { setTitle(''); return refresh(); },
  }));
  const update = useMutation(trpc.todo.update.mutationOptions({
    ...options,
    onSuccess: () => { setEdit(null); return refresh(); },
  }));
  const remove = useMutation(trpc.todo.delete.mutationOptions(options));
  const toggle = useMutation(trpc.todo.toggle.mutationOptions(options));
  const pending = create.isPending || update.isPending || remove.isPending || toggle.isPending;
  const todos = list.data ?? [];
  const completed = todos.filter((todo) => todo.completed).length;

  return (
    <main className="mx-auto max-w-xl px-5 py-12 sm:py-20">
      <h1 className="font-serif text-4xl font-semibold tracking-tight text-stone-950">Todo POC</h1>
      {list.data && (
        <p className="mt-3 text-sm text-stone-600" aria-live="polite">
          {todos.length - completed} remaining · {completed} completed
        </p>
      )}

      <form className="mt-7 flex items-end gap-2" onSubmit={(event) => {
        event.preventDefault();
        if (title.trim() && !pending) create.mutate({ title });
      }}>
        <div className="min-w-0 flex-1">
          <label className="mb-1 block text-sm font-medium" htmlFor="new-task">New task</label>
          <input id="new-task" className="field w-full" value={title} required maxLength={200}
            onChange={(event) => setTitle(event.target.value)} disabled={create.isPending} />
        </div>
        <button className="primary" type="submit" disabled={pending || !title.trim()}>Add</button>
      </form>

      {error && <p className="mt-4 text-sm text-red-800" role="alert">{error}</p>}
      <section className="mt-7 rounded-xl border border-stone-300 bg-white" aria-label="Tasks">
        {list.isPending && <p className="p-4 text-stone-600" role="status">Loading tasks…</p>}
        {list.isError && (
          <div className="flex flex-wrap items-center gap-2 p-4 text-red-800">
            <p role="alert">Couldn’t load tasks.</p>
            <button type="button" onClick={() => void list.refetch()}>Retry</button>
          </div>
        )}
        {list.isSuccess && !todos.length && <p className="p-4 text-stone-600">No tasks yet.</p>}
        {todos.length > 0 && (
          <ul className="divide-y divide-stone-200">
            {todos.map((todo) => (
              <li className="p-3" key={todo.id}>
                {edit?.id === todo.id ? (
                  <form className="flex flex-wrap gap-2" onSubmit={(event) => {
                    event.preventDefault();
                    if (edit.title.trim() && !pending) update.mutate({ id: todo.id, title: edit.title });
                  }}>
                    <input className="field min-w-0 flex-1" aria-label="Edit task title" autoFocus
                      value={edit.title} maxLength={200} required disabled={pending}
                      onChange={(event) => setEdit({ id: todo.id, title: event.target.value })} />
                    <button className="primary" type="submit" disabled={pending || !edit.title.trim()}>Save</button>
                    <button type="button" disabled={pending} onClick={() => setEdit(null)}>Cancel</button>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex min-w-0 flex-1 basis-40 items-center gap-2">
                      <input className="size-5 shrink-0 accent-emerald-800" type="checkbox"
                        checked={todo.completed} disabled={pending}
                        onChange={() => toggle.mutate({ id: todo.id })} />
                      <span className={todo.completed ? 'wrap-anywhere text-stone-500 line-through' : 'wrap-anywhere'}>
                        {todo.title}
                      </span>
                    </label>
                    <div className="ml-auto flex">
                      <button type="button" disabled={pending} onClick={() => setEdit({ id: todo.id, title: todo.title })}>
                        Edit
                      </button>
                      <button className="text-red-800" type="button" disabled={pending} onClick={() => {
                        if (window.confirm('Delete this task?')) remove.mutate({ id: todo.id });
                      }}>Delete</button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing app root.');

createRoot(root).render(
  <QueryClientProvider client={queryClient}>
    <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
      <App />
    </TRPCProvider>
  </QueryClientProvider>,
);
