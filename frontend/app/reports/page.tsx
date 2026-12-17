"use client";

import { useCallback, useEffect, useState } from "react";
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { AppShell } from "@/components/layout/app-shell";
import { useShop } from "@/components/providers/shop-provider";
import { Badge, Button, Card, CardContent, CardHeader, EmptyState } from "@/components/ui/primitives";
import { request } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";

interface Metrics {
  revenue_paise: number;
  expenses_paise: number;
  profit_paise: number;
  cogs_paise: number;
  transactions: number;
  margin_percent: number | null;
  expense_categories: Record<string, number>;
  income_methods: Record<string, number>;
}

interface DailyReport {
  date: string;
  generated_at: string;
  status: string;
  fictional: boolean;
  metrics: Metrics;
  previous: Metrics;
  products: { name: string; sold: number; stock: number; low: boolean; overstock: boolean; reorder: number }[];
  findings: { agent: string; summary: string; uncertainty: string[] }[];
  recommendations: { agent: string; title: string; rationale: string }[];
  expiry: { product: string; date: string; quantity: number }[];
  notes: string[];
  campaigns?: { name: string; spend_paise: number; attributed_revenue_paise: number | null; impressions: number | null; clicks: number | null; conversions: number | null }[];
  inventory_as_of: string;
  prediction: { revenue_paise: number; low_paise: number; high_paise: number; expenses_paise: number } | null;
}

const currency = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);
const indiaDate = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());
const inputStyle = "rounded-md border border-current/20 bg-transparent px-3 py-2";
const colors = { green: "#527464", copper: "#B58B64" };

