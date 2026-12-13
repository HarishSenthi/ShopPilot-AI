import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowRight, BarChart3, Boxes, ChartNoAxesCombined, IndianRupee, Download, FlaskConical, Megaphone, MessageSquare, PackageCheck, Send, ShieldCheck, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dateKey, day, money, titleCase } from '../lib/format.js';
import { useShopQuery, useWorkspace } from '../lib/workspace.jsx';
import { AsyncState, Button, Empty, Field, Metric, Notice, PageHeading, Panel, Status, Table, TextLink } from '../components/ui.jsx';

const agents = [
  ['inventory', 'Inventory', 'Stock and expiry exposure', Boxes],
  ['finance', 'Finance', 'Budget, reserves, and margins', Wallet],
  ['demand', 'Demand', 'Sales history and stockout risk', ChartNoAxesCombined],
  ['procurement', 'Procurement', 'Supplier terms and purchase quantities', PackageCheck],
  ['marketing', 'Marketing', 'Clearance and overstock signals', Megaphone],
  ['central_manager', 'Coordination', 'Trade-offs and final action plan', ShieldCheck],
];

function AgentBoard({ run }) {
  return <Panel title="Agent findings" description={run ? 'Latest analysis · ' + day(run.created_at) : 'Findings appear here after your first analysis.'}>
    <ul className="agent-board">{agents.map(([id, name, description, Icon]) => {
      const finding = run?.findings?.find((item) => item.agent_name === id);
      return <li key={id}><span className="signal-icon"><Icon size={18} aria-hidden="true" /></span><div><strong>{name}</strong><small>{finding?.summary ?? description}</small></div><Status value={finding?.status ?? 'Awaiting run'} /></li>;
    })}</ul>
  </Panel>;
}

