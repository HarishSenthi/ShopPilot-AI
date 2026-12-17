import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowRight, Boxes, ChevronDown, FlaskConical, LayoutGrid, LogIn, LogOut, ReceiptText, Store, Wallet } from 'lucide-react';
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { WorkspaceProvider, useWorkspace } from './lib/workspace.jsx';
import { AsyncState, Button, Empty, Field, Notice, Status } from './components/ui.jsx';
import { Dashboard } from './views/Dashboard.jsx';
import { Inventory, Sales, Finance } from './views/Operations.jsx';
import { DemoFeature, demoPages } from './views/DemoFeatures.jsx';
import { DecisionLab } from './views/DecisionLab.jsx';
import mark from '../public/mark.svg?url';

const navigation = [
  ['/', 'Overview', LayoutGrid],
  ['/inventory', 'Inventory', Boxes],
  ['/sales', 'Sales', ReceiptText],
  ['/finance', 'Finance', Wallet],
  ['/decision-lab', 'Decision Lab', FlaskConical],
];

function SignIn() {
  const { auth, chooseMode } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (!auth.client || busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const result = await auth.client.auth.signInWithPassword({ email: String(data.get('email')).trim(), password: String(data.get('password')) });
      if (result.error) throw result.error;
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <div className="connection"><div className="panel">
    <img src={mark} alt="" width="44" height="44" />
    <h1>Open your shop</h1>
    {auth.loading ? <p role="status">Checking your connection…</p> : auth.client ? <>
      <p>Sign in with the account that has access to your shop.</p>
      <form onSubmit={submit}>
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        {error && <Notice>{error}</Notice>}
        <Button type="submit" icon={LogIn} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
    </> : <Notice>{auth.error ? 'The authentication service could not start. Check your Supabase settings.' : 'The live API requires an authenticated shop account. Configure Supabase to sign in.'}</Notice>}
    <Button variant="secondary" icon={ArrowRight} onClick={() => chooseMode('demo')}>Open fictional demo</Button>
  </div></div>;
}

function Shell() {
  const { mode, shops, shop, setShop, chooseMode, liveAvailable, auth, ready } = useWorkspace();
  const location = useLocation();
  const main = useRef(null);
  const initial = useRef(true);
  const workspaceNavigation = mode === 'demo' ? [...navigation, ...demoPages.map(([path, title]) => [path, title, Activity])] : navigation;
  const current = workspaceNavigation.find(([path]) => path === location.pathname)?.[1] ?? 'Overview';
  const [signOutError, setSignOutError] = useState('');
  useEffect(() => {
    document.title = current + ' · ShopPilot AI';
    if (initial.current) { initial.current = false; return; }
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [location.pathname, current]);

  if (!ready) return <SignIn />;
  return <div className="workspace">
    <a className="skip-link" href="#main" onClick={(event) => { event.preventDefault(); main.current?.focus(); }}>Skip to content</a>
    <aside className="sidebar">
      <NavLink to="/" className="brand"><img src={mark} alt="" height="37" width="37" /><span>ShopPilot <strong>AI</strong></span></NavLink>
      {shop && <div className="shop-tile"><span className="shop-icon"><Store size={17} aria-hidden="true" /></span>
        {shops.data?.length > 1 ? <label className="shop-select"><span className="sr-only">Active shop</span><select value={shop.id} onChange={(event) => setShop(event.target.value)}>{shops.data.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><ChevronDown size={15} aria-hidden="true" /></label> : <div className="shop-info"><strong>{shop.name}</strong><small>{mode === 'demo' ? 'Fictional shop' : shop.shop_type}</small></div>}
      </div>}
      <nav aria-label="Workspace" className="navigation">{workspaceNavigation.map(([to, label, Icon]) => <NavLink end={to === '/'} key={to} to={to}><Icon size={19} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-foot">
        <span className="avatar" aria-hidden="true">{shop?.name?.slice(0, 1) ?? 'S'}</span>
        <div><strong>{mode === 'demo' ? 'Demo workspace' : 'Shop workspace'}</strong><small>{mode === 'demo' ? 'Fictional data' : (shop?.role ?? 'Member')}</small></div>

      </div>
    </aside>
    <div className="workspace-body">
      <header className="topbar">
        <div className="breadcrumbs"><span>Workspace</span><span aria-hidden="true">/</span><strong>{current}</strong></div>
        <div className="mode-control"><Activity size={16} aria-hidden="true" /><Status value={mode === 'demo' ? 'Demo mode' : 'Live mode'} tone={mode === 'demo' ? 'amber' : 'green'} />
          {liveAvailable && <Button variant="secondary" onClick={() => chooseMode(mode === 'demo' ? 'live' : 'demo')}>{mode === 'demo' ? 'Open live shop' : 'Open demo'}</Button>}{auth.session && mode === 'live' && <button type="button" className="icon-button" aria-label="Sign out" onClick={async () => { const { error } = await auth.client.auth.signOut(); if (error) setSignOutError(error.message); }}><LogOut size={17} aria-hidden="true" /></button>}</div>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="content">
        {signOutError && <Notice>{signOutError}</Notice>}
        <AsyncState query={shops}>{() => shop ? <Routes key={mode + ':' + shop.id}>
          <Route index element={<Dashboard />} /><Route path="/inventory" element={<Inventory />} />
          <Route path="/sales" element={<Sales />} /><Route path="/finance" element={<Finance />} />
          <Route path="/decision-lab" element={<DecisionLab />} />
          {mode === 'demo' && demoPages.map(([path, title]) => <Route key={path} path={path} element={<DemoFeature key={path} path={path} title={title} />} />)}
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes> : <Empty title="No shops available">Your account has no active shop membership. Ask your shop owner to grant access.</Empty>}</AsyncState>
      </main>
    </div>
  </div>;
}

export function App() {
  return <WorkspaceProvider><Shell /></WorkspaceProvider>;
}
