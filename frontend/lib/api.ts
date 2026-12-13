import type {
  ActionPlan,
  AgentRun,
  Budget,
  CopilotResponse,
  DashboardData,
  Expense,
  FinanceSummary,
  HealthResponse,
  InventoryBatch,
  InventoryOverview,
  Product,
  Recommendation,
  Sale,
  SalesSummary,
  Shop,
  SimulationResponse,
  StockMovement,
  Supplier,
  SupplierPrice,
} from "@/types/api";
import { supabase } from "@/lib/supabase";

export const DEFAULT_DEMO_USER_ID = "11111111-1111-4111-8111-111111111111";

const API_PREFIX =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "";

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

async function getAuthHeaders(path: string): Promise<Record<string, string>> {
  if (path.endsWith("/health")) return {};
  if (supabase) {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) {
      throw new ApiError(401, "Sign in under Settings to open your ShopPilot workspace.");
    }
    return { Authorization: `Bearer ${data.session.access_token}` };
  }
  if (typeof window === "undefined") {
    return { "X-Dev-User-Id": DEFAULT_DEMO_USER_ID };
  }
  const jwt = window.localStorage.getItem("shoppilot_jwt");
  if (jwt && jwt.trim()) {
    return { Authorization: `Bearer ${jwt.trim()}` };
  }
  const devUserId =
    window.localStorage.getItem("shoppilot_dev_user_id") || DEFAULT_DEMO_USER_ID;
  return { "X-Dev-User-Id": devUserId };
}

