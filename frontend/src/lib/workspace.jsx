import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiBase, createApi, devUser, supabaseConfig } from '../services/api.js';
import { createDemoApi } from '../services/demo.js';

const Workspace = createContext(null);

export function useQuery(loader, refreshKey = 0) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ loader: null });
  const reload = useCallback(() => setVersion((value) => value + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    if (loader) {
      Promise.resolve().then(() => loader(controller.signal)).then(
        (data) => { if (!controller.signal.aborted) setResult({ loader, version, data }); },
        (error) => { if (!controller.signal.aborted) setResult({ loader, version, error }); },
      );
    }
    return () => controller.abort();
  }, [loader, version, refreshKey]);
  const current = result.loader === loader;
  return { data: current ? result.data : undefined, error: current ? result.error : undefined, loading: !!loader && !current, reload };
}

export function WorkspaceProvider({ children }) {
  const [mode, setMode] = useState(apiBase ? 'live' : 'demo');
  const [auth, setAuth] = useState({ loading: Boolean(apiBase && supabaseConfig && !devUser), client: null, session: null });
  const [selection, setSelection] = useState('');
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    if (!apiBase || !supabaseConfig || devUser) return;
    let unsub;
    let active = true;
    import('@supabase/supabase-js').then(({ createClient }) => {
      if (!active) return;
      const client = createClient(...supabaseConfig);
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        if (active) setAuth({ loading: false, client, session });
      });
      unsub = data.subscription;
    }).catch((error) => {
      if (active) setAuth({ loading: false, client: null, session: null, error });
    });
    return () => { active = false; unsub?.unsubscribe(); };
  }, []);

  const demo = useMemo(() => createDemoApi(), []);
  const token = auth.session?.access_token;
  const ready = mode === 'demo' || Boolean(devUser || token);
  const api = useMemo(() => mode === 'demo' ? demo : createApi({ token, devUserId: devUser }), [mode, demo, token]);
  const shopLoader = useMemo(() => ready ? (signal) => api.shops(signal) : null, [api, ready]);
  const shops = useQuery(shopLoader, revision);
  const shop = shops.data?.find(({ id }) => id === selection) ?? shops.data?.[0];
  const setShop = (id) => setSelection(id);
  const chooseMode = (next) => { setSelection(''); setMode(next); };
  return <Workspace.Provider value={{ api, mode, chooseMode, auth, ready, shops, shop, setShop, revision, refresh, liveAvailable: Boolean(apiBase) }}>{children}</Workspace.Provider>;
}

export const useWorkspace = () => useContext(Workspace);

export function useShopQuery(...endpoints) {
  const { api, shop, revision } = useWorkspace();
  const id = shop?.id;
  const key = endpoints.join(',');
  const loader = useMemo(() => id ? (signal) => Promise.all(key.split(',').map((endpoint) => api[endpoint](id, signal))) : null, [api, id, key]);
  return useQuery(loader, revision);
}
