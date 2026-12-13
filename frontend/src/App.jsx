import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowRight, Boxes, ChartNoAxesCombined, ChevronDown, FileText, FlaskConical, LayoutGrid, LogIn, LogOut, Megaphone, Menu, MessageSquare, ReceiptText, Settings2, ShieldCheck, Store, Truck } from 'lucide-react';
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { WorkspaceProvider, useWorkspace } from './lib/workspace.jsx';
import { AsyncState, Button, Empty, Field, Modal, Notice, Status } from './components/ui.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Inventory, SalesAndFinances } from './pages/Operations.jsx';
import { DecisionLab, WarRoom } from './pages/DecisionLab.jsx';
import { CommandCentre, DemandIntelligence, MarketingStudy, Report } from './pages/Intelligence.jsx';
import { CreateShopButton, Procurement, ShopSettings } from './pages/Management.jsx';
import mark from '/mark.svg';

const navigation = [
  ['Workspace', [
    ['/', 'Overview', LayoutGrid],
    ['/command-centre', 'AI Command Centre', MessageSquare],
    ['/war-room', 'Decision War Room', ShieldCheck],
  ]],
  ['Operations', [
    ['/inventory', 'Inventory', Boxes],
    ['/sales', 'Sales and Finances', ReceiptText],
    ['/procurement', 'Procurement', Truck],
  ]],
  ['Intelligence', [
    ['/demand', 'Demand Intelligence', ChartNoAxesCombined],
    ['/marketing', 'Marketing Study', Megaphone],
    ['/decision-lab', 'Decision Lab', FlaskConical],
  ]],
  ['Administration', [
    ['/report', 'Report', FileText],
    ['/settings', 'Settings', Settings2],
  ]],
];

function WorkspaceNav({ onNavigate }) {
  return <nav aria-label="Workspace" className="navigation">{navigation.map(([group, pages]) => <div className="nav-group" key={group}>
    <span className="nav-group-label">{group}</span>
    {pages.map(([to, label, Icon]) => <NavLink end={to === '/'} key={to} to={to} onClick={onNavigate}><Icon size={18} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span></NavLink>)}
  </div>)}</nav>;
}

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
  const current = navigation.flatMap(([, pages]) => pages).find(([path]) => path === location.pathname)?.[1] ?? 'Overview';
  const [signOutError, setSignOutError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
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
      <div className="desktop-nav"><WorkspaceNav /></div>
      <button type="button" className="icon-button workspace-menu" aria-label="Open workspace navigation" aria-expanded={menuOpen} aria-haspopup="dialog" onClick={() => setMenuOpen(true)}><Menu size={22} aria-hidden="true" /></button>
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
          <Route index element={<Dashboard />} />
          <Route path="/command-centre" element={<CommandCentre />} />
          <Route path="/war-room" element={<WarRoom />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/sales" element={<SalesAndFinances />} />
          <Route path="/finance" element={<Navigate replace to="/sales?view=finance" />} />
          <Route path="/procurement" element={<Procurement />} />
          <Route path="/demand" element={<DemandIntelligence />} />
          <Route path="/marketing" element={<MarketingStudy />} />
          <Route path="/decision-lab" element={<DecisionLab />} />
          <Route path="/report" element={<Report />} />
          <Route path="/settings" element={<ShopSettings />} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes> : <PanelNoShop />}</AsyncState>
      </main>
    </div>
    {menuOpen && <Modal title="Workspace navigation" onClose={() => setMenuOpen(false)}><div className="mobile-nav"><WorkspaceNav onNavigate={() => setMenuOpen(false)} /></div></Modal>}
  </div>;
}

function PanelNoShop() {
  return <Empty title="Open your first shop" action={<CreateShopButton />}>Create a workspace for your shop, or ask an existing shop owner to add your account.</Empty>;
}

export function App() {
  return <WorkspaceProvider><Shell /></WorkspaceProvider>;
}
