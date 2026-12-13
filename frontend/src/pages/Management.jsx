import { useState } from 'react';
import { Building2, Check, IndianRupee, PackageCheck, Plus, Settings2, Truck, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dateKey, money, titleCase, toPaise } from '../lib/format.js';
import { useShopQuery, useWorkspace } from '../lib/workspace.jsx';
import { AsyncState, Button, EditDialog, Empty, Field, Metric, Notice, PageHeading, Panel, Status, Table, TextLink } from '../components/ui.jsx';

const canManage = (shop) => ['owner', 'manager'].includes(shop?.role);
const shopTypes = ['kirana', 'grocery', 'stationery', 'clothing', 'other'];

function ShopForm({ shop, onClose, onSave }) {
  return <EditDialog title={shop ? 'Edit shop profile' : 'Create your shop'} submit={shop ? 'Save profile' : 'Create shop'} onClose={onClose} onSave={async (data) => {
    const name = data.name.trim();
    if (!name) throw new Error('Enter the shop name.');
    await onSave({ name, shop_type: data.shop_type, address: data.address.trim() || null, phone: data.phone.trim() || null });
  }}>
    <Field label="Shop name" name="name" defaultValue={shop?.name} maxLength={160} required />
    <Field label="Shop type"><select name="shop_type" defaultValue={shopTypes.includes(shop?.shop_type) ? shop.shop_type : 'grocery'}>{shopTypes.map((type) => <option key={type} value={type}>{titleCase(type)}</option>)}</select></Field>
    <Field label="Address (optional)" name="address" defaultValue={shop?.address ?? ''} maxLength={300} />
    <Field label="Phone (optional)" name="phone" type="tel" defaultValue={shop?.phone ?? ''} maxLength={32} />
  </EditDialog>;
}

export function CreateShopButton({ variant = 'primary' }) {
  const { api, setShop, refresh } = useWorkspace();
  const [open, setOpen] = useState(false);
  return <>
    <Button icon={Plus} variant={variant} onClick={() => setOpen(true)}>Create shop</Button>
    {open && <ShopForm onClose={() => setOpen(false)} onSave={async (body) => {
      const created = await api.createShop(body);
      setShop(created.id);
      refresh();
    }} />}
  </>;
}

function Members() {
  const { api, shop, refresh, mode } = useWorkspace();
  const query = useShopQuery('members');
  const [member, setMember] = useState(null);
  const [saved, setSaved] = useState(false);
  return <Panel title="Team access" description={mode === 'demo' ? 'Membership changes are saved in this demo session.' : 'Manage access for users with existing ShopPilot accounts.'} action={shop.role === 'owner' && <Button variant="secondary" icon={Plus} onClick={() => { setSaved(false); setMember({}); }}>Add member</Button>}>
    {saved && <Notice kind="success">Member access saved.</Notice>}
    <AsyncState query={query}>{([members]) => <Table label="Shop members" columns={['User ID', 'Role', 'Access', ...(shop.role === 'owner' ? ['Actions'] : [])]}
      rowKey={(item) => item.id} rows={members} empty="No team members listed"
      render={(item) => [<code>{item.user_id}</code>, titleCase(item.role), <Status value={item.is_active ? 'Active' : 'Inactive'} tone={item.is_active ? 'green' : 'neutral'} />,
        ...(shop.role === 'owner' ? [<Button variant="secondary" aria-label={'Edit access for ' + item.user_id} onClick={() => { setSaved(false); setMember(item); }}>Edit access</Button>] : [])]} />}</AsyncState>
    {member && <EditDialog title={member.user_id ? 'Edit member access' : 'Add a team member'} submit="Save member" onClose={() => setMember(null)} onSave={async (body) => {
      await api.saveMember(shop.id, { user_id: body.user_id.trim(), role: body.role, is_active: body.is_active === 'true' });
      setSaved(true);
      refresh();
    }}>
      <Field label="Account UUID" name="user_id" defaultValue={member.user_id} readOnly={Boolean(member.user_id)} pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}" required />
      <div className="fields-two">
        <Field label="Role"><select name="role" defaultValue={member.role ?? 'staff'}>{['owner', 'manager', 'staff'].map((role) => <option key={role} value={role}>{titleCase(role)}</option>)}</select></Field>
        <Field label="Access"><select name="is_active" defaultValue={String(member.is_active ?? true)}><option value="true">Active</option><option value="false">Inactive</option></select></Field>
      </div>
    </EditDialog>}
  </Panel>;
}

