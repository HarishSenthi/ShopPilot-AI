import { useEffect, useState } from 'react';
import { ArrowDown, Boxes, Calculator, IndianRupee, PackagePlus, Plus, ReceiptText, Search, Trash2, Wallet } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { dateKey, day, money, titleCase, toPaise, uniqueId } from '../lib/format.js';
import { useShopQuery, useWorkspace } from '../lib/workspace.jsx';
import { AsyncState, Button, EditDialog, Empty, Field, Metric, Notice, PageHeading, Panel, Status, Table } from '../components/ui.jsx';
import { ProductName } from './Dashboard.jsx';
import { BudgetEditor } from './Management.jsx';

function MoneyField({ label, name, defaultValue, min = 0, required = true }) {
  return <Field label={label} name={name} type="number" min={min} max="9999999999.99" step="0.01" defaultValue={defaultValue} required={required} />;
}

function InventoryDialog({ form, products, onClose, onDone }) {
  const { api, shop, refresh } = useWorkspace();
  const item = form.item;
  const catalogue = ['new', 'edit'].includes(form.type);
  const receiving = form.type === 'receive';
  const title = { new: 'Add a product', edit: 'Edit product', receive: 'Receive stock', adjust: 'Remove stock' }[form.type];
  async function save(data, key) {
    if (catalogue) {
      const body = { name: data.name.trim(), sku: data.sku.trim(), category: data.category.trim(), unit: data.unit.trim(), selling_price: data.selling_price, target_stock: Number(data.target_stock), reorder_threshold: Number(data.reorder_threshold) };
      if (!body.name || !body.sku || !body.category || !body.unit) throw new Error('Fill in the name, SKU, category, and unit.');
      if (body.target_stock < body.reorder_threshold) throw new Error('Target stock must be at least the reorder point.');
      if (item) await api.updateProduct(shop.id, item.product_id, body);
      else await api.createProduct(shop.id, body);
    } else if (receiving) {
      if (!data.batch_code.trim()) throw new Error('Enter a batch code.');
      await api.receiveStock(shop.id, { product_id: data.product_id, batch_code: data.batch_code.trim(), received_quantity: Number(data.quantity), unit_cost: data.unit_cost, expiry_date: data.expiry_date || null }, key);
    } else {
      await api.adjustStock(shop.id, { product_id: data.product_id, batch_id: form.batch?.id ?? null, movement_type: data.movement_type, quantity_delta: -Number(data.quantity), notes: data.notes.trim() || null }, key);
    }
    onDone(catalogue ? (item ? 'Product updated.' : 'Product added.') : receiving ? 'Stock batch received.' : 'Stock adjustment recorded.');
    refresh();
  }
  return <EditDialog title={title} submit={catalogue ? 'Save product' : receiving ? 'Receive batch' : 'Record adjustment'} onClose={onClose} onSave={save}>
    {catalogue ? <div className="fields-two">
      <Field label="Product name" name="name" defaultValue={item?.name} maxLength={180} required />
      <Field label="SKU" name="sku" defaultValue={item?.sku} maxLength={64} required />
      <Field label="Category" name="category" defaultValue={item?.category} maxLength={80} required />
      <Field label="Unit" name="unit" defaultValue={item?.unit ?? 'pack'} maxLength={32} required />
      <MoneyField label="Selling price (₹)" name="selling_price" defaultValue={item?.selling_price} />
      <Field label="Reorder at" name="reorder_threshold" type="number" min="0" max="2147483647" step="1" defaultValue={item?.reorder_threshold ?? 5} required />
      <Field label="Target stock" name="target_stock" type="number" min="0" max="2147483647" step="1" defaultValue={item?.target_stock ?? 20} required />
    </div> : <>
      {form.batch && <p className="muted">Batch {form.batch.batch_code} · {form.batch.remaining_quantity} available</p>}
      <Field label="Product"><select name="product_id" required defaultValue={item?.product_id ?? ''}><option value="" disabled>Choose a product</option>{products.filter((product) => form.batch ? product.product_id === item.product_id : receiving || product.sellable_stock > 0).map((product) => <option key={product.product_id} value={product.product_id}>{product.name} ({product.sellable_stock} available)</option>)}</select></Field>
      <div className="fields-two"><Field label="Quantity" name="quantity" type="number" min="1" max={form.batch?.remaining_quantity ?? 2147483647} step="1" required />
        {receiving ? <MoneyField label="Unit cost (₹)" name="unit_cost" /> : <Field label="Reason"><select name="movement_type"><option value="adjustment">Stock count correction</option><option value="wastage">Wastage</option></select></Field>}</div>
      {receiving ? <div className="fields-two"><Field name="batch_code" label="Batch code" maxLength={64} required /><Field name="expiry_date" label="Expiry date (optional)" type="date" /></div>
        : <Field label="Notes (optional)"><textarea name="notes" maxLength={500} rows={3} /></Field>}
    </>}
  </EditDialog>;
}

