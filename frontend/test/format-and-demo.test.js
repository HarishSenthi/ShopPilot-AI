import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDemoApi } from '../src/services/demo.js';
import { decimal, salesSeries, toPaise } from '../src/lib/format.js';

test('money is parsed and formatted in integer paise', () => {
  assert.equal(toPaise('500.01'), 50001);
  assert.equal(toPaise('0.90'), 90);
  assert.equal(decimal(toPaise('-10.19')), '-10.19');
  assert.ok(Number.isNaN(toPaise('1.234')));
});

test('revenue trend excludes transactions outside its window and reversals', () => {
  const transaction = { total_revenue: '12.45', status: 'completed', created_at: '2026-12-10T12:00:00' };
  const series = salesSeries([transaction, { ...transaction, status: 'reversed' }, { ...transaction, created_at: '2026-12-05T12:00:00' }], '2026-12-12');
  assert.equal(series.length, 7);
  assert.equal(series.reduce((sum, entry) => sum + entry.revenue, 0), 12.45);
});

test('demo sales update stock once per idempotency key and reject excess quantity', async () => {
  const demo = createDemoApi();
  const id = (await demo.shops())[0].id;
  const { products } = await demo.inventory(id);
  const original = products[0];
  const body = { items: [{ product_id: original.product_id, quantity: 2 }], payment_method: 'cash' };
  const first = await demo.recordSale(id, body, 'test-sale');
  const retried = await demo.recordSale(id, body, 'test-sale');
  assert.equal(first.id, retried.id);
  await assert.rejects(demo.recordSale(id, { ...body, items: [{ ...body.items[0], quantity: original.sellable_stock }] }, 'over-stock'), /sellable stock/);
  const next = (await demo.inventory(id)).products[0];
  assert.equal(next.sellable_stock, original.sellable_stock - 2);
});

test('demo simulation preserves its cash reserve and approval preserves stock', async () => {
  const demo = createDemoApi();
  const id = (await demo.shops())[0].id;
  const body = { name: 'Test', total_budget: '5000.00', minimum_cash_reserve: '500.00', horizon_days: 14 };
  const scenario = await demo.simulate(id, body);
  const smaller = await demo.simulate(id, { ...body, total_budget: '900.00' });
  assert.ok(toPaise(scenario.simulated_plan.total_spend) > toPaise(smaller.simulated_plan.total_spend));
  assert.ok(toPaise(smaller.simulated_plan.remaining_total_cash) >= 50000);
  const inventory = await demo.inventory(id);
  const run = await demo.runAnalysis(id);
  await demo.reviewPlan(id, run.action_plan.id, 'approve', {}, 'approval');
  assert.deepEqual(await demo.inventory(id), inventory);
  assert.equal((await demo.actionPlan(id, run.action_plan.id)).status, 'approved');
});
