import { useEffect, useRef } from 'react';
import { Activity, Boxes, ChevronDown, FlaskConical, LayoutGrid, ReceiptText, Store, Wallet } from 'lucide-react';
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { WorkspaceProvider, useWorkspace } from './lib/workspace.jsx';
import { AsyncState, Button, Empty, Status } from './components/ui.jsx';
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

function Shell() {
  const { mode, shops, shop, setShop, chooseMode, liveAvailable } = useWorkspace();
  const location = useLocation();
  const main = useRef(null);
  const initial = useRef(true);
  const workspaceNavigation = mode === 'demo' ? [...navigation, ...demoPages.map(([path, title]) => [path, title, Activity])] : navigation;
  const current = workspaceNavigation.find(([path]) => path === location.pathname)?.[1] ?? 'Overview';
  useEffect(() => {
    document.title = current + ' · ShopPilot AI';
    if (initial.current) { initial.current = false; return; }
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [location.pathname, current]);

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
          {liveAvailable && <Button variant="secondary" onClick={() => chooseMode(mode === 'demo' ? 'live' : 'demo')}>{mode === 'demo' ? 'Open live shop' : 'Open demo'}</Button>}</div>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="content">
        <AsyncState query={shops}>{() => shop ? <Routes key={mode + ':' + shop.id}>
          <Route index element={<Dashboard />} /><Route path="/inventory" element={<Inventory />} />
          <Route path="/sales" element={<Sales />} /><Route path="/finance" element={<Finance />} />
          <Route path="/decision-lab" element={<DecisionLab />} />
          {mode === 'demo' && demoPages.map(([path, title]) => <Route key={path} path={path} element={<DemoFeature key={path} path={path} title={title} />} />)}
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes> : <Empty title="No shops available">No active shops are available.</Empty>}</AsyncState>
      </main>
    </div>
  </div>;
}

export function App() {
  return <WorkspaceProvider><Shell /></WorkspaceProvider>;
}