function StockMovements({ products }) {
  const query = useShopQuery('stockMovements');
  return <AsyncState query={query}>{([rows]) => <Table label="Stock movement ledger" rows={rows} rowKey={(item) => item.id} columns={['Date', 'Product', 'Movement', 'Units', 'Notes']} empty="No stock movements recorded"
    render={(item) => [day(item.created_at), products.find((product) => product.product_id === item.product_id)?.name ?? 'Archived product', titleCase(item.movement_type), item.quantity_delta > 0 ? '+' + item.quantity_delta : item.quantity_delta, item.notes ?? '—']} />}</AsyncState>;
}

export function Inventory() {
  const { shop } = useWorkspace();
  const canEdit = ['owner', 'manager'].includes(shop.role);
  const query = useShopQuery('inventory');
  const [filter, setFilter] = useState('');
  const [stock, setStock] = useState('all');
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState('');
  const [batchesFor, setBatchesFor] = useState('');
  const [movements, setMovements] = useState(false);
  return <>
    <PageHeading title="Inventory" actions={canEdit && <Button icon={Plus} onClick={() => { setNotice(''); setForm({ type: 'new' }); }}>Add product</Button>}>Monitor availability, reorder points, and incoming batches.</PageHeading>
    {notice && <Notice kind="success">{notice}</Notice>}
    <AsyncState query={query}>{([inventory]) => {
      const { products } = inventory;
      const normalized = filter.trim().toLowerCase();
      const rows = products.filter((item) => [item.name, item.category, item.sku].some((value) => value.toLowerCase().includes(normalized)))
        .filter((item) => stock === 'all' || (stock === 'low' ? item.needs_reorder : item.expiring_soon_stock > 0));
      const selected = products.find((item) => item.product_id === batchesFor);
      return <>
        <div className="metrics-grid three">
          <Metric label="Products in catalogue" value={products.length} icon={Boxes} />
          <Metric label="At reorder point" value={products.filter((item) => item.needs_reorder).length} icon={ArrowDown} tone="amber" />
          <Metric label="Units expiring soon" value={products.reduce((sum, item) => sum + item.expiring_soon_stock, 0)} icon={ReceiptText} tone="slate" />
        </div>
        <Panel title="Product catalogue" description={rows.length + ' of ' + products.length + ' products'} action={canEdit && products.length > 0 && <Button variant="secondary" icon={PackagePlus} onClick={() => { setNotice(''); setForm({ type: 'receive' }); }}>Receive stock</Button>}>
          <div className="filters">
            <label className="search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Search products" placeholder="Search product, category or SKU" value={filter} onChange={(event) => setFilter(event.target.value)} /></label>
            <select aria-label="Filter by stock status" value={stock} onChange={(event) => setStock(event.target.value)}><option value="all">All stock</option><option value="low">At reorder point</option><option value="expiry">Expiring soon</option></select>
          </div>
          <Table label="Product catalogue" rows={rows} rowKey={(item) => item.product_id} columns={['Product', 'Available', 'Reorder at', 'Selling price', 'Status', 'Actions']} empty={products.length ? 'No products match the filters' : 'No products in the catalogue'}
            render={(item) => [<ProductName product={item} />, item.sellable_stock, item.reorder_threshold, money(item.selling_price), <Status value={!item.sellable_stock ? 'out of stock' : item.needs_reorder ? 'low stock' : 'available'} />,
              <div className="row-actions"><button type="button" aria-label={'View batches for ' + item.name} aria-expanded={batchesFor === item.product_id} onClick={() => setBatchesFor((previous) => previous === item.product_id ? '' : item.product_id)}>Batches</button>
                {canEdit && <button type="button" onClick={() => { setNotice(''); setForm({ type: 'edit', item }); }} aria-label={'Edit ' + item.name}>Edit</button>}
                {canEdit && item.sellable_stock > 0 && <button type="button" onClick={() => { setNotice(''); setForm({ type: 'adjust', item }); }} aria-label={'Adjust ' + item.name}>Adjust</button>}</div>]} />
        </Panel>
        {selected && <Panel title={selected.name + ' batches'} action={<Button variant="secondary" onClick={() => setBatchesFor('')}>Close batches</Button>}>
          <Table label="Inventory batches" columns={['Batch', 'Remaining', 'Expiry', 'Unit cost', ...(canEdit ? ['Actions'] : [])]} rows={selected.batches ?? []} rowKey={(item) => item.id} empty="No batches recorded for this product"
            render={(item) => [item.batch_code, item.remaining_quantity, day(item.expiry_date), money(item.unit_cost),
              ...(canEdit ? [item.remaining_quantity > 0 ? <Button variant="secondary" aria-label={'Adjust batch ' + item.batch_code} onClick={() => { setNotice(''); setForm({ type: 'adjust', item: selected, batch: item }); }}>Adjust batch</Button> : '—'] : [])]} />
        </Panel>}
        <Panel title="Stock movement ledger" description="Receipts, sales, adjustments, and wastage" action={<Button variant="secondary" aria-expanded={movements} onClick={() => setMovements((value) => !value)}>{movements ? 'Hide movements' : 'Show movements'}</Button>}>
          {movements && <StockMovements products={products} />}
        </Panel>
        {form && <InventoryDialog form={form} products={products} onClose={() => setForm(null)} onDone={setNotice} />}
      </>;
    }}</AsyncState>
  </>;
}

