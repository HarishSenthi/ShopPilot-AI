"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Button, Card, CardContent, CardHeader } from "@/components/ui/primitives";
import { request } from "@/lib/api";

type Metric = {
  campaign_count: number;
  provenance: "historical_observation" | "fictional_demo" | null;
  spend_paise: number | null;
  attributed_revenue_paise: number | null;
  net_contribution_paise: number | null;
  roas: number | null;
  cac_paise: number | null;
  conversion_percent: number | null;
};

type Comparison = {
  campaign_id: string;
  channel: string;
  spend_paise: number;
  expected_contribution_paise: number | null;
  conservative_contribution_paise: number | null;
  optimistic_contribution_paise: number | null;
  eligible: boolean;
  risks: string[];
};

type Packet = {
  status: string;
  explanation: string;
  explanation_mode: string;
  confidence: string;
  estimated_marketing_cost_inr: number | null;
  estimated_incremental_revenue_inr: number | null;
  estimated_net_contribution_inr: number | null;
  budget_utilisation_percent: number | null;
  recommended_campaigns: Comparison[];
  comparisons: Comparison[];
  missing_information: string[];
  assumptions: string[];
  risks: string[];
};

type History = { campaigns: { provenance: Metric["provenance"]; name: string; spend_paise: number; net_contribution_paise: number | null }[] };

type Forecast = {
  expected: number[] | null;
  conservative: number[] | null;
  optimistic: number[] | null;
  explanation: string;
  method: string | null;
};

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const currency = (value: number | null | undefined, scale = 1) =>
  value == null ? "—" : money.format(value / scale);
const quantity = (value: number | null | undefined, suffix = "") =>
  value == null ? "—" : value.toLocaleString("en-IN", { maximumFractionDigits: 1 }) + suffix;
const fields = [
  { key: "budget", title: "Marketing budget (₹)", initial: 1500, min: 0, max: 10000000, step: 1 },
  { key: "price", title: "Unit price (₹)", initial: 125, min: 1, max: 10000000, step: 0.01 },
  { key: "cost", title: "Unit variable cost (₹)", initial: 65, min: 0, max: 10000000, step: 0.01 },
  { key: "discount", title: "Offer discount (%)", initial: 10, min: 0, max: 100, step: 0.1 },
  { key: "conversion", title: "Expected conversion (%)", initial: 12, min: 0, max: 100, step: 0.1 },
  { key: "stock", title: "Available stock (units)", initial: 250, min: 0, max: 10000000, step: 1 },
  { key: "baseline", title: "Baseline sales (units)", initial: 60, min: 0, max: 10000000, step: 1 },
  { key: "margin", title: "Minimum margin (%)", initial: 15, min: 0, max: 100, step: 0.1 },
] as const;
const inputStyle = "mt-1 w-full rounded border border-[#D9D7CC] bg-transparent px-3 py-2 dark:border-[#2C3B32]";