export function ShopSettings() {
  const { api, shop, refresh, mode } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  return <>
    <PageHeading title="Settings" actions={mode === 'live' && <CreateShopButton variant="secondary" />}>Manage your shop profile and the team that has access.</PageHeading>
    {saved && <Notice kind="success">Shop profile saved.</Notice>}
    <div className="workspace-split">
      <Panel title="Shop profile" action={canManage(shop) && <Button icon={Settings2} variant="secondary" onClick={() => { setSaved(false); setOpen(true); }}>Edit profile</Button>}>
        <dl className="facts profile-facts"><div><dt>Shop name</dt><dd>{shop.name}</dd></div><div><dt>Shop type</dt><dd>{titleCase(shop.shop_type)}</dd></div><div><dt>Currency</dt><dd>{shop.currency}</dd></div><div><dt>Locale</dt><dd>{shop.locale ?? 'en-IN'}</dd></div><div><dt>Address</dt><dd>{shop.address ?? '—'}</dd></div><div><dt>Phone</dt><dd>{shop.phone ?? '—'}</dd></div></dl>
      </Panel>
      <Panel title="Workspace access">
        <ul className="signal-list workspace-status">
          <li><span className="signal-icon"><Building2 size={17} aria-hidden="true" /></span><span><strong>{mode === 'demo' ? 'Fictional workspace' : 'Connected shop'}</strong><small>{mode === 'demo' ? 'Changes stay in this browser session.' : 'Changes apply to the selected shop.'}</small></span></li>
          <li><span className="signal-icon"><UsersRound size={17} aria-hidden="true" /></span><span><strong>{titleCase(shop.role ?? 'member')}</strong><small>Your role in {shop.name}</small></span></li>
        </ul>
      </Panel>
    </div>
    {canManage(shop) && <Members />}
    {open && <ShopForm shop={shop} onClose={() => setOpen(false)} onSave={async (body) => {
      await api.updateShop(shop.id, body);
      setSaved(true);
      refresh();
    }} />}
  </>;
}

export function BudgetEditor({ budget, onClose, onSaved }) {
  const { api, shop, refresh } = useWorkspace();
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return <EditDialog title="Set purchasing budget" submit="Save budget" onClose={onClose} onSave={async (body) => {
    if (body.period_end < body.period_start) throw new Error('End date must be on or after the start date.');
    if (!(toPaise(body.total_budget) >= toPaise(body.minimum_cash_reserve))) throw new Error('The cash reserve must fit within the purchasing budget.');
    await api.saveBudget(shop.id, body);
    onSaved('Purchasing budget saved.');
    refresh();
  }}>
    {budget && <Notice kind="info">Saving replaces the active budget and starts the new budget’s allocation at zero.</Notice>}
    <div className="fields-two">
      <Field label="Start date" type="date" name="period_start" defaultValue={budget?.period_start ?? dateKey(monthStart)} required />
      <Field label="End date" type="date" name="period_end" defaultValue={budget?.period_end ?? dateKey(monthEnd)} required />
      <Field label="Total budget (₹)" type="number" name="total_budget" min="0" max="9999999999.99" step="0.01" defaultValue={budget?.total_budget ?? '5000'} required />
      <Field label="Cash reserve (₹)" type="number" name="minimum_cash_reserve" min="0" max="9999999999.99" step="0.01" defaultValue={budget?.minimum_cash_reserve ?? '500'} required />
    </div>
  </EditDialog>;
}

function SupplierForm({ onClose, onDone }) {
  const { api, shop, refresh } = useWorkspace();
  return <EditDialog title="Add supplier" submit="Save supplier" onClose={onClose} onSave={async (data) => {
    if (!data.name.trim()) throw new Error('Enter a supplier name.');
    await api.createSupplier(shop.id, { name: data.name.trim(), lead_time_days: Number(data.lead_time_days), email: data.email.trim() || null, phone: data.phone.trim() || null, notes: data.notes.trim() || null });
    onDone('Supplier added.');
    refresh();
  }}>
    <Field label="Supplier name" name="name" maxLength={160} required />
    <div className="fields-two">
      <Field label="Lead time (days)" name="lead_time_days" type="number" min="0" max="365" step="1" defaultValue="1" required />
      <Field label="Contact email" name="email" type="email" maxLength={160} />
    </div>
    <Field label="Phone (optional)" name="phone" type="tel" maxLength={32} />
    <Field label="Notes (optional)"><textarea name="notes" rows="2" maxLength={500} /></Field>
  </EditDialog>;
}

