import { lazy, Suspense } from 'react';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CalendarDays, ChartNoAxesCombined, FileText, IndianRupee, Layers, MessageSquare, Plus, ShieldCheck, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useShopQuery, useWorkspace } from '../lib/workspace.jsx';
import { day, money, salesSeries } from '../lib/format.js';
import { AsyncState, Empty, Metric, PageHeading, Panel, Status, Table, TextLink } from '../components/ui.jsx';
import { LabBanner } from '../components/LabBanner.jsx';

const RevenueChart = lazy(() => import('../components/RevenueChart.jsx'));

export function ProductName({ product }) {
  return <span className="product-name"><span className="item-icon"><Layers size={17} aria-hidden="true" /></span><span><strong>{product.name}</strong><small>{product.category} · {product.sku}</small></span></span>;
}

export function Dashboard() {
  const { shop, mode } = useWorkspace();
  const query = useShopQuery('dashboard', 'sales');
  return <>
    <PageHeading title="Shop overview" actions={<Link to="/sales?record=1" className="button button-primary"><Plus size={18} aria-hidden="true" />Record sale</Link>}>
      {shop.name}’s sales, stock, and spending at a glance.
    </PageHeading>
    <AsyncState query={query}>{([data, sales]) => {
      const f = data.finance_summary;
      const k = data.inventory_kpis;
      const series = salesSeries(sales, data.as_of_date);
      const dateLabel = day(data.as_of_date);
      const hasReportedSales = sales.some((sale) => sale.status === 'completed' && sale.created_at.slice(0, 10) >= series[0].key && sale.created_at.slice(0, 10) <= series.at(-1).key);
      return <>
        <div className="period"><CalendarDays size={16} aria-hidden="true" /><span>As of {dateLabel}</span><span className="period-divider" /><span>{mode === 'demo' ? 'Fictional shop data' : 'Shop records'}</span></div>
        <div className="metrics-grid">
          <Metric label="Revenue" value={money(f.revenue)} description="Month to date" icon={IndianRupee} />
          <Metric label="Gross profit" value={money(f.gross_profit)} description="Sales less product costs" icon={ChartNoAxesCombined} />
          <Metric label="Operating expenses" value={money(f.operating_expenses)} description="Month to date" icon={Wallet} tone="slate" />
          <Metric label="Low-stock products" value={k.low_stock_products_count} description={k.low_stock_products_count ? 'At or below reorder point' : 'Stock levels on target'} icon={AlertTriangle} tone="amber" />
        </div>
        <div className="dashboard-row">
          <Panel title="Revenue trend" description="Recorded sales · last seven days" action={<span className="chart-legend"><i /> Revenue</span>}>
            {hasReportedSales ? <Suspense fallback={<div className="chart loading" role="status">Loading revenue trend…</div>}><RevenueChart data={series} /></Suspense> : <Empty title="No recent sales">Record a sale to see your seven-day revenue trend.</Empty>}
            {sales.length === 500 && sales.at(-1)?.created_at?.slice(0, 10) >= series[0].key && <p className="table-note">The chart shows the latest 500 transactions.</p>}
          </Panel>
          <LabBanner />
        </div>
        <div className="overview-shortcuts" aria-label="Shop workflows">
          {[
            ['/command-centre', 'AI Command Centre', 'Ask about stock, sales, and budget', MessageSquare],
            ['/war-room', 'Decision War Room', data.pending_action_plans_count + ' plans awaiting review', ShieldCheck],
            ['/report', 'Report', 'Export your shop summary', FileText],
          ].map(([to, title, description, Icon]) => <Link to={to} key={to} className="overview-shortcut"><span className="signal-icon"><Icon size={19} aria-hidden="true" /></span><span><strong>{title}</strong><small>{description}</small></span><ArrowUpRight size={16} aria-hidden="true" /></Link>)}
        </div>
        <div className="dashboard-row desk">
          <Panel title="Stock watch" description="Products at or below their reorder point" action={<TextLink to="/inventory">View inventory</TextLink>}>
            <Table label="Low-stock products" rows={data.low_stock_products.slice(0, 4)} columns={['Product', 'Available', 'Reorder at']} rowKey={(item) => item.product_id} empty="No low-stock products"
              render={(item) => [<ProductName product={item} />, <strong className="warning-text">{item.sellable_stock}</strong>, item.reorder_threshold]} />
          </Panel>
          <Panel title="Data checks" description="Signals to review before planning a restock">
            <div className="signal-list">
              <div><span className="signal-icon"><Layers size={17} aria-hidden="true" /></span><span><strong>Active catalogue</strong><small>Products available for tracking</small></span><b>{k.active_products_count}</b></div>
              <div><span className="signal-icon"><CalendarDays size={17} aria-hidden="true" /></span><span><strong>Expiring soon</strong><small>Products with stock expiring in seven days</small></span><b>{k.expiring_soon_products_count}</b></div>
              <div><span className="signal-icon"><ArrowDownRight size={17} aria-hidden="true" /></span><span><strong>Expired batches</strong><small>Excluded from sellable stock</small></span><b>{k.expired_batches_count}</b></div>
            </div>
            {f.warnings?.length > 0 && <ul className="warning-list">{f.warnings.map((item) => <li key={item}>{item}</li>)}</ul>}
            <div className="panel-foot"><Status value={f.budget_configured ? 'Budget configured' : 'Budget missing'} tone={f.budget_configured ? 'green' : 'amber'} /><TextLink to="/finance">View finance</TextLink></div>
          </Panel>
        </div>
      </>;
    }}</AsyncState>
  </>;
}