function ReportChart({ data, bars, line }: {
  data: Record<string, string | number>[];
  bars?: { key: string; name: string; color: string }[];
  line?: string;
}) {
  if (!data.length) return <p>Insufficient data</p>;
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        {line ? (
          <LineChart data={data}><XAxis dataKey="label" /><YAxis /><Tooltip />
            <Line dataKey={line} stroke={colors.green} /></LineChart>
        ) : (
          <BarChart data={data}><XAxis dataKey="label" /><YAxis /><Tooltip />
            {bars?.map((bar) => <Bar key={bar.key} dataKey={bar.key} name={bar.name} fill={bar.color} />)}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export default function ReportsPage() {
  const { activeShop } = useShop();
  return (
    <AppShell title="Executive Store Reports" subtitle="Daily financial, inventory, marketing and AI insights">
      {activeShop ? <DailyReports key={activeShop.id} shopId={activeShop.id} /> : (
        <EmptyState title="No store report available" description="Select an active shop to view its reports." />
      )}
    </AppShell>
  );
}

function DailyReports({ shopId }: { shopId: string }) {
  const today = indiaDate();
  const [day, setDay] = useState(today);
  const [period, setPeriod] = useState(30);
  const [search, setSearch] = useState("");
  const [report, setReport] = useState<DailyReport>();
  const [history, setHistory] = useState<DailyReport[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const base = "/api/v1/shops/" + shopId + "/daily-reports";

  const load = useCallback(async (signal?: AbortSignal) => {
    setBusy(true);
    setError("");
    try {
      const [detail, previous] = await Promise.all([
        request<DailyReport>(base + "/" + day, { signal }),
        request<DailyReport[]>(base + "?days=" + period, { signal }),
      ]);
      if (!signal?.aborted) {
        setReport(detail);
        setHistory(previous);
      }
    } catch (failure) {
      if (!signal?.aborted) setError(failure instanceof Error ? failure.message : "Could not load reports.");
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }, [base, day, period]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function regenerate() {
    setBusy(true);
    setError("");
    try {
      await request<DailyReport>(base + "/" + day, { method: "POST" });
      await load();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not generate report.");
      setBusy(false);
    }
  }

  async function exportReport(format: "csv" | "pdf") {
    try {
      const response = await fetch(base + "/" + day + "/" + format, { headers: { "X-ShopPilot-Demo": "1" } });
      if (!response.ok) throw new Error("Report export failed.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "shoppilot-" + day + "." + format;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Report export failed.");
    }
  }

  const selected = report?.date === day ? report : undefined;
  const visible = history.filter((entry) => (entry.date + " " + entry.status).includes(search.trim().toLowerCase()));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="grid gap-1 text-sm">Report date
          <input className={inputStyle} type="date" value={day} max={today} disabled={busy}
            onChange={(event) => setDay(event.target.value || today)} />
        </label>
        <Button disabled={busy} onClick={() => setDay(today)}>Today’s report</Button>
        <Button disabled={busy} onClick={() => void regenerate()}>Generate report</Button>
        <Button disabled={busy} variant="secondary" onClick={() => void load()}>Refresh report</Button>
        <Button disabled={!selected || busy} variant="secondary" onClick={() => void exportReport("csv")}>Export CSV</Button>
        <Button disabled={!selected || busy} variant="secondary" onClick={() => void exportReport("pdf")}>Download PDF</Button>
      </div>
      {error && <p role="alert">{error}</p>}
      {busy && <p role="status">Loading report…</p>}
      {selected && <ReportDetail report={selected} history={history} />}
      <Card>
        <CardHeader><h2 className="font-editorial text-xl">Previous daily reports</h2></CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap gap-3 print:hidden">
            <label className="grid gap-1 text-sm">Search history
              <input className={inputStyle} value={search} onChange={(event) => setSearch(event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm">History range
              <select className={inputStyle} value={period} disabled={busy} onChange={(event) => setPeriod(Number(event.target.value))}>
                <option value={1}>Daily</option><option value={7}>Weekly</option><option value={30}>Monthly</option>
              </select>
            </label>
          </div>
          {!visible.length ? <p>No saved reports in this range.</p> : (
            <div className="overflow-x-auto"><table className="w-full text-left text-sm">
              <thead><tr>{["Date", "Revenue", "Expenses", "Profit", "Status", "Actions"].map((label) => <th className="p-2" key={label}>{label}</th>)}</tr></thead>
              <tbody>{visible.map((entry) => <tr className="border-t border-current/10" key={entry.date}>
                <td className="p-2">{entry.date}</td><td className="p-2">{currency(entry.metrics.revenue_paise)}</td>
                <td className="p-2">{currency(entry.metrics.expenses_paise)}</td><td className="p-2">{currency(entry.metrics.profit_paise)}</td>
                <td className="p-2">{entry.status}</td><td className="p-2">
                  <Button size="sm" disabled={busy} onClick={() => setDay(entry.date)}>View</Button>
                </td>
              </tr>)}</tbody>
            </table></div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ReportDetail({ report, history }: { report: DailyReport; history: DailyReport[] }) {
  const { metrics } = report;
  const trend = history.filter((item) => item.date !== report.date).concat(report)
    .sort((a, b) => a.date.localeCompare(b.date));
  const sales = [...report.products].sort((a, b) => b.sold - a.sold);
  const marketing = report.findings.filter((item) => item.agent.toLowerCase().includes("marketing"));
  return <>
    <Card>
      <CardHeader><h2 className="font-editorial text-xl">Business overview · {report.date}</h2>
        <Badge variant="neutral">{report.status}{report.fictional ? " · Fictional shop" : ""}</Badge>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p>Last generated {formatDateTime(report.generated_at)}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <p>Revenue <strong>{currency(metrics.revenue_paise)}</strong></p>
          <p>Expenses <strong>{currency(metrics.expenses_paise)}</strong></p>
          <p>Net profit / loss <strong>{currency(metrics.profit_paise)}</strong></p>
          <p>Transactions <strong>{metrics.transactions}</strong></p>
        </div>
        <p>Margin {metrics.margin_percent === null ? "Insufficient data" : metrics.margin_percent + "%"}
          {" · Revenue change from previous day "}{currency(metrics.revenue_paise - report.previous.revenue_paise)}</p>
        <p>Net profit change {currency(metrics.profit_paise - report.previous.profit_paise)}</p>
        <ReportChart data={[report.previous, metrics].map((m, i) => ({
          label: i ? "Selected day" : "Previous day", revenue: m.revenue_paise / 100, expenses: m.expenses_paise / 100,
        }))} bars={[{ key: "revenue", name: "Revenue (₹)", color: colors.green }, { key: "expenses", name: "Expenses (₹)", color: colors.copper }]} />
        <h3 className="font-semibold">Daily profit trend</h3>
        <ReportChart data={trend.map((entry) => ({ label: entry.date.slice(5), profit: entry.metrics.profit_paise / 100 }))} line="profit" />
      </CardContent>
    </Card>
    <div className="grid gap-6 lg:grid-cols-2">
      <Card><CardHeader><h2 className="font-editorial text-xl">Finance</h2></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>Cost of goods sold {currency(metrics.cogs_paise)}</p>
          <p>Recorded sales less operating expenses {currency(metrics.revenue_paise - metrics.expenses_paise)}</p>
          <p>Bank balances and unrecorded cash movements are unavailable.</p>
          {Object.entries(metrics.income_methods).map(([method, amount]) => <p key={method}>{method}: {currency(amount)}</p>)}
          <ReportChart data={Object.entries(metrics.expense_categories).map(([label, amount]) => ({ label, amount: amount / 100 }))}
            bars={[{ key: "amount", name: "Expense (₹)", color: colors.copper }]} />
          {report.notes.map((note) => <p key={note}>{note}</p>)}
        </CardContent>
      </Card>
      <Card><CardHeader><h2 className="font-editorial text-xl">Inventory</h2></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>Stock snapshot as of {report.inventory_as_of}. Sales are for {report.date}.</p>
          <p>{sales.filter((item) => item.stock === 0).length} out of stock · {sales.filter((item) => item.low && item.stock > 0).length} low · {sales.filter((item) => item.overstock).length} over target</p>
          <ReportChart data={sales.filter((item) => item.sold > 0).slice(0, 5).map((item) => ({ label: item.name, sold: item.sold }))}
            bars={[{ key: "sold", name: "Units sold", color: colors.green }]} />
          <div className="max-h-56 overflow-auto">
            {sales.map((item, index) => <p className="py-1" key={index}>{item.name} · {item.sold} sold · {item.stock} in stock{item.reorder ? " · Reorder " + item.reorder : ""}</p>)}
          </div>
          {report.expiry.map((item, index) => <p key={index}>{item.product} · {item.quantity} units · expiry {item.date}</p>)}
        </CardContent>
      </Card>
      <Card><CardHeader><h2 className="font-editorial text-xl">Marketing</h2></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {marketing.map((item, index) => <p key={index}>{item.summary}</p>)}
          {!marketing.length && !report.campaigns?.length && <p>Insufficient data for marketing performance or engagement.</p>}
          {!!report.campaigns?.length && <p>Campaign measurements recorded on this date may cover a longer campaign period.</p>}
          {report.campaigns?.map((campaign, index) => <p key={index}>{campaign.name} · {currency(campaign.spend_paise)} spent · {campaign.clicks ?? "Unknown"} clicks · {campaign.conversions ?? "Unknown"} conversions</p>)}
          <ReportChart data={(report.campaigns ?? []).filter((item) => item.attributed_revenue_paise !== null).map((item) => ({
            label: item.name, spend: item.spend_paise / 100, revenue: (item.attributed_revenue_paise ?? 0) / 100,
          }))} bars={[{ key: "spend", name: "Spend (₹)", color: colors.copper }, { key: "revenue", name: "Attributed revenue (₹)", color: colors.green }]} />
        </CardContent>
      </Card>
      <Card><CardHeader><h2 className="font-editorial text-xl">Next-day estimates</h2></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {report.prediction ? <>
            <p>Expected sales {currency(report.prediction.revenue_paise)}</p>
            <p>Observed seven-day range {currency(report.prediction.low_paise)} to {currency(report.prediction.high_paise)}</p>
            <p>Estimated recorded expenses {currency(report.prediction.expenses_paise)}</p>
            <p>Estimates use the previous seven days with recorded sales.</p>
          </> : <p>Insufficient data. Seven preceding days with recorded sales are required.</p>}
        </CardContent>
      </Card>
    </div>
    <Card><CardHeader><h2 className="font-editorial text-xl">AI executive summary</h2></CardHeader>
      <CardContent className="space-y-3 text-sm">
        {!report.findings.length && <p>Insufficient data. Run the existing agents to add findings for this day.</p>}
        {report.findings.map((item, index) => <div key={index}>
          <strong>{item.agent}</strong><p>{item.summary}</p>
          {item.uncertainty.map((note) => <p key={note}>{note}</p>)}
        </div>)}
        {!!report.recommendations.length && <ol className="list-decimal space-y-2 pl-6">
          {report.recommendations.map((item, index) => <li key={index}><strong>{item.title}</strong> · {item.rationale}</li>)}
        </ol>}
      </CardContent>
    </Card>
  </>;
}
