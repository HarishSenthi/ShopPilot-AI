import { useCallback, useRef, useState } from 'react';
import { ArrowRight, Calculator, ClipboardCheck, FlaskConical, History, PackageCheck, Wallet } from 'lucide-react';
import { day, money, titleCase, toPaise } from '../lib/format.js';
import { useQuery, useShopQuery, useWorkspace } from '../lib/workspace.jsx';
import { AsyncState, Button, EditDialog, Empty, Field, Metric, Notice, PageHeading, Panel, Status, Table } from '../components/ui.jsx';

const isPending = (status) => ['pending', 'pending_approval', 'partially_approved'].includes(status);

function PurchaseTable({ lines, products = [], actual = false }) {
  return <Table label={actual ? 'Action plan items' : 'Recommended purchases'} rows={lines} rowKey={(item) => item.id ?? item.product_id + ':' + (item.supplier_id ?? '')}
    columns={['Product', 'Units', 'Unit cost', 'Line total', actual ? 'Action' : 'Supplier']}
    render={(line) => [<span className="stack-text"><strong>{line.product_name ?? products.find(({ product_id }) => product_id === line.product_id)?.name ?? (line.product_id ? 'Catalogue product' : 'Shop-wide action')}</strong><small>{line.priority_reason}</small></span>,
      line.recommended_qty, money(line.unit_cost ?? line.unit_price), money(line.line_cost), actual ? titleCase(line.action_type) : line.supplier_name]} empty="No purchases recommended" />;
}

function ScenarioResult({ scenario }) {
  const { simulated_plan: plan, spending_comparison: comparison } = scenario;
  return <>
    <div className="metrics-grid three">
      <Metric label="Baseline spend" value={money(comparison.baseline_spend)} icon={Calculator} />
      <Metric label="Scenario spend" value={money(comparison.simulated_spend)} description={money(comparison.spend_delta) + ' relative to baseline'} icon={PackageCheck} />
      <Metric label="Cash retained" value={money(comparison.simulated_remaining_total_cash)} icon={Wallet} />
    </div>
    <Panel title="Recommended purchases" description={scenario.name}><PurchaseTable lines={plan.recommended_items} /></Panel>
    <Panel title="Stockout outlook" description="Projected availability under this scenario">
      <Table label="Stockout outlook" rows={scenario.product_projections} rowKey={(item) => item.product_id} columns={['Product', 'Current units', 'Projected units', 'Coverage', 'Risk']}
        render={(item) => [<strong>{item.product_name}</strong>, item.current_stock, item.projected_post_order_stock, item.estimated_stock_coverage_days == null ? '—' : Number(item.estimated_stock_coverage_days).toFixed(1) + ' days', <Status value={item.stockout_risk} />]} />
    </Panel>
    {(plan.unresolved_shortages?.length > 0 || scenario.assumptions?.length > 0 || scenario.stockout_risks?.length > 0 || plan.infeasibility_reason) && <Panel title="Constraints and assumptions">
      <ul className="notes-list">{plan.infeasibility_reason && <li>{plan.infeasibility_reason}</li>}{plan.unresolved_shortages?.map((item) => <li key={item.product_id}>{item.product_name} · {item.remaining_shortage} units uncovered. {item.reason}</li>)}
        {scenario.stockout_risks?.map((message, index) => <li key={'risk-' + index}>{message}</li>)}{scenario.assumptions?.map((message, index) => <li key={'assumption-' + index}>{message}</li>)}</ul>
    </Panel>}
  </>;
}