function QuoteForm({ quote, suppliers, products, onClose, onDone }) {
  const { api, shop, refresh } = useWorkspace();
  return <EditDialog title={quote.id ? 'Edit supplier price' : 'Add supplier price'} submit="Save price" onClose={onClose} onSave={async (data) => {
    await api.saveSupplierPrice(shop.id, {
      supplier_id: quote.supplier_id ?? data.supplier_id, product_id: quote.product_id ?? data.product_id,
      unit_cost: data.unit_cost, pack_size: Number(data.pack_size), min_order_qty: Number(data.min_order_qty),
      max_stock_limit: data.max_stock_limit === '' ? null : Number(data.max_stock_limit), is_preferred: data.is_preferred === 'true',
    });
    onDone('Supplier price saved.');
    refresh();
  }}>
    <div className="fields-two">
      <Field label="Supplier"><select name="supplier_id" defaultValue={quote.supplier_id ?? ''} disabled={Boolean(quote.id)} required><option value="" disabled>Select supplier</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <Field label="Product"><select name="product_id" defaultValue={quote.product_id ?? ''} disabled={Boolean(quote.id)} required><option value="" disabled>Select product</option>{products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <Field label="Unit cost (₹)" type="number" name="unit_cost" min="0" max="9999999999.99" step="0.01" defaultValue={quote.unit_cost} required />
      <Field label="Pack size" type="number" name="pack_size" min="1" max="2147483647" step="1" defaultValue={quote.pack_size ?? 1} required />
      <Field label="Minimum order (units)" type="number" name="min_order_qty" min="1" max="2147483647" step="1" defaultValue={quote.min_order_qty ?? 1} required />
      <Field label="Stock limit (optional)" type="number" name="max_stock_limit" min="1" max="2147483647" step="1" defaultValue={quote.max_stock_limit ?? ''} />
      <Field label="Preferred supplier"><select name="is_preferred" defaultValue={String(quote.is_preferred ?? false)}><option value="false">No</option><option value="true">Yes</option></select></Field>
    </div>
  </EditDialog>;
}

export function Procurement() {
  const { shop } = useWorkspace();
  const query = useShopQuery('suppliers', 'supplierPrices', 'products', 'finance');
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState('');
  const manage = canManage(shop);
  return <>
    <PageHeading title="Procurement" actions={manage && <Button icon={Plus} onClick={() => { setMessage(''); setDialog({ type: 'supplier' }); }}>Add supplier</Button>}>
      Manage supplier prices, pack sizes, and minimum orders for your next restock.
    </PageHeading>
    {message && <Notice kind="success">{message}</Notice>}
    <AsyncState query={query}>{([suppliers, prices, products, finance]) => <>
      <div className="metrics-grid three">
        <Metric label="Active suppliers" value={suppliers.length} icon={Truck} />
        <Metric label="Products with quotes" value={new Set(prices.filter((item) => toPaise(item.unit_cost) > 0).map((item) => item.product_id)).size} icon={PackageCheck} />
        <Metric label="Spendable budget" value={finance.budget_configured ? money(finance.spendable_procurement_budget) : '—'} icon={IndianRupee} />
      </div>
      <Panel title="Supplier prices" description="Terms used when ShopPilot plans purchases." action={manage && suppliers.length > 0 && products.length > 0 && <Button variant="secondary" icon={Plus} onClick={() => { setMessage(''); setDialog({ type: 'quote', quote: {} }); }}>Add price</Button>}>
        <Table label="Supplier prices" rows={prices} rowKey={(item) => item.id} columns={['Product', 'Supplier', 'Unit cost', 'Pack', 'Minimum', 'Preferred', ...(manage ? ['Actions'] : [])]} empty="Add a supplier and product to enter a price"
          render={(item) => {
            const product = products.find(({ id }) => id === item.product_id)?.name ?? 'Archived product';
            const supplier = suppliers.find(({ id }) => id === item.supplier_id)?.name ?? 'Archived supplier';
            return [<strong>{product}</strong>, supplier, money(item.unit_cost), item.pack_size, item.min_order_qty, item.is_preferred ? <span className="inline-check"><Check size={15} aria-hidden="true" /> Yes</span> : '—',
              ...(manage && product !== 'Archived product' && supplier !== 'Archived supplier' ? [<Button variant="secondary" aria-label={'Edit price for ' + product + ' from ' + supplier} onClick={() => { setMessage(''); setDialog({ type: 'quote', quote: item }); }}>Edit price</Button>] : manage ? ['—'] : [])];
          }} />
      </Panel>
      <Panel title="Supplier directory" action={<TextLink to="/decision-lab">Test a restock</TextLink>}>
        <Table label="Supplier directory" rows={suppliers} rowKey={(item) => item.id} columns={['Supplier', 'Lead time', 'Contact']}
          render={(item) => [<strong>{item.name}</strong>, item.lead_time_days + ' days', item.email ?? item.phone ?? '—']} empty="No active suppliers" />
      </Panel>
      {!finance.budget_configured && <Panel><Empty title="Set your purchasing budget" action={<Link className="button button-secondary" to="/sales?view=finance">Open finances</Link>}>A saved budget is used for action plans.</Empty></Panel>}
      {dialog?.type === 'supplier' && <SupplierForm onClose={() => setDialog(null)} onDone={setMessage} />}
      {dialog?.type === 'quote' && <QuoteForm quote={dialog.quote} suppliers={suppliers} products={products} onClose={() => setDialog(null)} onDone={setMessage} />}
    </>}</AsyncState>
  </>;
}
