import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AsyncState, Button, Field, Notice, PageHeading, Panel, Table } from '../components/ui.jsx';
import { money } from '../lib/format.js';
import { useShopQuery, useWorkspace } from '../lib/workspace.jsx';

export const demoPages = [
  ['/agents', 'AI Command Center'],
  ['/decision-war-room', 'Decision War Room'],
  ['/demand', 'Demand Intelligence'],
  ['/procurement', 'Procurement'],
  ['/marketing', 'Marketing Studio'],
  ['/copilot', 'AI Copilot'],
  ['/reports', 'Reports'],
];

export function DemoFeature({ path, title }) {
  const { api, shop, refresh } = useWorkspace();
  const query = useShopQuery('inventory', 'finance', 'analyses');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [answer, setAnswer] = useState('');

  async function analyze() {
    setBusy(true);
    setError('');
    try {
      await api.runAnalysis(shop.id);
      refresh();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <PageHeading title={title}>Fictional shop data and rules-based analysis.</PageHeading>
    {error && <Notice>{error}</Notice>}
    <AsyncState query={query}>{([inventory, finance, analyses]) => {
      const products = inventory.products;
      const latest = analyses[0];
      const lowStock = products.filter((item) => item.needs_reorder);
      const findings = latest?.findings ?? [];
      const plan = latest?.action_plan;
      const run = <Button disabled={busy} onClick={analyze}>{busy ? 'Analyzing…' : 'Run demo analysis'}</Button>;
      switch (path) {
        case '/agents':
          return <Panel title="Agent findings" action={run}>
            <Table label="Agent findings" rows={findings} rowKey={(row) => row.id} columns={['Agent', 'Finding']} render={(row) => [row.agent_name.replaceAll('_', ' '), row.summary]} empty="Run an analysis to see findings." />
          </Panel>;
        case '/decision-war-room':
          return <Panel title="Decision briefing" action={run}>
            <p>{plan?.narrative_summary ?? 'Run an analysis to prepare a briefing.'}</p>
            {plan && <p>Proposed spend {money(plan.feasible_spend)} · Cash retained {money(plan.remaining_cash)} · {plan.status}</p>}
            <Link to="/decision-lab">Review action plans in Decision Lab</Link>
          </Panel>;
        case '/demand':
          return <Panel title="Demand outlook">
            <Table label="Demand outlook" rows={[...products].sort((a, b) => b.demand - a.demand)} rowKey={(row) => row.product_id} columns={['Product', 'Demo demand estimate', 'Available units']} render={(row) => [row.name, row.demand, row.sellable_stock]} />
          </Panel>;
        case '/procurement':
          return <Panel title="Recommended purchases" action={run}>
            <Table label="Recommended purchases" rows={plan?.items ?? []} rowKey={(row) => row.id} columns={['Product', 'Units', 'Cost']} render={(row) => [row.product_name, row.recommended_qty, money(row.line_cost)]} empty="Run an analysis to calculate a purchase plan." />
          </Panel>;
        case '/marketing':
          return <Panel title="Promotion recommendations" action={run}>
            <Table label="Promotion recommendations" rows={latest?.recommendations ?? []} rowKey={(row) => row.id} columns={['Promotion', 'Reason']} render={(row) => [row.title, row.rationale]} empty="No qualifying promotions in the current analysis." />
          </Panel>;
        case '/copilot':
          return <Panel title="Ask about the fictional shop">
            <form onSubmit={(event) => {
              event.preventDefault();
              const topic = new FormData(event.currentTarget).get('topic');
              const replies = {
                stock: lowStock.length ? 'Below reorder point: ' + lowStock.map((item) => item.name).join(', ') + '.' : 'No products are below their reorder points.',
                budget: 'The configured budget is ' + money(finance.total_budget) + ' with a cash reserve of ' + money(finance.minimum_cash_reserve) + '.',
                marketing: latest ? (latest.recommendations.map((item) => item.title).join(', ') || 'No promotion qualified.') : 'Run a demo analysis in Marketing Studio to check for promotions.',
              };
              setAnswer(replies[topic]);
            }}>
              <Field label="Question"><select name="topic"><option value="stock">What should I reorder?</option><option value="budget">What is my budget?</option><option value="marketing">Which promotions qualify?</option></select></Field>
              <Button type="submit">Ask demo Copilot</Button>
            </form>
            <p role="status">{answer}</p>
          </Panel>;
        case '/reports':
          return <Panel title="Shop report">
            <Table label="Shop report" rows={[
              ['Products in catalogue', products.length],
              ['Products below reorder point', lowStock.length],
              ['Recorded analyses', analyses.length],
              ['Total budget', money(finance.total_budget)],
              ['Cash reserve', money(finance.minimum_cash_reserve)],
            ]} rowKey={([label]) => label} columns={['Measure', 'Value']} render={(row) => row} />
          </Panel>;
      }
    }}</AsyncState>
  </>;
}
