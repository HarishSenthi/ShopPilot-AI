import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiBase, createApi, devUser } from '../services/api.js';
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
  const liveAvailable = Boolean(apiBase && devUser);
  const [mode, setMode] = useState(liveAvailable ? 'live' : 'demo');
  const [selection, setSelection] = useState('');
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const demo = useMemo(() => createDemoApi(), []);
  const api = useMemo(() => mode === 'demo' ? demo : createApi({ devUserId: devUser }), [mode, demo]);
  const shopLoader = useMemo(() => (signal) => api.shops(signal), [api]);
  const shops = useQuery(shopLoader);
  const shop = shops.data?.find(({ id }) => id === selection) ?? shops.data?.[0];
  const setShop = (id) => setSelection(id);
  const chooseMode = (next) => { setSelection(''); setMode(next); };
  return <Workspace.Provider value={{ api, mode, chooseMode, shops, shop, setShop, revision, refresh, liveAvailable }}>{children}</Workspace.Provider>;
}

export const useWorkspace = () => useContext(Workspace);

export function useShopQuery(...endpoints) {
  const { api, shop, revision } = useWorkspace();
  const id = shop?.id;
  const key = endpoints.join(',');
  const loader = useMemo(() => id ? (signal) => Promise.all(key.split(',').map((endpoint) => api[endpoint](id, signal))) : null, [api, id, key]);
  return useQuery(loader, revision);
}
