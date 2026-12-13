export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  environment: string;
  checks: {
    api: string;
    database: string;
    adaption_ai: string;
  };
  timestamp: string;
}

export interface Shop {
  id: string;
  name: string;
  shop_type: "kirana" | "grocery" | "stationery" | "clothing" | "other";
  currency: string;
  locale: string;
  address: string | null;
  phone: string | null;
  is_active: boolean;
  role: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  shop_id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  selling_price: string;
  reorder_threshold: number;
  target_stock: number;
  is_active: boolean;
  current_stock: number;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: string;
  shop_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  lead_time_days: number;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SupplierPrice {
  id: string;
  shop_id: string;
  product_id: string;
  supplier_id: string;
  unit_cost: string;
  min_order_qty: number;
  pack_size: number;
  max_stock_limit: number | null;
  is_preferred: boolean;
}

export interface InventoryBatch {
  id: string;
  shop_id: string;
  product_id: string;
  supplier_id: string | null;
  batch_code: string;
  received_quantity: number;
  remaining_quantity: number;
  unit_cost: string;
  expiry_date: string | null;
  received_at: string;
  is_expired: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductInventoryStatus {
  product_id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  selling_price: string;
  reorder_threshold: number;
  target_stock: number;
  sellable_stock: number;
  expired_stock: number;
  expiring_soon_stock: number;
  shortage_to_target: number;
  needs_reorder: boolean;
  batches: InventoryBatch[];
}

export interface InventoryOverview {
  as_of_date: string;
  expiring_within_days: number;
  products: ProductInventoryStatus[];
}

export interface StockMovement {
  id: string;
  shop_id: string;
  product_id: string;
  batch_id: string | null;
  movement_type: string;
  quantity_delta: number;
  unit_cost: string | null;
  reference_type: string | null;
  reference_id: string | null;
  notes: string | null;
  created_at: string;
}

export interface SaleItem {
  id: string;
  product_id: string;
  batch_id: string | null;
  quantity: number;
  unit_selling_price: string;
  unit_cost_price: string;
  line_revenue: string;
  line_cogs: string;
}

export interface Sale {
  id: string;
  shop_id: string;
  sale_number: string;
  status: "completed" | "reversed";
  payment_method: string;
  total_revenue: string;
  total_cogs: string;
  gross_profit: string;
  notes: string | null;
  created_at: string;
  items: SaleItem[];
}

export interface PeriodSalesMetrics {
  period_start: string;
  period_end: string;
  sale_count: number;
  total_revenue: string;
  total_cogs: string;
  gross_profit: string;
}

export interface SalesSummary {
  as_of_date: string;
  daily: PeriodSalesMetrics;
  monthly: PeriodSalesMetrics;
}

export interface Expense {
  id: string;
  shop_id: string;
  category: string;
  description: string;
  amount: string;
  expense_date: string;
  created_at: string;
}

export interface Budget {
  id: string;
  shop_id: string;
  period_start: string;
  period_end: string;
  total_budget: string;
  minimum_cash_reserve: string;
  allocated_amount: string;
  spendable_procurement_budget: string;
  is_active: boolean;
}

export interface FinanceSummary {
  period_start: string;
  period_end: string;
  revenue: string;
  cogs: string;
  gross_profit: string;
  operating_expenses: string;
  estimated_net_profit: string;
  budget_configured: boolean;
  total_budget: string;
  minimum_cash_reserve: string;
  allocated_budget: string;
  spendable_procurement_budget: string;
  warnings: string[];
}

export interface DashboardData {
  as_of_date: string;
  finance_summary: FinanceSummary;
  today_sales: PeriodSalesMetrics;
  inventory_kpis: {
    active_products_count: number;
    low_stock_products_count: number;
    expiring_soon_products_count: number;
    expired_batches_count: number;
    total_inventory_cost_value: string;
  };
  low_stock_products: ProductInventoryStatus[];
  expiring_soon_batches: InventoryBatch[];
  recent_sales: Sale[];
  pending_action_plans_count: number;
}

export interface EvidenceItem {
  entity_type: string;
  entity_id: string | null;
  fact: string;
}

export interface AgentSignal {
  signal_type: string;
  product_id: string | null;
  severity: "info" | "warning" | "critical";
  metric_name: string;
  metric_value: string;
  detail: string;
}

export interface AgentFinding {
  id: string;
  agent_run_id: string;
  agent_name:
    | "inventory"
    | "finance"
    | "demand"
    | "marketing"
    | "procurement"
    | "central_manager";
  status: "ok" | "partial" | "failed";
  summary: string;
  structured_payload: Record<string, unknown> & {
    signals?: AgentSignal[];
  };
  evidence: EvidenceItem[];
  confidence: string;
  uncertainty_notes: string[];
  missing_data: string[];
  created_at: string;
}

export interface Recommendation {
  id: string;
  shop_id: string;
  agent_run_id: string;
  product_id: string | null;
  agent_name: string;
  action_type: string;
  title: string;
  rationale: string;
  supporting_facts: EvidenceItem[];
  estimated_effect: Record<string, unknown>;
  confidence: string;
  uncertainty_notes: string[];
  missing_data: string[];
  approval_required: boolean;
  created_at: string;
}

export interface ActionPlanItem {
  id: string;
  action_plan_id: string;
  product_id: string | null;
  supplier_id: string | null;
  action_type: string;
  recommended_qty: number;
  unit_price: string;
  line_cost: string;
  priority_reason: string;
  status: "pending" | "approved" | "rejected" | "executed";
  execution_result: Record<string, unknown> | null;
  created_at: string;
}

export interface RecommendedPurchaseItem {
  product_id: string;
  product_name: string;
  supplier_id: string;
  supplier_name: string;
  recommended_qty: number;
  packs_ordered: number;
  unit_cost: string;
  line_cost: string;
  post_order_stock: number;
  priority_reason: string;
}

export interface UnresolvedShortage {
  product_id: string;
  product_name: string;
  requested_shortage: number;
  allocated_qty: number;
  remaining_shortage: number;
  reason: string;
}

export interface ProcurementOptimizationResult {
  feasible: boolean;
  status: "optimal" | "feasible" | "infeasible" | "no_purchases_needed";
  recommended_items: RecommendedPurchaseItem[];
  total_proposed_spend: string;
  total_spend: string;
  remaining_spendable_budget: string;
  remaining_total_cash: string;
  unresolved_shortages: UnresolvedShortage[];
  prioritization_reasons: string[];
  infeasibility_reason: string | null;
}

export interface ActionPlan {
  id: string;
  shop_id: string;
  agent_run_id: string;
  status:
    | "draft"
    | "pending_approval"
    | "approved"
    | "partially_approved"
    | "rejected"
    | "executed";
  total_proposed_spend: string;
  feasible_spend: string;
  remaining_cash: string;
  narrative_summary: string | null;
  optimizer_metadata: ProcurementOptimizationResult | Record<string, unknown>;
  items: ActionPlanItem[];
  created_at: string;
  updated_at: string;
}

export interface AgentRun {
  id: string;
  shop_id: string;
  status: "pending" | "running" | "completed" | "partial_failure" | "failed";
  snapshot_hash: string | null;
  trigger_source: string;
  started_at: string | null;
  completed_at: string | null;
  error_summary: string | null;
  findings: AgentFinding[];
  recommendations: Recommendation[];
  action_plan: ActionPlan | null;
  created_at: string;
}

export interface SimulationResponse {
  id: string;
  shop_id: string;
  name: string;
  baseline_plan: ProcurementOptimizationResult;
  simulated_plan: ProcurementOptimizationResult;
  spending_comparison: {
    baseline_spend: string;
    simulated_spend: string;
    spend_delta: string;
    baseline_remaining_budget: string;
    simulated_remaining_budget: string;
    simulated_remaining_total_cash: string;
  };
  product_projections: Array<{
    product_id: string;
    product_name: string;
    current_stock: number;
    recommended_purchase_qty: number;
    projected_post_order_stock: number;
    simulated_daily_demand: number;
    estimated_stock_coverage_days: number | null;
    stockout_risk: "high" | "medium" | "low";
    effective_selling_price: string;
    applied_discount_pct: string;
  }>;
  stockout_risks: string[];
  assumptions: string[];
  created_at: string;
}

export interface CopilotResponse {
  answer: string;
  language: "en" | "ta";
  facts_used: EvidenceItem[];
  uncertainty_notes: string[];
  provider: string;
  read_only: true;
}
