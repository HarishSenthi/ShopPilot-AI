import { dateKey, decimal, toPaise, uniqueId } from '../lib/format.js';

const shop = { id: 'fictional-corner-market', name: 'Corner Market', shop_type: 'Grocery shop', currency: 'INR', role: 'owner' };
const demoProducts = [
  ['rice-01', 'Basmati rice', 'Grains', 'GRN-001', 50, 16, 16, 34, 1140, 1450],
  ['milk-01', 'Whole milk', 'Dairy', 'DRY-018', 42, 12, 48, 28, 39, 60],
  ['oil-01', 'Sunflower oil', 'Pantry', 'PAN-024', 32, 10, 7, 21, 118, 165],
  ['biscuit-01', 'Oat biscuits', 'Snacks', 'SNK-012', 40, 10, 124, 16, 36, 60],
  ['apple-01', 'Gala apples', 'Produce', 'PRD-005', 36, 10, 9, 20, 84, 145],
  ['lentil-01', 'Red lentils', 'Grains', 'GRN-014', 34, 8, 28, 18, 83, 115],
  ['tea-01', 'Assam tea', 'Pantry', 'PAN-033', 22, 5, 18, 15, 98, 155],
  ['yogurt-01', 'Plain yoghurt', 'Dairy', 'DRY-025', 28, 8, 26, 12, 35, 50],
  ['potato-01', 'Baby potatoes', 'Produce', 'PRD-010', 35, 10, 38, 18, 31, 50],
];

function seed() {
  const products = demoProducts.map(([product_id, name, category, sku, target_stock, reorder_threshold, sellable_stock, demand, cost, price]) => ({
    product_id, name, category, sku, unit: 'pack', target_stock, reorder_threshold, sellable_stock, demand, cost, selling_price: price.toFixed(2),
    expired_stock: 0, expiring_soon_stock: product_id === 'milk-01' ? 12 : 0, batches: [],
  }));
  const sales = [6, 5, 4, 3, 2, 1, 0].map((ago, index) => {
    const relative = new Date();
    relative.setDate(relative.getDate() - ago);
    const quantity = [5, 8, 6, 10, 7, 11, 9][index];
    return { id: 'seed-' + index, sale_number: 'SP-' + (1001 + index), created_at: dateKey(relative) + 'T10:30:00', total_revenue: decimal(quantity * 166500), total_cogs: decimal(quantity * 122200), gross_profit: decimal(quantity * 44300), status: 'completed', payment_method: index % 2 ? 'upi' : 'cash', items: [] };
  });
  return { products, sales, expenses: [{ id: 'seed-expense', category: 'Operations', description: 'Utilities and weekly transport', amount: '3250.00', expense_date: dateKey() }], simulations: [], analyses: [], allocated: 0 };
}

const storageKey = 'shoppilot-fictional-v1';
function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (saved?.day === dateKey()) return saved.data;
  } catch { /* Session storage can be unavailable in private browsing. */ }
  return seed();
}