function SaleDialog({ products, onClose, onDone }) {
  const { api, shop, refresh } = useWorkspace();
  const [lines, setLines] = useState(() => [{ id: uniqueId(), product: '', quantity: '1' }]);
  const selected = (id) => products.find((item) => item.product_id === id);
  const change = (id, update) => setLines((current) => current.map((line) => line.id === id ? { ...line, ...update } : line));
  const total = lines.reduce((sum, line) => sum + (toPaise(selected(line.product)?.selling_price) || 0) * (Number(line.quantity) || 0), 0);
  async function save(data, key) {
    const items = lines.map(({ product, quantity }) => ({ product_id: product, quantity: Number(quantity) }));
    await api.recordSale(shop.id, { items, payment_method: data.payment_method, notes: data.notes?.trim() || null }, key);
    onDone('Sale recorded. Stock and revenue are updated.');
    refresh();
  }
  return <EditDialog title="Record a sale" submit="Record sale" onSave={save} onClose={onClose}>
    {lines.map((line, index) => <div className="sale-line" key={line.id}>
      <Field label={'Product ' + (index + 1)}><select name={'product-' + index} required value={line.product} onChange={(event) => change(line.id, { product: event.target.value, quantity: '1' })}><option value="" disabled>Choose an in-stock product</option>{products.filter((item) => item.product_id === line.product || !lines.some((other) => other.product === item.product_id)).map((item) => <option key={item.product_id} value={item.product_id}>{item.name} · {item.sellable_stock} left</option>)}</select></Field>
      <Field label="Quantity" type="number" name={'quantity-' + index} value={line.quantity} min="1" max={selected(line.product)?.sellable_stock ?? 1} step="1" required onChange={(event) => change(line.id, { quantity: event.target.value })} />
      {lines.length > 1 && <button type="button" className="icon-button" aria-label={'Remove product line ' + (index + 1)} onClick={() => setLines((current) => current.filter((item) => item.id !== line.id))}><Trash2 size={17} aria-hidden="true" /></button>}
    </div>)}
    {lines.length < products.length && <Button variant="secondary" icon={Plus} onClick={() => setLines((current) => [...current, { id: uniqueId(), product: '', quantity: '1' }])}>Add sale line</Button>}
    <div className="fields-two">
      <Field label="Payment method"><select name="payment_method"><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option></select></Field>
      <div className="sale-total"><span>Sale total</span><strong>{money(total / 100)}</strong></div>
    </div>
    <Field label="Notes (optional)"><textarea name="notes" maxLength={500} rows={2} /></Field>
  </EditDialog>;
}