export function MarketingPlanner({ shopId }: { shopId: string }) {
  const [history, setHistory] = useState<History>();
  const [metrics, setMetrics] = useState<Metric>();
  const [packet, setPacket] = useState<Packet>();
  const [forecast, setForecast] = useState<Forecast>();
  const [historyError, setHistoryError] = useState("");
  const [planError, setPlanError] = useState("");
  const [forecastError, setForecastError] = useState("");
  const [busy, setBusy] = useState(false);
  const [forecastBusy, setForecastBusy] = useState(false);
  const path = "/api/marketing/shops/" + shopId;

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      request<Metric>(path + "/metrics", { signal: controller.signal }),
      request<History>(path + "/campaigns", { signal: controller.signal }),
    ]).then(([summary, observations]) => {
      setMetrics(summary);
      setHistory(observations);
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setHistoryError(error.message);
    });
    return () => controller.abort();
  }, [path]);

  async function simulate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => Number(form.get(key));
    const makeCandidate = (id: string, channel: string, spend: number, visits: number, discount: number) => {
      const orders = Math.floor(visits * value("conversion") / 100);
      return {
        campaign_id: id,
        product_id: "fictional-sku",
        channel,
        spend_paise: spend,
        conservative_incremental_orders: Math.floor(orders * 0.7),
        expected_incremental_orders: orders,
        optimistic_incremental_orders: Math.ceil(orders * 1.25),
        baseline_orders_receiving_offer: discount > 0 ? Math.floor(value("baseline") / 5) : 0,
        offer: { discount_percent: discount },
      };
    };
    setBusy(true);
    setPacket(undefined);
    setPlanError("");
    try {
      setPacket(await request<Packet>(path + "/compare-strategies", {
        method: "POST",
        body: JSON.stringify({
          request_id: crypto.randomUUID(),
          business_id: shopId,
          business_type: "Grocery store (fictional example)",
          location: "Chennai",
          season: form.get("season") || null,
          finance_management_agent: {
            marketing_budget_paise: Math.round(value("budget") * 100),
            minimum_contribution_margin_percent: value("margin"),
          },
          inventory_management_agent: { products: [{
            product_id: "fictional-sku",
            available_stock: value("stock"),
            selling_price_paise: Math.round(value("price") * 100),
            variable_cost_paise: Math.round(value("cost") * 100),
            stock_condition: "overstock",
          }] },
          customer_behaviour_agent: {
            forecast_horizon_days: 30,
            forecast_confidence: "low",
            estimated_baseline_demand: [{
              product_id: "fictional-sku", quantity: value("baseline"),
              upper_quantity: Math.min(10000000, Math.ceil(value("baseline") * 1.1)),
            }],
          },
          candidates: [
            makeCandidate("search-offer", "Google Ads", 70000, 350, value("discount")),
            makeCandidate("local-full-price", "Local advertising", 35000, 210, 0),
          ],
        }),
      }));
    } catch (error) {
      setPlanError(error instanceof Error ? error.message : "Simulation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function forecastOrders(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setForecast(undefined);
    setForecastError("");
    const raw = String(form.get("observations") ?? "").trim();
    const entries = raw.split(/[,\s]+/);
    if (!raw || entries.some((entry) => !/^\d+$/.test(entry))) {
      setForecastError("Enter weekly order counts as nonnegative whole numbers.");
      return;
    }
    setForecastBusy(true);
    try {
      setForecast(await request<Forecast>(path + "/forecast", {
        method: "POST",
        body: JSON.stringify({ series: entries.map(Number), periods: 3, metric: "orders" }),
      }));
    } catch (error) {
      setForecastError(error instanceof Error ? error.message : "Forecast failed.");
    } finally {
      setForecastBusy(false);
    }
  }

  const chart = history?.campaigns.filter((campaign) => campaign.provenance === metrics?.provenance).slice(0, 12).map((campaign) => ({
    name: campaign.name,
    Spend: campaign.spend_paise / 100,
    Contribution: campaign.net_contribution_paise == null ? null : campaign.net_contribution_paise / 100,
  }));
  const summary = [
    ["Spend", currency(metrics?.spend_paise, 100)],
    ["Attributed revenue", currency(metrics?.attributed_revenue_paise, 100)],
    ["Net contribution", currency(metrics?.net_contribution_paise, 100)],
    ["ROAS", quantity(metrics?.roas, "×")],
    ["CAC", currency(metrics?.cac_paise, 100)],
    ["Conversion", quantity(metrics?.conversion_percent, "%")],
  ];
  return (
    <>
      <Card>
        <CardHeader>
          <h2 className="font-editorial text-xl">Campaign performance</h2>
          {metrics?.provenance === "fictional_demo" && <Badge variant="copper">Fictional observations</Badge>}
        </CardHeader>
        <CardContent className="space-y-4">
          {historyError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{historyError}</p>}
          {metrics?.campaign_count === 0 && <p className="text-sm">This shop has no imported campaign observations.</p>}
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            {summary.map(([label, result]) => (
              <div key={label}>
                <dt className="text-xs opacity-70">{label}</dt>
                <dd className="text-lg font-semibold">{result}</dd>
              </div>
            ))}
          </dl>
          {!!chart?.length && (
            <div className="h-56" aria-label="Campaign spend and contribution chart in rupees">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid vertical={false} strokeOpacity={0.3} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(value: number) => currency(value)} />
                  <Bar dataKey="Spend" fill="#B58B64" />
                  <Bar dataKey="Contribution" fill="#527464" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-editorial text-xl">Compare campaign strategies</h2>
          <Badge variant="copper">Fictional simulation</Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm">Compare a ₹700 search offer with ₹350 of local advertising at full price. The model assumes 350 and 210 visits respectively over 30 days.</p>
          <form onSubmit={simulate} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {fields.map((field) => (
                <label className="text-sm" key={field.key}>
                  {field.title}
                  <input className={inputStyle} required name={field.key} type="number"
                    defaultValue={field.initial} min={field.min} max={field.max} step={field.step} />
                </label>
              ))}
              <label className="text-sm">
                Local occasion
                <select className={inputStyle} name="season" defaultValue="">
                  {["", "Pongal", "Diwali", "Onam", "Christmas", "New Year", "School reopening",
                    "Weekend sales", "Wedding season", "Local festival"].map((season) => (
                    <option key={season} value={season}>{season || "No occasion selected"}</option>
                  ))}
                </select>
              </label>
            </div>
            <Button type="submit" variant="emerald" disabled={busy}>
              {busy ? "Comparing…" : "Compare simulated outcomes"}
            </Button>
          </form>
          {planError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{planError}</p>}
          {packet && (
            <div aria-live="polite" className="space-y-4 border-t border-[#D9D7CC] pt-4 dark:border-[#2C3B32]">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={packet.recommended_campaigns.length ? "emerald" : "amber"}>
                  {packet.status.replaceAll("_", " ")}
                </Badge>
                {!!packet.recommended_campaigns.length && <Badge variant="amber">Human review required</Badge>}
                <Badge>{packet.explanation_mode.replaceAll("_", " ")}</Badge>
              </div>
              <p className="text-sm">{packet.explanation}</p>
              {!!packet.recommended_campaigns.length && (
                <p className="text-sm font-medium">
                  {packet.recommended_campaigns.map((item) => item.channel).join(", ")} ·
                  {" "}{currency(packet.estimated_marketing_cost_inr)} spend ·
                  {" "}{currency(packet.estimated_incremental_revenue_inr)} incremental revenue ·
                  {" "}{currency(packet.estimated_net_contribution_inr)} net contribution ·
                  {" "}{quantity(packet.budget_utilisation_percent, "%")} of budget
                </p>
              )}
              <div className="grid gap-3 md:grid-cols-2">
                {packet.comparisons.map((item) => (
                  <div key={item.campaign_id} className="rounded border border-[#D9D7CC] p-3 dark:border-[#2C3B32]">
                    <h3 className="text-sm font-semibold">{item.channel} · {currency(item.spend_paise, 100)}</h3>
                    <p className="mt-1 text-sm">Expected contribution {currency(item.expected_contribution_paise, 100)}</p>
                    <p className="text-xs opacity-80">
                      Conservative {currency(item.conservative_contribution_paise, 100)} ·
                      {" "}optimistic {currency(item.optimistic_contribution_paise, 100)}
                    </p>
                    {item.risks.map((risk) => <p key={risk} className="mt-1 text-xs">{risk}</p>)}
                  </div>
                ))}
              </div>
              {[...packet.missing_information, ...packet.risks].map((risk) =>
                <p key={risk} className="text-sm">{risk}</p>)}
              <details className="text-sm">
                <summary>Scenario assumptions and confidence</summary>
                <ul className="ml-5 mt-2 list-disc">
                  <li>Baseline confidence is {packet.confidence.replaceAll("_", " ")}.</li>
                  {packet.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}
                </ul>
              </details>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="font-editorial text-xl">Forecast weekly orders</h2></CardHeader>
        <CardContent className="space-y-4">
          <form className="space-y-3" onSubmit={forecastOrders}>
            <label className="block text-sm">Weekly order counts, oldest first
              <input className={inputStyle} name="observations" required
                placeholder="Enter at least six counts, separated by commas" />
            </label>
            <Button type="submit" variant="secondary" disabled={forecastBusy}>
              {forecastBusy ? "Forecasting…" : "Forecast next three weeks"}
            </Button>
          </form>
          {forecastError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{forecastError}</p>}
          {forecast && (
            <div aria-live="polite" className="space-y-2 text-sm">
              <p>{forecast.explanation}</p>
              {forecast.method && <p>Method {forecast.method.replaceAll("_", " ")}</p>}
              {forecast.expected?.map((value, index) => (
                <p key={index}>Week {index + 1} · {quantity(value)} expected orders
                  {" "}({quantity(forecast.conservative?.[index])}–{quantity(forecast.optimistic?.[index])})</p>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