function ScenarioForm({ finance, simulations, canRun }) {
  const { api, shop, refresh } = useWorkspace();
  const [result, setResult] = useState(simulations[0]);
  const [history, setHistory] = useState(simulations);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  async function simulate(event) {
    event.preventDefault();
    if (pending.current) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const budget = toPaise(form.total_budget);
    const reserve = toPaise(form.minimum_cash_reserve);
    if (!(budget >= reserve && reserve >= 0)) { setError('The cash reserve must be between zero and the total budget.'); return; }
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const response = await api.simulate(shop.id, {
        name: form.name.trim() || 'Restock scenario', total_budget: form.total_budget, minimum_cash_reserve: form.minimum_cash_reserve, horizon_days: Number(form.horizon_days), demand_multiplier: form.demand_multiplier,
      });
      setResult(response);
      setHistory((items) => [response, ...items].slice(0, 10));
      refresh();
    } catch (failure) { setError(failure.message); }
    finally { pending.current = false; setBusy(false); }
  }
  return <>
    <Panel title="Scenario inputs" description="Compare a proposed purchase with the shop’s baseline. Scenarios leave stock and the active budget as they are." action={<Status value="What-if only" tone="green" />}>
      {canRun ? <form className="scenario-form" onSubmit={simulate}>
        <div className="scenario-fields">
          <Field label="Scenario name" name="name" maxLength={160} defaultValue="Restock scenario" required />
          <Field label="Total budget (₹)" name="total_budget" type="number" min="0" max="9999999999.99" step="0.01" defaultValue={finance.budget_configured ? finance.total_budget : '5000'} required />
          <Field label="Cash reserve (₹)" name="minimum_cash_reserve" type="number" min="0" max="9999999999.99" step="0.01" defaultValue={finance.budget_configured ? finance.minimum_cash_reserve : '500'} required />
          <Field label="Planning days" name="horizon_days" type="number" min="1" max="90" step="1" defaultValue="14" required />
          <Field label="Demand multiplier" name="demand_multiplier" type="number" min="0.10" max="5" step="0.01" defaultValue="1.00" required />
        </div>
        {error && <Notice>{error}</Notice>}
        <div className="scenario-controls"><Button type="submit" icon={FlaskConical} disabled={busy}>{busy ? 'Running scenario…' : 'Run scenario'}</Button></div>
      </form> : <p className="panel-note">A shop manager or owner can run a new scenario.</p>}
    </Panel>
    {history.length > 0 && <div className="lab-history"><History size={17} aria-hidden="true" /><Field label="Saved scenario"><select value={result?.id ?? ''} onChange={(event) => setResult(history.find(({ id }) => id === event.target.value))}>{history.map((item) => <option key={item.id} value={item.id}>{item.name} · {day(item.created_at)}</option>)}</select></Field></div>}
    <div className="sr-only" role="status">{result ? result.name + ' results available.' : ''}</div>
    {result ? <ScenarioResult scenario={result} /> : <Panel><Empty title="No scenario results yet">Run a scenario to see spend, stockout risks, and recommended quantities.</Empty></Panel>}
  </>;
}