function Sales({ navigation }) {
  const { api, shop, refresh } = useWorkspace();
  const query = useShopQuery('sales', 'inventory');
  const [params, setParams] = useSearchParams();
  const [show, setShow] = useState(() => params.get('record') === '1');
  const [notice, setNotice] = useState('');
  const [selectedSale, setSelectedSale] = useState('');
  const [reverse, setReverse] = useState(false);
  useEffect(() => { if (params.get('record') === '1') { setShow(true); setParams({}, { replace: true }); } }, [params, setParams]);
  return <>
    <PageHeading title="Sales and Finances" actions={<Button icon={Plus} onClick={() => { setNotice(''); setShow(true); }}>Record sale</Button>}>Record shop transactions and review the sales ledger.</PageHeading>
    {navigation}
    {notice && <Notice kind="success">{notice}</Notice>}
    <AsyncState query={query}>{([sales, inventory]) => {
      const available = inventory.products.filter((item) => item.sellable_stock > 0);
      const expanded = sales.find(({ id }) => id === selectedSale);
      return <>
        {show && (available.length ? <SaleDialog products={available} onClose={() => setShow(false)} onDone={setNotice} /> :
          <Notice kind="info">Receive inventory before recording a sale. <button className="inline-button" type="button" onClick={() => setShow(false)}>Dismiss</button></Notice>)}
        <Panel title="Sales ledger" description={sales.length === 500 ? 'Latest 500 transactions' : sales.length + ' transactions'}>
          <Table label="Sales ledger" rows={sales} rowKey={(item) => item.id} columns={['Sale', 'Date', 'Payment', 'Revenue', 'Gross profit', 'Status']}
            render={(item) => [<button type="button" className="inline-button" onClick={() => setSelectedSale((id) => id === item.id ? '' : item.id)} aria-expanded={selectedSale === item.id}>{item.sale_number}</button>, day(item.created_at), item.payment_method.toUpperCase(), money(item.total_revenue), money(item.gross_profit), <Status value={item.status} />]} empty="No sales recorded" />
        </Panel>
        {expanded && <Panel title={'Sale ' + expanded.sale_number} description={'Recorded ' + day(expanded.created_at)} action={<div className="page-actions"><Button variant="secondary" onClick={() => setSelectedSale('')}>Close details</Button>{['owner', 'manager'].includes(shop.role) && expanded.status === 'completed' && <Button variant="danger" onClick={() => setReverse(true)}>Reverse sale</Button>}</div>}>
          <Table label="Sale line items" rows={expanded.items} rowKey={(item) => item.id ?? item.product_id} columns={['Product', 'Quantity', 'Revenue']}
            render={(item) => [inventory.products.find(({ product_id }) => product_id === item.product_id)?.name ?? 'Archived product', item.quantity, money(item.line_revenue ?? (item.revenue != null ? item.revenue / 100 : undefined))]} empty="The summary has no line-item records" />
        </Panel>}
        {expanded && reverse && <EditDialog title={'Reverse sale ' + expanded.sale_number} submit="Confirm reversal" danger onClose={() => setReverse(false)} onSave={async (body) => {
          await api.reverseSale(shop.id, expanded.id, { reason: body.reason.trim() || null });
          setNotice('Sale reversed. The sales ledger and stock records are updated.');
          refresh();
        }}><Notice kind="info">Reversing the sale removes it from sales totals and restores eligible stock.</Notice><Field label="Reason (optional)"><textarea name="reason" rows={3} maxLength={300} /></Field></EditDialog>}
      </>;
    }}</AsyncState>
  </>;
}