export function createDemoApi() {
  const data = restore();
  const mutationResults = new Map();
  const save = () => {
    try { sessionStorage.setItem(storageKey, JSON.stringify({ day: dateKey(), data })); }
    catch { /* The in-memory workspace still works. */ }
  };
  const read = (value) => structuredClone(value);
  const mutate = (key, action) => {
    if (key && mutationResults.has(key)) return read(mutationResults.get(key));
    const result = action();
    if (key) mutationResults.set(key, result);
    save();
    return read(result);
  };
  const byId = (id) => {
    const item = data.products.find(({ product_id }) => product_id === id);
    if (!item) throw new Error('Product could not be found.');
    return item;
  };
  const inventory = () => data.products.map((product) => ({
    ...product, needs_reorder: product.sellable_stock <= product.reorder_threshold,
    shortage_to_target: Math.max(0, product.target_stock - product.sellable_stock),
  }));
  function finance() {
    const today = dateKey();
    const period = today.slice(0, 7);
    const inMonth = data.sales.filter((sale) => sale.status === 'completed' && sale.created_at.startsWith(period));
    const sum = (key) => inMonth.reduce((total, sale) => total + toPaise(sale[key]), 0);
    const revenue = sum('total_revenue');
    const cogs = sum('total_cogs');
    const expenses = data.expenses.filter((item) => item.expense_date.startsWith(period)).reduce((total, expense) => total + toPaise(expense.amount), 0);
    return {
      period_start: period + '-01', period_end: today, revenue: decimal(revenue), cogs: decimal(cogs),
      gross_profit: decimal(revenue - cogs), operating_expenses: decimal(expenses), estimated_net_profit: decimal(revenue - cogs - expenses),
      budget_configured: true, total_budget: '5000.00', minimum_cash_reserve: '500.00', allocated_budget: decimal(data.allocated),
      spendable_procurement_budget: decimal(Math.max(0, 450000 - data.allocated)), warnings: [],
    };
  }

  function optimize(budget, reserve, horizon = 14, multiplier = 1) {
    let remaining = Math.max(0, budget - reserve - data.allocated);
    const recommended_items = [];
    const unresolved_shortages = [];
    const prioritized = inventory().filter(({ needs_reorder }) => needs_reorder).sort((a, b) => b.demand - a.demand);
    const proposed = prioritized.reduce((total, item) => total + item.shortage_to_target * Math.round(item.cost * 100), 0);
    for (const item of prioritized) {
      const unit = Math.round(item.cost * 100);
      const quantity = unit > 0 ? Math.min(item.shortage_to_target, Math.floor(remaining / unit)) : 0;
      if (quantity) {
        remaining -= quantity * unit;
        recommended_items.push({ product_id: item.product_id, product_name: item.name, supplier_name: 'Corner Market demo supplier', recommended_qty: quantity, unit_cost: decimal(unit), line_cost: decimal(unit * quantity), priority_reason: 'Below reorder point with recorded demand.' });
      }
      if (quantity < item.shortage_to_target) unresolved_shortages.push({ product_id: item.product_id, product_name: item.name, remaining_shortage: item.shortage_to_target - quantity, reason: unit > 0 ? 'Budget constraint' : 'Supplier cost unavailable' });
    }
    const spend = Math.max(0, budget - reserve - data.allocated) - remaining;
    const projections = inventory().map((item) => {
      const qty = recommended_items.find((line) => line.product_id === item.product_id)?.recommended_qty ?? 0;
      const stock = item.sellable_stock + qty;
      const demand = item.demand * multiplier / 7;
      const coverage = demand ? stock / demand : null;
      return { product_id: item.product_id, product_name: item.name, current_stock: item.sellable_stock, recommended_purchase_qty: qty, projected_post_order_stock: stock, estimated_stock_coverage_days: coverage, stockout_risk: coverage === null || coverage >= horizon ? 'low' : coverage >= horizon / 2 ? 'medium' : 'high' };
    });
    return { recommended_items, unresolved_shortages, projections, total_proposed_spend: decimal(proposed), total_spend: decimal(spend), remaining_total_cash: decimal(Math.max(0, budget - data.allocated - spend)), remaining_spendable_budget: decimal(remaining) };
  }

  return {
    shops: async () => [shop],
    health: async () => ({ status: 'ok' }),
    inventory: async () => ({ as_of_date: dateKey(), products: read(inventory()) }),
    products: async () => inventory().map((product) => ({ ...product, id: product.product_id, current_stock: product.sellable_stock })),
    sales: async () => read(data.sales.toReversed()),
    expenses: async () => read(data.expenses.toReversed()),
    finance: async () => finance(),
    dashboard: async () => {
      const items = inventory();
      return {
        as_of_date: dateKey(), finance_summary: finance(), recent_sales: read(data.sales.toReversed().slice(0, 10)),
        inventory_kpis: { active_products_count: items.length, low_stock_products_count: items.filter((item) => item.needs_reorder).length, expiring_soon_products_count: items.filter((item) => item.expiring_soon_stock).length, expired_batches_count: 0 },
        low_stock_products: items.filter((item) => item.needs_reorder),
        today_sales: { sale_count: data.sales.filter((sale) => sale.created_at.startsWith(dateKey())).length },
        pending_action_plans_count: data.analyses.filter((run) => run.action_plan.status === 'pending').length,
      };
    },
    recordSale: async (_id, body, key) => mutate(key, () => {
      const quantities = new Map();
      for (const item of body.items) quantities.set(item.product_id, (quantities.get(item.product_id) ?? 0) + item.quantity);
      const lines = Array.from(quantities, ([id, quantity]) => {
        const product = byId(id);
        if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > product.sellable_stock) throw new Error('Enter a quantity within the sellable stock for ' + product.name + '.');
        return { product_id: id, quantity, revenue: toPaise(product.selling_price) * quantity, cost: Math.round(product.cost * 100) * quantity };
      });
      const revenue = lines.reduce((sum, item) => sum + item.revenue, 0);
      const cogs = lines.reduce((sum, item) => sum + item.cost, 0);
      for (const item of lines) byId(item.product_id).sellable_stock -= item.quantity;
      const transaction = { id: uniqueId(), sale_number: 'SP-' + (1001 + data.sales.length), created_at: new Date().toISOString(), total_revenue: decimal(revenue), total_cogs: decimal(cogs), gross_profit: decimal(revenue - cogs), status: 'completed', payment_method: body.payment_method, items: lines };
      data.sales.push(transaction);
      return transaction;
    }),
    recordExpense: async (_id, body, key) => mutate(key, () => {
      if (!(toPaise(body.amount) > 0)) throw new Error('Enter a positive expense amount.');
      const item = { ...body, id: uniqueId() };
      data.expenses.push(item);
      return item;
    }),
    receiveStock: async (_id, body, key) => mutate(key, () => {
      const item = byId(body.product_id);
      item.sellable_stock += body.received_quantity;
      item.cost = Number(body.unit_cost);
      item.batches.push({ ...body, id: uniqueId(), remaining_quantity: body.received_quantity });
      return item;
    }),
    adjustStock: async (_id, body, key) => mutate(key, () => {
      const item = byId(body.product_id);
      if (item.sellable_stock + body.quantity_delta < 0 || !body.quantity_delta) throw new Error('This adjustment would leave an invalid stock count.');
      item.sellable_stock += body.quantity_delta;
      return item;
    }),
    createProduct: async (_id, body) => mutate(null, () => {
      if (data.products.some((item) => item.sku === body.sku)) throw new Error('A product with this SKU already exists.');
      const item = { ...body, product_id: uniqueId(), sellable_stock: 0, demand: 0, cost: 0, expired_stock: 0, expiring_soon_stock: 0, batches: [] };
      data.products.push(item);
      return item;
    }),
    updateProduct: async (_id, productId, body) => mutate(null, () => {
      if (data.products.some((item) => item.sku === body.sku && item.product_id !== productId)) throw new Error('A product with this SKU already exists.');
      return Object.assign(byId(productId), body);
    }),
    simulations: async () => read(data.simulations),
    simulate: async (_id, body) => mutate(null, () => {
      const budget = toPaise(body.total_budget);
      const reserve = toPaise(body.minimum_cash_reserve);
      if (!(budget >= reserve && reserve >= 0)) throw new Error('Cash reserve must be between zero and the budget.');
      const baseline_plan = optimize(500000, 50000);
      const simulated_plan = optimize(budget, reserve, body.horizon_days, Number(body.demand_multiplier ?? '1.00'));
      const item = {
        id: uniqueId(), name: body.name, created_at: new Date().toISOString(), baseline_plan, simulated_plan,
        spending_comparison: { baseline_spend: baseline_plan.total_spend, simulated_spend: simulated_plan.total_spend, spend_delta: decimal(toPaise(simulated_plan.total_spend) - toPaise(baseline_plan.total_spend)), simulated_remaining_total_cash: simulated_plan.remaining_total_cash },
        product_projections: simulated_plan.projections, assumptions: ['Uses the fictional shop’s recent demand and supplier costs.'], stockout_risks: [],
      };
      data.simulations.unshift(item);
      return item;
    }),
    analyses: async () => read(data.analyses),
    analysis: async (_id, run) => read(data.analyses.find(({ id }) => id === run)),
    actionPlan: async (_id, plan) => read(data.analyses.find(({ action_plan }) => action_plan.id === plan)?.action_plan),
    runAnalysis: async () => mutate(null, () => {
      const plan = optimize(500000, 50000);
      const now = new Date().toISOString();
      const biscuit = byId('biscuit-01');
      const biscuitPrice = toPaise(biscuit.selling_price);
      const promo = biscuit.sellable_stock > biscuit.target_stock && biscuitPrice * 0.9 - biscuit.cost * 100 >= biscuitPrice * 0.9 * 0.15
        ? [{ id: uniqueId(), action_type: 'promotional_discount', title: '10% off oat biscuits', rationale: 'Stock is above target and a 10% discount preserves at least a 15% gross margin.', estimated_effect: { discounted_selling_price: decimal(Math.round(biscuitPrice * 0.9)) }, uncertainty_notes: [], missing_data: [] }] : [];
      const result = {
        id: uniqueId(), status: 'completed', created_at: now, recommendations: promo,
        findings: [
          ['inventory', 'Inventory checks flagged ' + inventory().filter(({ needs_reorder }) => needs_reorder).length + ' products below their reorder points.'],
          ['demand', 'Recent fictional sales were used to prioritize stock needs.'],
          ['finance', 'The ₹500 reserve is included in the procurement constraint.'],
          ['marketing', promo.length ? 'One promotion passed the margin check.' : 'No promotion passed the stock and margin checks.'],
          ['central_manager', 'The purchase plan was ranked within the shop’s remaining budget.'],
        ].map(([agent_name, summary]) => ({ id: uniqueId(), agent_name, summary, status: 'ok', structured_payload: {}, missing_data: [] })),
        action_plan: { id: uniqueId(), status: 'pending', created_at: now, feasible_spend: plan.total_spend, remaining_cash: plan.remaining_total_cash, narrative_summary: 'Review the proposed procurement for the fictional shop.', optimizer_metadata: plan, items: plan.recommended_items.map((line) => ({ ...line, id: uniqueId(), action_type: 'purchase', unit_price: line.unit_cost, status: 'pending' })) },
      };
      data.analyses.unshift(result);
      return result;
    }),
    reviewPlan: async (_id, id, decision, _body, key) => mutate(key, () => {
      const plan = data.analyses.find(({ action_plan }) => action_plan.id === id)?.action_plan;
      if (!plan || plan.status !== 'pending') throw new Error('This plan has already been reviewed.');
      plan.status = decision === 'approve' ? 'approved' : 'rejected';
      for (const item of plan.items) item.status = plan.status;
      return plan;
    }),
  };
}