function Copilot() {
  const { api, shop, mode } = useWorkspace();
  const [question, setQuestion] = useState('');
  const [language, setLanguage] = useState('auto');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(null);
  const input = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function ask(event) {
    event.preventDefault();
    const cleaned = question.trim();
    if (!cleaned || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError('');
    try {
      const answer = await api.askCopilot(shop.id, { question: cleaned, language }, controller.signal);
      if (!controller.signal.aborted) setResult({ question: cleaned, answer });
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
      if (pending.current === controller) pending.current = null;
    }
  }

  return <Panel title="Business Copilot" description="Ask about this shop’s stock, sales, or budget." action={<Status value="Read-only" tone="green" />}>
    <div className="copilot-body">
      {result ? <div className="copilot-answer" aria-live="polite">
        <p className="copilot-question">{result.question}</p>
        <div className="answer-text" lang={result.answer.language === 'ta' ? 'ta' : 'en'}><p>{result.answer.answer}</p></div>
        <small>Source · {result.answer.provider === 'demo' ? 'Fictional shop records' : titleCase(result.answer.provider || 'shop records')}</small>
        {result.answer.facts_used?.length > 0 && <details className="workspace-details"><summary>Supporting facts</summary><ul>{result.answer.facts_used.map((item, index) => <li key={index}>{item.fact}</li>)}</ul></details>}
        {result.answer.uncertainty_notes?.length > 0 && <ul className="copilot-notes">{result.answer.uncertainty_notes.map((item, index) => <li key={index}>{item}</li>)}</ul>}
      </div> : <div className="copilot-intro">
        <MessageSquare size={23} strokeWidth={1.5} aria-hidden="true" />
        <strong>{mode === 'demo' ? 'Explore the fictional shop' : 'Start with a shop question'}</strong>
        <div className="prompt-list">{['What should I restock first?', 'How much can I spend on stock?'].map((prompt) => <button key={prompt} type="button" onClick={() => { setQuestion(prompt); input.current?.focus(); }}>{prompt}<ArrowRight size={14} aria-hidden="true" /></button>)}</div>
      </div>}
      <form className="copilot-form" onSubmit={ask}>
        <Field label="Question"><textarea name="question" ref={input} value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={1000} rows={3} required /></Field>
        {error && <Notice>{error}</Notice>}
        <div className="copilot-controls">
          <Field label="Reply language"><select value={language} onChange={(event) => setLanguage(event.target.value)}><option value="auto">Auto</option><option value="en">English</option><option value="ta">Tamil</option></select></Field>
          <Button type="submit" icon={Send} disabled={busy || !question.trim()}>{busy ? 'Asking…' : 'Ask Copilot'}</Button>
        </div>
      </form>
    </div>
  </Panel>;
}

export function CommandCentre() {
  const query = useShopQuery('analyses');
  return <>
    <PageHeading title="AI Command Centre" actions={<Link className="button button-primary" to="/war-room"><Activity size={17} aria-hidden="true" />Open War Room</Link>}>Ask a shop question or inspect the specialists behind your last analysis.</PageHeading>
    <div className="command-grid">
      <Copilot />
      <AsyncState query={query}>{([runs]) => <AgentBoard run={runs[0]} />}</AsyncState>
    </div>
  </>;
}

function recentDemand(sales, products, asOf) {
  const last = new Date(asOf + 'T12:00:00');
  const first = new Date(last);
  first.setDate(first.getDate() - 6);
  const start = dateKey(first);
  const included = sales.filter((sale) => sale.status === 'completed' && sale.created_at.slice(0, 10) >= start && sale.created_at.slice(0, 10) <= asOf);
  const quantities = new Map();
  for (const sale of included) {
    for (const line of sale.items) quantities.set(line.product_id, (quantities.get(line.product_id) ?? 0) + line.quantity);
  }
  return {
    start, observations: included.length,
    capped: sales.length === 500 && sales.at(-1)?.created_at.slice(0, 10) >= start,
    rows: products.map((product) => {
      const sold = quantities.get(product.product_id) ?? 0;
      const cover = sold > 0 ? product.sellable_stock * 7 / sold : null;
      return { ...product, sold, cover };
    }).sort((a, b) => b.sold - a.sold || a.name.localeCompare(b.name)),
  };
}

export function DemandIntelligence() {
  const query = useShopQuery('sales', 'inventory', 'analyses');
  return <>
    <PageHeading title="Demand Intelligence" actions={<Link className="button button-secondary" to="/decision-lab"><FlaskConical size={17} aria-hidden="true" />Test demand changes</Link>}>See what sold, how long current stock could last, and where the demand agent needs more evidence.</PageHeading>
    <AsyncState query={query}>{([sales, inventory, runs]) => {
      const { rows, start, observations, capped } = recentDemand(sales, inventory.products, inventory.as_of_date);
      const ranked = rows.filter((item) => item.sold > 0);
      const finding = runs[0]?.findings?.find((item) => item.agent_name === 'demand');
      return <>
        <div className="period">{day(start)} – {day(inventory.as_of_date)} · Recorded sales</div>
        {capped && <Notice kind="info">This view uses the latest 500 transactions. Totals for the seven-day window may be incomplete.</Notice>}
        <div className="metrics-grid three">
          <Metric label="Units sold" value={ranked.reduce((sum, item) => sum + item.sold, 0)} icon={Boxes} description="Across recorded product lines" />
          <Metric label="Products with sales" value={ranked.length} icon={BarChart3} />
          <Metric label="Products with ≤ 5 days of cover" value={ranked.filter((item) => item.cover <= 5).length} icon={Activity} tone="amber" />
        </div>
        <div className="workspace-split">
          <Panel title="Top sellers" description="Units sold in seven days">
            {ranked.length ? <ol className="demand-bars">{ranked.slice(0, 5).map((item) => <li key={item.product_id}><div><span>{item.name}</span><strong>{item.sold}</strong></div><progress max={ranked[0].sold} value={item.sold} aria-label={item.name + ' units sold relative to the top seller'} /></li>)}</ol>
              : <Empty title="No product sales in this window">Record a sale to populate this view.</Empty>}
          </Panel>
          <Panel title="Demand agent" description={finding ? 'Latest recorded analysis · ' + day(runs[0].created_at) : 'Shop analysis'} action={<TextLink to="/war-room">Open War Room</TextLink>}>
            {finding ? <div className="panel-block"><Status value={finding.status} /><p>{finding.summary}</p>
              {finding.structured_payload?.signals?.length > 0 && <ul className="detail-bullets">{finding.structured_payload.signals.map((item, index) => <li key={index}>{item.detail}</li>)}</ul>}
            </div> : <Empty title="No demand findings yet">Run an analysis to see forecast evidence and stockout signals.</Empty>}
          </Panel>
        </div>
        <Panel title="Stock coverage" description={observations + ' completed sales. Coverage uses the observed seven-day sales rate.'}>
          <Table label="Stock coverage" columns={['Product', 'Units sold', 'Available', 'Estimated cover', 'Signal']} rows={rows} rowKey={(item) => item.product_id}
            render={(item) => [<strong>{item.name}</strong>, item.sold, item.sellable_stock, item.cover == null ? '—' : item.cover.toFixed(1) + ' days',
              <Status value={item.cover == null ? 'No observed sales' : item.cover <= 5 ? 'Low coverage' : 'Coverage above 5 days'} tone={item.cover == null ? 'neutral' : item.cover <= 5 ? 'amber' : 'green'} />]} />
        </Panel>
      </>;
    }}</AsyncState>
  </>;
}

export function MarketingStudy() {
  const query = useShopQuery('inventory', 'analyses');
  return <>
    <PageHeading title="Marketing Study" actions={<Link className="button button-secondary" to="/war-room"><Activity size={17} aria-hidden="true" />Open shop analysis</Link>}>Review promotion ideas for slow-moving and near-expiry stock.</PageHeading>
    <AsyncState query={query}>{([inventory, runs]) => {
      const run = runs[0];
      const finding = run?.findings?.find((item) => item.agent_name === 'marketing');
      const promos = run?.recommendations?.filter((item) => item.action_type === 'promotional_discount') ?? [];
      const exposure = inventory.products.filter((item) => item.expiring_soon_stock > 0 || item.sellable_stock > item.target_stock);
      return <>
        <div className="metrics-grid three">
          <Metric label="Products with stock exposure" value={exposure.length} icon={Boxes} />
          <Metric label="Units expiring soon" value={exposure.reduce((sum, item) => sum + item.expiring_soon_stock, 0)} icon={Activity} tone="amber" />
          <Metric label="Promotion ideas" value={run ? promos.length : '—'} icon={Megaphone} description={run ? 'Latest shop analysis' : 'Awaiting shop analysis'} />
        </div>
        <Panel title="Promotion recommendations" description={finding?.summary}>
          {promos.length ? <div className="promotion-grid">{promos.map((item) => <article key={item.id} className="promotion-card">
            <span className="signal-icon"><Megaphone size={18} aria-hidden="true" /></span>
            <div><h3>{item.title}</h3><p>{item.rationale}</p>
              {item.estimated_effect?.discount_pct != null && <Status value={item.estimated_effect.discount_pct + '% suggested discount'} tone="green" />}
              {item.estimated_effect?.discounted_selling_price != null && <p>Proposed price {money(item.estimated_effect.discounted_selling_price)}</p>}
              {item.supporting_facts?.length > 0 && <details className="workspace-details"><summary>View evidence</summary><ul>{item.supporting_facts.map((fact, index) => <li key={index}>{fact.fact}</li>)}</ul></details>}
              {item.uncertainty_notes?.map((note, index) => <p className="muted" key={index}>{note}</p>)}
            </div>
          </article>)}</div> : <Empty title={run ? 'No promotion recommendations' : 'No marketing analysis yet'}>{run ? 'The last run returned no promotion ideas.' : 'Run shop analysis to see suggested offers and supporting evidence.'}</Empty>}
        </Panel>
        <Panel title="Stock to review" description="Current inventory above target or nearing expiry">
          <Table label="Stock to review for promotions" columns={['Product', 'Available', 'Above target', 'Expiring soon']} rows={exposure} rowKey={(item) => item.product_id}
            render={(item) => [<strong>{item.name}</strong>, item.sellable_stock, Math.max(0, item.sellable_stock - item.target_stock), item.expiring_soon_stock]} empty="No excess or near-expiry stock" />
        </Panel>
      </>;
    }}</AsyncState>
  </>;
}

function downloadReport(rows, asOf) {
  const cell = (value) => {
    const text = String(value ?? '');
    const safe = typeof value === 'string' && /^[\s]*[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const blob = new Blob(['\uFEFF', rows.map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'shoppilot-summary-' + asOf + '.csv';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Report() {
  const { shop, mode } = useWorkspace();
  const query = useShopQuery('dashboard', 'finance');
  return <>
    <PageHeading title="Report">Export a shop summary with month-to-date finances and current inventory.</PageHeading>
    <AsyncState query={query}>{([dashboard, f]) => {
      const k = dashboard.inventory_kpis;
      const financial = [['Revenue', f.revenue], ['Cost of goods sold', f.cogs], ['Gross profit', f.gross_profit], ['Operating expenses', f.operating_expenses], ['Estimated net profit', f.estimated_net_profit]];
      const stock = [['Active products', k.active_products_count], ['Low-stock products', k.low_stock_products_count], ['Products expiring soon', k.expiring_soon_products_count], ['Expired batches', k.expired_batches_count]];
      const csv = [['ShopPilot shop summary'], ['Shop', shop.name], ['Source', mode === 'demo' ? 'Fictional demo' : 'Shop records'], ['Finance period', f.period_start, f.period_end], ['Financial metric', 'Amount (INR)'], ...financial, ['Inventory as of', dashboard.as_of_date], ['Inventory metric', 'Count'], ...stock];
      return <>
        <div className="report-strip"><div><span>{shop.name}</span><strong>{day(f.period_start)} – {day(f.period_end)}</strong></div><Button icon={Download} onClick={() => downloadReport(csv, dashboard.as_of_date)}>Download CSV</Button></div>
        <div className="metrics-grid three">
          <Metric label="Revenue" value={money(f.revenue)} icon={IndianRupee} />
          <Metric label="Estimated net profit" value={money(f.estimated_net_profit)} icon={ChartNoAxesCombined} />
          <Metric label="Low-stock products" value={k.low_stock_products_count} icon={Boxes} tone="amber" />
        </div>
        <div className="workspace-split">
          <Panel title="Financial summary" description="Month to date"><Table label="Financial report" columns={['Metric', 'Amount']} rows={financial} rowKey={([label]) => label} render={([label, value]) => [label, money(value)]} /></Panel>
          <Panel title="Inventory summary" description={'As of ' + day(dashboard.as_of_date)}><Table label="Inventory report" columns={['Metric', 'Count']} rows={stock} rowKey={([label]) => label} render={([label, value]) => [label, value]} /></Panel>
        </div>
      </>;
    }}</AsyncState>
  </>;
}