function AnalysisReview({ analyses, inventory, canRun }) {
  const { api, shop, mode, refresh } = useWorkspace();
  const [runs, setRuns] = useState(analyses);
  const [runId, setRunId] = useState(analyses[0]?.id ?? '');
  const [errors, setErrors] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState(null);
  const healthLoader = useCallback((signal) => api.health(signal), [api]);
  const health = useQuery(healthLoader);
  const run = runs.find(({ id }) => id === runId);
  const plan = run?.action_plan;
  const canReview = shop.role === 'owner' && isPending(plan?.status);
  const pending = useRef(false);

  async function start() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setErrors('');
    setNotice('');
    try {
      const response = await api.runAnalysis(shop.id);
      setRuns((items) => [response, ...items]);
      setRunId(response.id);
      refresh();
    } catch (failure) { setErrors(failure.message); }
    finally { pending.current = false; setBusy(false); }
  }

  async function save(data, key) {
    const reason = data.reason?.trim();
    if (review === 'reject' && !reason) throw new Error('Enter a reason for rejecting this plan.');
    const result = await api.reviewPlan(shop.id, plan.id, review, reason ? { reason } : {}, key);
    setRuns((items) => items.map((item) => item.id === runId ? { ...item, action_plan: result } : item));
    setNotice('Plan status updated to ' + titleCase(result.status).toLowerCase() + '.');
    refresh();
  }

  const conflicts = run?.findings.flatMap((finding) => finding.structured_payload?.conflicts ?? []) ?? [];
  const warnings = run?.findings.flatMap((finding) => [...(finding.missing_data ?? []), ...(finding.uncertainty_notes ?? [])]) ?? [];
  const recommendations = run?.recommendations.filter((item) => item.action_type.includes('promo')) ?? [];
  const modeLabel = mode === 'demo' || health.data?.checks?.adaption_ai === 'not_configured' ? 'Rule-based' : health.data?.checks?.adaption_ai === 'configured' ? 'Rule-based · AI narration configured' : 'Rule-based optimizer';
  return <>
    <Panel title="Shop analysis" description="Generate a reviewable action plan using the shop’s saved budget and inventory." action={canRun ? <Button onClick={start} disabled={busy} icon={ClipboardCheck}>{busy ? 'Running analysis…' : 'Run shop analysis'}</Button> : null}>
      <div className="analysis-meta"><Status value={modeLabel} tone="green" />{runs.length > 0 && <Field label="Analysis run"><select value={runId} onChange={(event) => { setRunId(event.target.value); setNotice(''); }}>
        {runs.map((item, index) => <option key={item.id} value={item.id}>{index === 0 ? 'Latest · ' : ''}{day(item.created_at)} · {titleCase(item.status)}</option>)}</select></Field>}</div>
      {errors && <Notice>{errors}</Notice>}
    </Panel>
    {notice && <Notice kind="success">{notice}</Notice>}
    {run?.error_summary && <Notice kind="info">{run.error_summary}</Notice>}
    {!run && <Panel><Empty title="No analysis runs yet">Run a shop analysis to see agent findings and a reviewable plan.</Empty></Panel>}
    {plan && <Panel title="Action plan" description={plan.narrative_summary} action={<Status value={plan.status} tone={isPending(plan.status) ? 'amber' : undefined} />}>
      <dl className="facts"><div><dt>Feasible spend</dt><dd>{money(plan.feasible_spend)}</dd></div><div><dt>Cash remaining</dt><dd>{money(plan.remaining_cash)}</dd></div></dl>
      <PurchaseTable lines={plan.items} products={inventory.products} actual />
      {canReview && <div className="panel-foot"><Button variant="secondary" onClick={() => setReview('reject')}>Reject plan</Button><Button onClick={() => setReview('approve')}>Review approval <ArrowRight size={16} aria-hidden="true" /></Button></div>}
      {review && <EditDialog title={review === 'approve' ? 'Approve action plan' : 'Reject action plan'} submit={review === 'approve' ? 'Confirm approval' : 'Confirm rejection'} onSave={save} onClose={() => setReview(null)} danger={review === 'reject'}>
        {review === 'approve' && <Notice kind="info">{mode === 'demo' ? 'Approval records a decision in this fictional session.' : 'Approving this plan executes eligible purchase lines in ShopPilot and updates the shop’s budget and stock records. Review the quantities before continuing.'}</Notice>}
        <Field label={review === 'reject' ? 'Rejection reason' : 'Approval note (optional)'}><textarea name="reason" required={review === 'reject'} rows={3} maxLength={500} /></Field>
      </EditDialog>}
    </Panel>}
    {run?.findings.length > 0 && <Panel title="Agent findings"><ul className="findings">{run.findings.map((finding) => <li key={finding.id}><span className="signal-icon"><FlaskConical size={17} aria-hidden="true" /></span><div><strong>{titleCase(finding.agent_name)}</strong><p>{finding.summary}</p></div><Status value={finding.status} /></li>)}</ul></Panel>}
    {recommendations.length > 0 && <Panel title="Promotion recommendations"><ul className="findings">{recommendations.map((item) => <li key={item.id}><div><strong>{item.title}</strong><p>{item.rationale}</p>{item.estimated_effect?.discounted_selling_price != null && <p>Proposed price {money(item.estimated_effect.discounted_selling_price)}</p>}</div></li>)}</ul></Panel>}
    {(conflicts.length > 0 || warnings.length > 0) && <Panel title="Conflicts and data warnings"><ul className="notes-list">{[...new Set([...conflicts, ...warnings])].map((text) => <li key={text}>{text}</li>)}</ul></Panel>}
  </>;
}

export function DecisionLab() {
  const { shop } = useWorkspace();
  const query = useShopQuery('finance', 'simulations', 'analyses', 'inventory');
  const [view, setView] = useState('scenario');
  const canRun = ['owner', 'manager'].includes(shop.role);
  return <>
    <PageHeading title="Decision Lab">Compare budgets, review recommendations, and decide what to restock.</PageHeading>
    <div className="view-switch" role="group" aria-label="Decision Lab view">
      <Button variant={view === 'scenario' ? 'primary' : 'secondary'} aria-pressed={view === 'scenario'} onClick={() => setView('scenario')} icon={FlaskConical}>What-if scenarios</Button>
      <Button variant={view === 'analysis' ? 'primary' : 'secondary'} aria-pressed={view === 'analysis'} onClick={() => setView('analysis')} icon={ClipboardCheck}>Action plans</Button>
    </div>
    <AsyncState query={query}>{([finance, simulations, analyses, inventory]) => view === 'scenario'
      ? <ScenarioForm finance={finance} simulations={simulations} canRun={canRun} />
      : <AnalysisReview analyses={analyses} inventory={inventory} canRun={canRun} />}</AsyncState>
  </>;
}
