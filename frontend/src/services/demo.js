import { dateKey, decimal, toPaise, uniqueId } from '../lib/format.js';

const shop = { id: 'fictional-corner-market', name: 'Corner Market', shop_type: 'grocery', currency: 'INR', locale: 'en-IN', role: 'owner' };
const demoSupplier = { id: 'corner-wholesale', name: 'Corner Wholesale', lead_time_days: 2 };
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
    const weights = [0, 12, 28, 40, 59, 70, 86, 100];
    const items = products.map((product, line) => {
      const quantity = Math.floor(product.demand * weights[index + 1] / 100) - Math.floor(product.demand * weights[index] / 100);
      return { id: 'seed-line-' + index + '-' + line, product_id: product.product_id, quantity, revenue: quantity * toPaise(product.selling_price), cost: quantity * product.cost * 100 };
    }).filter(({ quantity }) => quantity > 0);
    const revenue = items.reduce((sum, item) => sum + item.revenue, 0);
    const cogs = items.reduce((sum, item) => sum + item.cost, 0);
    return { id: 'seed-' + index, sale_number: 'SP-' + (1001 + index), created_at: dateKey(relative) + 'T10:30:00', total_revenue: decimal(revenue), total_cogs: decimal(cogs), gross_profit: decimal(revenue - cogs), status: 'completed', payment_method: index % 2 ? 'upi' : 'cash', items };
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
  data.shop ??= { ...shop };
  data.suppliers ??= [{ ...demoSupplier }];
  data.prices ??= data.products.filter((item) => item.cost > 0).map((item) => ({
    id: 'quote-' + item.product_id, product_id: item.product_id, supplier_id: demoSupplier.id,
    unit_cost: decimal(Math.round(item.cost * 100)), min_order_qty: 1, pack_size: 1, max_stock_limit: null, is_preferred: true,
  }));
  data.movements ??= [];
  data.members ??= [];
  const today = new Date();
  data.budget ??= { period_start: dateKey(today).slice(0, 7) + '-01', period_end: dateKey(new Date(today.getFullYear(), today.getMonth() + 1, 0)), total_budget: '5000.00', minimum_cash_reserve: '500.00' };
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
      budget_configured: today >= data.budget.period_start && today <= data.budget.period_end,
      total_budget: data.budget.total_budget, minimum_cash_reserve: data.budget.minimum_cash_reserve, allocated_budget: decimal(data.allocated),
      spendable_procurement_budget: decimal(Math.max(0, toPaise(data.budget.total_budget) - toPaise(data.budget.minimum_cash_reserve) - data.allocated)), warnings: [],
    };
  }

  function optimize(budget, reserve, horizon = 14, multiplier = 1, scenario = {}) {
    let remaining = Math.max(0, budget - reserve - data.allocated);
    const recommended_items = [];
    const unresolved_shortages = [];
    const quoteFor = (id) => data.prices.filter((quote) => quote.product_id === id && toPaise(quote.unit_cost) > 0)
      .sort((a, b) => Number(b.is_preferred) - Number(a.is_preferred) || toPaise(a.unit_cost) - toPaise(b.unit_cost))[0];
    const discountFor = (id) => Number(scenario.discount_percentages?.[id] ?? 0);
    const demandFor = (item) => Number(scenario.demand_overrides?.[item.product_id] ?? (item.demand * multiplier * (1 + discountFor(item.product_id) / 200) / 7));
    const priorityFor = (item) => Number(scenario.product_priorities?.[item.product_id] ?? demandFor(item));
    const unitCostFor = (item, quote) => {
      if (!quote) return 0;
      const replacement = scenario.supplier_price_overrides?.find((override) => override.product_id === item.product_id && (!override.supplier_id || override.supplier_id === quote.supplier_id));
      return toPaise(replacement?.unit_cost ?? quote.unit_cost);
    };
    const prioritized = inventory().filter(({ needs_reorder }) => needs_reorder).map((item) => {
      const scaled = multiplier !== 1 || scenario.demand_overrides?.[item.product_id] != null;
      const target = scaled ? Math.max(item.target_stock, Math.round(demandFor(item) * horizon)) : item.target_stock;
      const quote = quoteFor(item.product_id);
      return { ...item, quote, supplierCost: unitCostFor(item, quote), shortage_to_target: Math.max(0, target - item.sellable_stock) };
    }).sort((a, b) => priorityFor(b) - priorityFor(a));
    const proposed = prioritized.reduce((total, item) => total + item.shortage_to_target * item.supplierCost, 0);
    for (const item of prioritized) {
      const { quote, supplierCost: unit } = item;
      const pack = quote?.pack_size ?? 1;
      const available = quote?.max_stock_limit == null ? item.shortage_to_target : Math.max(0, quote.max_stock_limit - item.sellable_stock);
      const possible = unit ? Math.floor(Math.min(available, item.shortage_to_target, remaining / unit) / pack) * pack : 0;
      const quantity = possible >= (quote?.min_order_qty ?? 1) ? possible : 0;
      if (quantity) {
        remaining -= quantity * unit;
        recommended_items.push({ product_id: item.product_id, product_name: item.name, supplier_id: quote.supplier_id, supplier_name: data.suppliers.find(({ id }) => id === quote.supplier_id)?.name, recommended_qty: quantity, unit_cost: decimal(unit), line_cost: decimal(unit * quantity), priority_reason: 'Below reorder point with recorded demand.' });
      }
      if (quantity < item.shortage_to_target) unresolved_shortages.push({ product_id: item.product_id, product_name: item.name, remaining_shortage: item.shortage_to_target - quantity, reason: unit > 0 ? 'Budget constraint' : 'Supplier cost unavailable' });
    }
    const spend = Math.max(0, budget - reserve - data.allocated) - remaining;
    const projections = inventory().map((item) => {
      const qty = recommended_items.find((line) => line.product_id === item.product_id)?.recommended_qty ?? 0;
      const stock = item.sellable_stock + qty;
      const demand = demandFor(item);
      const coverage = demand ? stock / demand : null;
      const discount = discountFor(item.product_id);
      return { product_id: item.product_id, product_name: item.name, current_stock: item.sellable_stock, recommended_purchase_qty: qty, projected_post_order_stock: stock, estimated_stock_coverage_days: coverage,
        stockout_risk: coverage === null || coverage >= horizon / 2 ? 'low' : coverage >= 3 ? 'medium' : 'high',
        applied_discount_pct: discount, effective_selling_price: decimal(Math.round(toPaise(item.selling_price) * (1 - discount / 100))) };
    });
    return { recommended_items, unresolved_shortages, projections, total_proposed_spend: decimal(proposed), total_spend: decimal(spend), remaining_total_cash: decimal(Math.max(0, budget - data.allocated - spend)), remaining_spendable_budget: decimal(remaining) };
  }

  return {
    shops: async () => [read(data.shop)],
    updateShop: async (_id, body) => mutate(null, () => Object.assign(data.shop, body)),
    members: async () => read(data.members),
    saveMember: async (_id, body) => mutate(null, () => {
      const current = data.members.find((item) => item.user_id === body.user_id);
      if (current) return Object.assign(current, body);
      const member = { id: uniqueId(), ...body };
      data.members.push(member);
      return member;
    }),
    budget: async () => read(data.budget),
    saveBudget: async (_id, body) => mutate(null, () => {
      data.allocated = 0;
      data.budget = { ...body };
      return data.budget;
    }),
    suppliers: async () => read(data.suppliers),
    supplierPrices: async () => read(data.prices),
    createSupplier: async (_id, body) => mutate(null, () => {
      const supplier = { id: uniqueId(), ...body };
      data.suppliers.push(supplier);
      return supplier;
    }),
    saveSupplierPrice: async (_id, body) => mutate(null, () => {
      const price = data.prices.find((item) => item.product_id === body.product_id && item.supplier_id === body.supplier_id);
      if (price) return Object.assign(price, body);
      const quote = { id: uniqueId(), ...body };
      data.prices.push(quote);
      return quote;
    }),
    stockMovements: async () => read(data.movements.toReversed()),
    askCopilot: async (_id, body) => {
      const language = body.language === 'ta' || (body.language === 'auto' && /[\u0B80-\u0BFF]/.test(body.question)) ? 'ta' : 'en';
      const low = inventory().filter((item) => item.needs_reorder);
      const names = low.map((item) => item.name).join(', ');
      const funds = finance().spendable_procurement_budget;
      return {
        language, provider: 'demo', read_only: true,
        answer: language === 'ta' ? `மாதிரிக் கடையில் ${low.length} பொருட்களுக்கு மறுகொள்முதல் தேவை. கொள்முதல் வரவு செலவுத் தொகை ₹${funds}.`
          : `In this fictional shop, ${names || 'no products'} ${low.length === 1 ? 'is' : 'are'} at or below the reorder point. The spendable procurement budget is ₹${funds}.`,
        facts_used: low.map((item) => ({ entity_id: item.product_id, fact: item.name + ': ' + item.sellable_stock + ' units available' })),
        uncertainty_notes: [language === 'ta' ? 'இது மாதிரித் தரவு.' : 'Demo replies summarize the fictional shop’s stock and budget.'],
      };
    },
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
      const transaction = { id: uniqueId(), sale_number: 'SP-' + (1001 + data.sales.length), created_at: new Date().toISOString(), total_revenue: decimal(revenue), total_cogs: decimal(cogs), gross_profit: decimal(revenue - cogs), status: 'completed', payment_method: body.payment_method, items: lines };
      for (const item of lines) {
        byId(item.product_id).sellable_stock -= item.quantity;
        data.movements.push({ id: uniqueId(), product_id: item.product_id, movement_type: 'sale_out', quantity_delta: -item.quantity, created_at: transaction.created_at, notes: transaction.sale_number });
      }
      data.sales.push(transaction);
      return transaction;
    }),
    reverseSale: async (_id, saleId, body) => mutate(null, () => {
      const sale = data.sales.find(({ id }) => id === saleId);
      if (!sale || sale.status !== 'completed') throw new Error('This sale cannot be reversed.');
      sale.status = 'reversed';
      sale.reversed_at = new Date().toISOString();
      for (const item of sale.items) {
        byId(item.product_id).sellable_stock += item.quantity;
        data.movements.push({ id: uniqueId(), product_id: item.product_id, movement_type: 'sale_reversal', quantity_delta: item.quantity, created_at: sale.reversed_at, notes: body.reason || sale.sale_number });
      }
      return sale;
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
      const batch = { ...body, id: uniqueId(), remaining_quantity: body.received_quantity };
      item.batches.push(batch);
      data.movements.push({ id: uniqueId(), product_id: item.product_id, movement_type: 'purchase_in', quantity_delta: body.received_quantity, created_at: new Date().toISOString() });
      return item;
    }),
    adjustStock: async (_id, body, key) => mutate(key, () => {
      const item = byId(body.product_id);
      if (item.sellable_stock + body.quantity_delta < 0 || !body.quantity_delta) throw new Error('This adjustment would leave an invalid stock count.');
      if (body.batch_id) {
        const batch = item.batches.find(({ id }) => id === body.batch_id);
        if (!batch || batch.remaining_quantity + body.quantity_delta < 0) throw new Error('This adjustment exceeds the available batch stock.');
        batch.remaining_quantity += body.quantity_delta;
      }
      item.sellable_stock += body.quantity_delta;
      data.movements.push({ id: uniqueId(), product_id: item.product_id, ...body, created_at: new Date().toISOString() });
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
      const baseline_plan = optimize(toPaise(data.budget.total_budget), toPaise(data.budget.minimum_cash_reserve));
      const simulated_plan = optimize(budget, reserve, body.horizon_days, Number(body.demand_multiplier ?? '1.00'), body);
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
      const plan = optimize(toPaise(data.budget.total_budget), toPaise(data.budget.minimum_cash_reserve));
      const now = new Date().toISOString();
      const biscuit = byId('biscuit-01');
      const biscuitPrice = toPaise(biscuit.selling_price);
      const promo = biscuit.sellable_stock > biscuit.target_stock && biscuitPrice * 0.9 - biscuit.cost * 100 >= biscuitPrice * 0.9 * 0.15
        ? [{ id: uniqueId(), product_id: biscuit.product_id, action_type: 'promotional_discount', title: '10% off oat biscuits', rationale: 'Stock is above target and a 10% discount preserves at least a 15% gross margin.', estimated_effect: { discount_pct: 10, discounted_selling_price: decimal(Math.round(biscuitPrice * 0.9)) }, supporting_facts: [{ fact: biscuit.sellable_stock + ' packs available against a target of ' + biscuit.target_stock }], uncertainty_notes: ['Demand lift is an estimate.'], missing_data: [] }] : [];
      const result = {
        id: uniqueId(), status: 'completed', created_at: now, recommendations: promo,
        findings: [
          ['inventory', 'Inventory checks flagged ' + inventory().filter(({ needs_reorder }) => needs_reorder).length + ' products below their reorder points.'],
          ['demand', 'Recent fictional sales were used to prioritize stock needs.'],
          ['finance', 'The ₹' + data.budget.minimum_cash_reserve + ' reserve is included in the procurement constraint.'],
          ['marketing', promo.length ? 'One promotion passed the margin check.' : 'No promotion passed the stock and margin checks.'],
          ['central_manager', 'The purchase plan was ranked within the shop’s remaining budget.'],
        ].map(([agent_name, summary]) => ({ id: uniqueId(), agent_name, summary, status: 'ok', structured_payload: {}, missing_data: [] })),
        action_plan: { id: uniqueId(), status: 'pending', created_at: now, feasible_spend: plan.total_spend, remaining_cash: plan.remaining_total_cash, narrative_summary: 'Review the proposed procurement for the fictional shop.', optimizer_metadata: plan, items: plan.recommended_items.map((line) => ({ ...line, id: uniqueId(), action_type: 'purchase', unit_price: line.unit_cost, status: 'pending' })) },
      };
      data.analyses.unshift(result);
      return result;
    }),
    reviewPlan: async (_id, id, decision, body, key) => mutate(key, () => {
      const plan = data.analyses.find(({ action_plan }) => action_plan.id === id)?.action_plan;
      if (!plan || !['pending', 'partially_approved'].includes(plan.status)) throw new Error('This plan has already been reviewed.');
      for (const item of plan.items) {
        if (item.status === 'pending' && (decision === 'reject' || !body?.item_ids || body.item_ids.includes(item.id))) {
          item.status = decision === 'approve' ? 'approved' : 'rejected';
        }
      }
      plan.status = decision === 'reject' ? 'rejected' : plan.items.some((item) => item.status === 'pending') ? 'partially_approved' : 'approved';
      return plan;
    }),
  };
}
