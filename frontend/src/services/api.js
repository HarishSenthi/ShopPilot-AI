import { uniqueId } from '../lib/format.js';

const settings = import.meta.env;
export const apiBase = (settings.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '');
export const devUser = settings.DEV ? settings.VITE_DEV_USER_ID?.trim() : undefined;
export const supabaseConfig = settings.VITE_SUPABASE_URL && settings.VITE_SUPABASE_ANON_KEY
  ? [settings.VITE_SUPABASE_URL, settings.VITE_SUPABASE_ANON_KEY]
  : null;

export function createApi({ token, devUserId, base = apiBase } = {}) {
  async function request(path, { method = 'GET', body, signal, idempotencyKey } = {}) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    if (devUserId) headers['X-Dev-User-Id'] = devUserId;
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    let response;
    try {
      response = await fetch(base + path, {
        method, headers, signal, body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new Error('Could not reach the ShopPilot API. Check your connection and try again.', { cause: error });
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const detail = data?.detail;
      const message = Array.isArray(detail)
        ? detail.map(({ loc, msg }) => (loc?.slice(1).join('.') || 'Input') + ' — ' + msg).join('. ')
        : typeof detail === 'string' ? detail : 'The API returned status ' + response.status + '.';
      throw Object.assign(new Error(message), { status: response.status });
    }
    if (data === null) throw new Error('The ShopPilot API returned an unexpected response.');
    return data;
  }

  const url = (id, path) => '/shops/' + encodeURIComponent(id) + path;
  const post = (id, path, body, key = uniqueId()) => request(url(id, path), { method: 'POST', body, idempotencyKey: key });
  return {
    health: (signal) => request('/health', { signal }),
    shops: (signal) => request('/shops', { signal }),
    createShop: (body) => request('/shops', { method: 'POST', body }),
    updateShop: (id, body) => request(url(id, ''), { method: 'PATCH', body }),
    members: (id, signal) => request(url(id, '/members'), { signal }),
    saveMember: (id, body) => post(id, '/members', body),
    dashboard: (id, signal) => request(url(id, '/dashboard'), { signal }),
    inventory: (id, signal) => request(url(id, '/inventory?include_empty=true'), { signal }),
    products: (id, signal) => request(url(id, '/products'), { signal }),
    sales: (id, signal) => request(url(id, '/sales?limit=500'), { signal }),
    reverseSale: (id, saleId, body) => post(id, '/sales/' + encodeURIComponent(saleId) + '/reverse', body),
    finance: (id, signal) => request(url(id, '/finance/summary'), { signal }),
    expenses: (id, signal) => request(url(id, '/expenses'), { signal }),
    budget: (id, signal) => request(url(id, '/budget'), { signal }).catch((error) => {
      if (error.status === 404) return null;
      throw error;
    }),
    saveBudget: (id, body) => request(url(id, '/budget'), { method: 'PUT', body }),
    suppliers: (id, signal) => request(url(id, '/suppliers'), { signal }),
    supplierPrices: (id, signal) => request(url(id, '/supplier-prices'), { signal }),
    createSupplier: (id, body) => post(id, '/suppliers', body),
    saveSupplierPrice: (id, body) => request(url(id, '/supplier-prices'), { method: 'PUT', body }),
    stockMovements: (id, signal) => request(url(id, '/stock-movements'), { signal }),
    askCopilot: (id, body, signal) => request(url(id, '/copilot/ask'), { method: 'POST', body, signal }),
    analyses: (id, signal) => request(url(id, '/analyses?limit=15'), { signal }),
    analysis: (id, run, signal) => request(url(id, '/analyses/' + encodeURIComponent(run)), { signal }),
    actionPlan: (id, plan, signal) => request(url(id, '/action-plans/' + encodeURIComponent(plan)), { signal }),
    simulations: (id, signal) => request(url(id, '/simulations?limit=10'), { signal }),
    simulate: (id, body) => post(id, '/simulations', body),
    runAnalysis: (id) => post(id, '/analyses'),
    recordSale: (id, body, key) => post(id, '/sales', body, key),
    recordExpense: (id, body, key) => post(id, '/expenses', body, key),
    receiveStock: (id, body, key) => post(id, '/inventory/batches', body, key),
    adjustStock: (id, body, key) => post(id, '/stock-movements', body, key),
    reviewPlan: (id, plan, decision, body, key) => post(id, '/action-plans/' + encodeURIComponent(plan) + '/' + decision, body, key),
    createProduct: (id, body) => post(id, '/products', body),
    updateProduct: (id, productId, body) => request(url(id, '/products/' + encodeURIComponent(productId)), { method: 'PATCH', body }),
  };
}