function Finance({ navigation }) {
  const { shop, api, refresh } = useWorkspace();
  const query = useShopQuery('finance', 'expenses', 'budget');
  const [show, setShow] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);
  const [notice, setNotice] = useState('');
  const manage = ['owner', 'manager'].includes(shop.role);
  return <>
    <PageHeading title="Sales and Finances" actions={manage && <Button icon={Plus} onClick={() => { setNotice(''); setShow(true); }}>Record expense</Button>}>Track operating costs, profitability, and cash available for purchases.</PageHeading>
    {navigation}
    {notice && <Notice kind="success">{notice}</Notice>}
    <AsyncState query={query}>{([f, expenses, budget]) => <>
      <div className="period">{day(f.period_start)} – {day(f.period_end)}</div>
      <div className="metrics-grid">
        <Metric label="Revenue" value={money(f.revenue)} icon={IndianRupee} /><Metric label="Cost of goods sold" value={money(f.cogs)} icon={Boxes} tone="slate" />
        <Metric label="Gross profit" value={money(f.gross_profit)} icon={Calculator} /><Metric label="Estimated net profit" value={money(f.estimated_net_profit)} icon={Wallet} />
      </div>
      <Panel title="Procurement budget" description={budget ? day(budget.period_start) + ' – ' + day(budget.period_end) : 'No active purchasing budget'} action={manage && <Button variant="secondary" onClick={() => { setNotice(''); setEditingBudget(true); }}>{budget ? 'Replace budget' : 'Set budget'}</Button>}>
        {f.budget_configured ? <dl className="facts"><div><dt>Total budget</dt><dd>{money(f.total_budget)}</dd></div><div><dt>Minimum cash reserve</dt><dd>{money(f.minimum_cash_reserve)}</dd></div><div><dt>Allocated</dt><dd>{money(f.allocated_budget)}</dd></div><div><dt>Spendable budget</dt><dd>{money(f.spendable_procurement_budget)}</dd></div></dl>
          : <Empty title="No budget configured">You can enter a budget for a what-if scenario in Decision Lab.</Empty>}
        {f.warnings?.length > 0 && <ul className="warning-list">{f.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}
      </Panel>
      {editingBudget && <BudgetEditor budget={budget} onClose={() => setEditingBudget(false)} onSaved={setNotice} />}
      <Panel title="Operating expenses" description={money(f.operating_expenses) + ' this period'}>
        <Table label="Operating expenses" columns={['Description', 'Category', 'Date', 'Amount']} rows={expenses} rowKey={(item) => item.id} empty="No expenses recorded"
          render={(item) => [<strong>{item.description}</strong>, titleCase(item.category), day(item.expense_date), money(item.amount)]} />
      </Panel>
    </>}</AsyncState>
    {show && <EditDialog title="Record an expense" submit="Save expense" onClose={() => setShow(false)} onSave={async (data, key) => {
      if (!data.description.trim() || !data.category.trim()) throw new Error('Enter an expense description and category.');
      await api.recordExpense(shop.id, { ...data, description: data.description.trim(), category: data.category.trim() }, key);
      setNotice('Expense recorded.');
      refresh();
    }}>
      <Field label="Description" name="description" maxLength={300} required />
      <Field label="Category" name="category" maxLength={80} required />
      <div className="fields-two"><MoneyField label="Amount (₹)" name="amount" min="0.01" /><Field label="Expense date" name="expense_date" type="date" defaultValue={dateKey()} required /></div>
    </EditDialog>}
  </>;
}

export function SalesAndFinances() {
  const [params] = useSearchParams();
  const view = params.get('record') !== '1' && params.get('view') === 'finance' ? 'finance' : 'sales';
  const navigation = <nav className="section-nav" aria-label="Sales and finances views">
    <Link to="/sales" aria-current={view === 'sales' ? 'page' : undefined}>Sales ledger</Link>
    <Link to="/sales?view=finance" aria-current={view === 'finance' ? 'page' : undefined}>Finances</Link>
  </nav>;
  return view === 'sales' ? <Sales navigation={navigation} /> : <Finance navigation={navigation} />;
}