export async function request<T>(
  path: string,
  options: RequestInit & { idempotencyKey?: string } = {},
): Promise<T> {
  const { idempotencyKey, headers, ...rest } = options;
  const mergedHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(await getAuthHeaders(path)),
    ...(headers as Record<string, string> | undefined),
  };
  if (idempotencyKey) {
    mergedHeaders["Idempotency-Key"] = idempotencyKey;
  }

  const res = await fetch(`${API_PREFIX}${path}`, {
    ...rest,
    headers: mergedHeaders,
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `Request failed with status ${res.status}`;
    try {
      const body = (await res.json()) as { detail?: string };
      if (body?.detail) {
        detail =
          typeof body.detail === "string"
            ? body.detail
            : JSON.stringify(body.detail);
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(res.status, detail);
  }

  return (await res.json()) as T;
}

export const shopPilotApi = {
  getHealth: () => request<HealthResponse>("/api/v1/health"),

  listShops: () => request<Shop[]>("/api/v1/shops"),
  createShop: (payload: {
    name: string;
    shop_type: Shop["shop_type"];
    address?: string;
    phone?: string;
  }) =>
    request<Shop>("/api/v1/shops", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateShop: (shopId: string, payload: Partial<Shop>) =>
    request<Shop>(`/api/v1/shops/${shopId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  getDashboard: (shopId: string) =>
    request<DashboardData>(`/api/v1/shops/${shopId}/dashboard`),

  listProducts: (shopId: string) =>
    request<Product[]>(`/api/v1/shops/${shopId}/products`),
  createProduct: (
    shopId: string,
    payload: {
      sku: string;
      name: string;
      category: string;
      unit: string;
      selling_price: string;
      reorder_threshold: number;
      target_stock: number;
    },
  ) =>
    request<Product>(`/api/v1/shops/${shopId}/products`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProduct: (
    shopId: string,
    productId: string,
    payload: Partial<{
      name: string;
      category: string;
      unit: string;
      selling_price: string;
      reorder_threshold: number;
      target_stock: number;
    }>,
  ) =>
    request<Product>(`/api/v1/shops/${shopId}/products/${productId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  listSuppliers: (shopId: string) =>
    request<Supplier[]>(`/api/v1/shops/${shopId}/suppliers`),
  listSupplierPrices: (shopId: string) =>
    request<SupplierPrice[]>(`/api/v1/shops/${shopId}/supplier-prices`),

  getInventoryOverview: (shopId: string) =>
    request<InventoryOverview>(`/api/v1/shops/${shopId}/inventory`),
  receiveBatch: (
    shopId: string,
    payload: {
      product_id: string;
      batch_code: string;
      received_quantity: number;
      unit_cost: string;
      expiry_date?: string | null;
      notes?: string;
    },
    idempotencyKey?: string,
  ) =>
    request<InventoryBatch>(`/api/v1/shops/${shopId}/inventory/batches`, {
      method: "POST",
      body: JSON.stringify(payload),
      idempotencyKey,
    }),
  recordStockMovement: (
    shopId: string,
    payload: {
      product_id: string;
      batch_id?: string | null;
      movement_type: "adjustment" | "wastage";
      quantity_delta: number;
      notes?: string;
    },
    idempotencyKey?: string,
  ) =>
    request<StockMovement>(`/api/v1/shops/${shopId}/stock-movements`, {
      method: "POST",
      body: JSON.stringify(payload),
      idempotencyKey,
    }),
  listStockMovements: (shopId: string) =>
    request<StockMovement[]>(`/api/v1/shops/${shopId}/stock-movements`),

  listSales: (shopId: string) =>
    request<Sale[]>(`/api/v1/shops/${shopId}/sales`),
  getSalesSummary: (shopId: string) =>
    request<SalesSummary>(`/api/v1/shops/${shopId}/sales/summary`),
  createSale: (
    shopId: string,
    payload: {
      items: Array<{ product_id: string; quantity: number }>;
      payment_method: string;
      notes?: string;
    },
    idempotencyKey?: string,
  ) =>
    request<Sale>(`/api/v1/shops/${shopId}/sales`, {
      method: "POST",
      body: JSON.stringify(payload),
      idempotencyKey,
    }),
  reverseSale: (shopId: string, saleId: string, reason?: string) =>
    request<Sale>(`/api/v1/shops/${shopId}/sales/${saleId}/reverse`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  listExpenses: (shopId: string) =>
    request<Expense[]>(`/api/v1/shops/${shopId}/expenses`),
  recordExpense: (
    shopId: string,
    payload: {
      category: string;
      description: string;
      amount: string;
      expense_date: string;
    },
    idempotencyKey?: string,
  ) =>
    request<Expense>(`/api/v1/shops/${shopId}/expenses`, {
      method: "POST",
      body: JSON.stringify(payload),
      idempotencyKey,
    }),
  getBudget: (shopId: string) =>
    request<Budget>(`/api/v1/shops/${shopId}/budget`),
  upsertBudget: (
    shopId: string,
    payload: {
      period_start: string;
      period_end: string;
      total_budget: string;
      minimum_cash_reserve: string;
    },
  ) =>
    request<Budget>(`/api/v1/shops/${shopId}/budget`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  getFinanceSummary: (shopId: string) =>
    request<FinanceSummary>(`/api/v1/shops/${shopId}/finance/summary`),

  runAnalysis: (shopId: string) =>
    request<AgentRun>(`/api/v1/shops/${shopId}/analyses`, { method: "POST" }),
  listAnalyses: (shopId: string) =>
    request<AgentRun[]>(`/api/v1/shops/${shopId}/analyses`),

  listRecommendations: (shopId: string) =>
    request<Recommendation[]>(`/api/v1/shops/${shopId}/recommendations`),
  listActionPlans: (shopId: string) =>
    request<ActionPlan[]>(`/api/v1/shops/${shopId}/action-plans`),
  approveActionPlan: (
    shopId: string,
    planId: string,
    payload: { item_ids?: string[] | null; reason?: string },
    idempotencyKey?: string,
  ) =>
    request<ActionPlan>(`/api/v1/shops/${shopId}/action-plans/${planId}/approve`, {
      method: "POST",
      body: JSON.stringify(payload),
      idempotencyKey,
    }),
  rejectActionPlan: (
    shopId: string,
    planId: string,
    payload: { reason: string },
    idempotencyKey?: string,
  ) =>
    request<ActionPlan>(`/api/v1/shops/${shopId}/action-plans/${planId}/reject`, {
      method: "POST",
      body: JSON.stringify(payload),
      idempotencyKey,
    }),

  listSimulations: (shopId: string) =>
    request<SimulationResponse[]>(`/api/v1/shops/${shopId}/simulations`),
  runSimulation: (
    shopId: string,
    payload: {
      name: string;
      total_budget?: string;
      minimum_cash_reserve?: string;
      product_priorities?: Record<string, number>;
      supplier_price_overrides?: Array<{
        product_id: string;
        supplier_id?: string | null;
        unit_cost: string;
      }>;
      demand_multiplier?: string;
      discount_percentages?: Record<string, string>;
      horizon_days?: number;
    },
  ) =>
    request<SimulationResponse>(`/api/v1/shops/${shopId}/simulations`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  askCopilot: (
    shopId: string,
    payload: { question: string; language: "en" | "ta" | "auto" },
  ) =>
    request<CopilotResponse>(`/api/v1/shops/${shopId}/copilot/ask`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
