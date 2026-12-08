import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { ApiError, request } from './api';
import { ME, type Expense, type Group, type Payment } from './ledger';
import { notify } from './notify';
import { loadToken, removeToken, saveToken } from './token';

type User = { id: string; email: string; name: string; avatar?: string };
type Data = { groups: Group[]; expenses: Expense[]; payments: Payment[] };
const EMPTY: Data = { groups: [], expenses: [], payments: [] };

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** The server is the source of truth: state changes only after it has saved. */
type Actions = {
  signIn: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => Promise<void>;
  // These resolve to false, after telling the user, if nothing was saved.
  setMyName: (name: string) => Promise<boolean>;
  setMyAvatar: (avatar: string) => Promise<boolean>;
  saveGroup: (group: Group) => Promise<boolean>;
  deleteGroup: (id: string) => Promise<boolean>;
  addExpense: (expense: Omit<Expense, 'createdAt'>) => Promise<boolean>;
  updateExpense: (expense: Omit<Expense, 'createdAt'>) => Promise<boolean>;
  deleteExpense: (id: string) => Promise<boolean>;
  addPayment: (payment: Omit<Payment, 'createdAt'>) => Promise<boolean>;
  deletePayment: (id: string) => Promise<boolean>;
  clearAll: () => Promise<boolean>;
};

type Status = 'loading' | 'signedOut' | 'ready' | 'offline';

type Store = Data &
  Actions & {
    status: Status;
    /** Why the data could not be loaded, when status is 'offline'. */
    problem: string;
    saving: boolean;
    myName: string;
    /** The chosen profile icon, or empty to show initials. */
    myAvatar: string;
    email: string;
    nameOf: (groupId: string, memberId: string) => string;
  };

const StoreContext = createContext<Store | null>(null);

/** Puts the item first, or replaces the one with the same id where it is. */
function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [item, ...list];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<Data>(EMPTY);

  const token = useRef<string | null>(null);
  const busy = useRef(false);
  /** Counts changes, so a slow refresh can't overwrite something newer. */
  const version = useRef(0);

  const signOut = useCallback(async () => {
    token.current = null;
    version.current += 1;
    setUser(null);
    setData(EMPTY);
    setStatus('signedOut');
    await removeToken();
  }, []);

  const refresh = useCallback(async () => {
    const current = token.current;
    if (!current) return;
    const started = version.current;
    try {
      const [me, loaded] = await Promise.all([
        request<User>('GET', '/me', { token: current }),
        request<Data>('GET', '/data', { token: current }),
      ]);
      if (version.current !== started) return;
      setUser(me);
      setData(loaded);
      setStatus('ready');
    } catch (error) {
      if (version.current !== started) return;
      if (error instanceof ApiError && error.status === 401) return signOut();
      setProblem((error as Error).message);
      // Keep showing what is already loaded.
      setStatus((s) => (s === 'ready' ? s : 'offline'));
    }
  }, [signOut]);

  const start = useCallback(async () => {
    setStatus('loading');
    token.current = await loadToken().catch(() => null);
    if (!token.current) setStatus('signedOut');
    else await refresh();
  }, [refresh]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads once on start
    void start();
    // Pick up changes made on another device when the app comes back.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => subscription.remove();
  }, [start, refresh]);

  const actions = useMemo<Actions>(() => {
    const authenticate = async (path: string, body: object) => {
      const result = await request<{ accessToken: string; user: User }>('POST', path, { body });
      await saveToken(result.accessToken);
      token.current = result.accessToken;
      version.current += 1;
      setStatus('loading');
      await refresh();
    };

    /** Runs one save at a time; a second tap while saving does nothing. */
    const save = async (work: (token: string) => Promise<void>) => {
      if (busy.current || !token.current) return false;
      busy.current = true;
      setSaving(true);
      try {
        await work(token.current);
        version.current += 1;
        return true;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) await signOut();
        notify('Not saved', (error as Error).message);
        return false;
      } finally {
        busy.current = false;
        setSaving(false);
      }
    };

    /** Something already deleted elsewhere counts as deleted. */
    const remove = async (path: string, token: string) => {
      try {
        await request('DELETE', path, { token });
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) throw error;
      }
    };

    return {
      signIn: (email, password) => authenticate('/auth/login', { email, password }),
      register: (name, email, password) =>
        authenticate('/auth/register', { name, email, password }),
      signOut,
      retry: start,
      setMyName: (name) =>
        save(async (token) => {
          setUser(await request<User>('PATCH', '/me', { token, body: { name } }));
        }),
      setMyAvatar: (avatar) =>
        save(async (token) => {
          setUser(await request<User>('PATCH', '/me', { token, body: { avatar } }));
        }),
      saveGroup: ({ id, ...body }) =>
        save(async (token) => {
          const group = await request<Group>('PUT', `/groups/${id}`, { token, body });
          setData((d) => ({ ...d, groups: upsert(d.groups, group) }));
        }),
      deleteGroup: (id) =>
        save(async (token) => {
          await remove(`/groups/${id}`, token);
          setData((d) => ({
            groups: d.groups.filter((g) => g.id !== id),
            expenses: d.expenses.filter((e) => e.groupId !== id),
            payments: d.payments.filter((p) => p.groupId !== id),
          }));
        }),
      addExpense: (body) =>
        save(async (token) => {
          const expense = await request<Expense>('POST', '/expenses', { token, body });
          setData((d) => ({ ...d, expenses: upsert(d.expenses, expense) }));
        }),
      updateExpense: (body) =>
        save(async (token) => {
          const expense = await request<Expense>('PUT', `/expenses/${body.id}`, { token, body });
          setData((d) => ({ ...d, expenses: upsert(d.expenses, expense) }));
        }),
      deleteExpense: (id) =>
        save(async (token) => {
          await remove(`/expenses/${id}`, token);
          setData((d) => ({ ...d, expenses: d.expenses.filter((e) => e.id !== id) }));
        }),
      addPayment: (body) =>
        save(async (token) => {
          const payment = await request<Payment>('POST', '/payments', { token, body });
          setData((d) => ({ ...d, payments: upsert(d.payments, payment) }));
        }),
      deletePayment: (id) =>
        save(async (token) => {
          await remove(`/payments/${id}`, token);
          setData((d) => ({ ...d, payments: d.payments.filter((p) => p.id !== id) }));
        }),
      clearAll: () =>
        save(async (token) => {
          await request('DELETE', '/data', { token });
          setData(EMPTY);
        }),
    };
  }, [refresh, signOut, start]);

  const store = useMemo<Store>(
    () => ({
      ...data,
      ...actions,
      status,
      problem,
      saving,
      myName: user?.name ?? '',
      myAvatar: user?.avatar ?? '',
      email: user?.email ?? '',
      nameOf: (groupId, memberId) =>
        memberId === ME
          ? 'You'
          : (data.groups.find((g) => g.id === groupId)?.members.find((m) => m.id === memberId)
              ?.name ?? 'Someone'),
    }),
    [data, actions, status, problem, saving, user]
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
