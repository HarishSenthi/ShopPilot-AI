"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowDown, ArrowRight, Boxes, FlaskConical, IndianRupee, Megaphone, PackageCheck, TrendingUp } from "lucide-react";
import { ShopPilotLogo } from "@/components/brand/shoppilot-logo";
import { useShop } from "@/components/providers/shop-provider";
import { shopPilotApi } from "@/lib/api";
import { formatINR } from "@/lib/utils";
import { STORE_BEATS, storefrontFrame } from "./storefront-story";
import { useStorefrontMotion } from "./use-storefront-motion";
import "./storefront.css";

const StoreCanvas = dynamic(() => import("@/components/three/cinematic-shop-canvas").then((mod) => mod.CinematicShopCanvas), { ssr: false });

const teams = [
  [Boxes, "Inventory", "Stock and expiry"],
  [TrendingUp, "Demand", "Sales velocity"],
  [IndianRupee, "Finance", "Cash reserve"],
  [Megaphone, "Marketing", "Promotions"],
  [PackageCheck, "Procurement", "Supplier pack sizes"],
] as const;

function Chapter({ index, title, children }: { index: number; title: string; children: ReactNode }) {
  const beat = STORE_BEATS[index];
  return (
    <section id={beat.id} data-storefront-chapter className="storefront-chapter" aria-labelledby={`${beat.id}-heading`}>
      <div className="storefront-chapter-copy">
        <p className="storefront-eyebrow">{index === 0 ? "Retail operations for independent shops" : beat.label}</p>
        {index === 0 ? <h1 id={`${beat.id}-heading`}>{title}</h1> : <h2 id={`${beat.id}-heading`}>{title}</h2>}
        {children}
      </div>
    </section>
  );
}

function StoreLink({ href, children, secondary = false }: { href: string; children: ReactNode; secondary?: boolean }) {
  return (
    <Link href={href} prefetch={false} className={`storefront-action${secondary ? " storefront-action-secondary" : ""}`}>
      {children}<ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

export function CinematicLanding() {
  const { activeShop } = useShop();
  const root = useRef<HTMLElement>(null);
  const progressBar = useRef<HTMLDivElement>(null);
  const frame = useRef(storefrontFrame(0));
  const invalidate = useRef<(() => void) | null>(null);
  const [chapter, setChapter] = useState(0);
  const [motion, setMotion] = useState({ reduced: true, compact: true, visible: false });
  const [viewReady, setViewReady] = useState(false);

  const [twinBudget, setTwinBudget] = useState(5000);
  const twinReserve = 500;
  const safeLimit = Math.max(0, twinBudget - twinReserve);
  const [simPending, setSimPending] = useState(false);
  const [simLiveSpend, setSimLiveSpend] = useState<number | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compact = window.matchMedia("(max-width: 900px), (pointer: coarse)");
    const sync = () => setMotion({
      reduced: reduced.matches,
      compact: compact.matches || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) < 5,
      visible: !document.hidden,
    });
    sync();
    reduced.addEventListener("change", sync);
    compact.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      reduced.removeEventListener("change", sync);
      compact.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useStorefrontMotion({ root, progressBar, frame, invalidate, reduced: motion.reduced, onChapter: setChapter });

  useEffect(() => {
    if (!activeShop) {
      setSimLiveSpend(null);
      setSimPending(false);
      return;
    }
    let current = true;
    setSimPending(true);
    setSimLiveSpend(null);
    const timer = window.setTimeout(() => {
      void shopPilotApi.runSimulation(activeShop.id, {
        name: `3D Digital Twin (₹${twinBudget})`,
        total_budget: twinBudget.toFixed(2),
        minimum_cash_reserve: twinReserve.toFixed(2),
        horizon_days: 14,
      }).then((result) => {
        if (current) setSimLiveSpend(Number(result.simulated_plan.total_spend));
      }).catch(() => {
        if (current) setSimLiveSpend(null);
      }).finally(() => {
        if (current) setSimPending(false);
      });
    }, 320);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [activeShop, twinBudget, twinReserve]);

  const beat = STORE_BEATS[chapter];

  return (
    <div className="storefront">
      <a className="polish-skip" href="#cinematic-main">Skip to content</a>
      <header className="storefront-header">
        <div className="storefront-header-inner">
          <Link href="/" prefetch={false} aria-label="ShopPilot home" className="storefront-brand"><ShopPilotLogo /></Link>
          <nav aria-label="Store tour" className="storefront-nav">
            <a href="#scene-1">Inventory</a><a href="#scene-3">Demand</a><a href="#scene-5">Finance</a><a href="#scene-8">Marketing</a>
          </nav>
          <div className="storefront-header-actions">
            <Link href="/settings" prefetch={false} className="storefront-signin">Sign in</Link>
            <StoreLink href="/dashboard">Open workspace</StoreLink>
          </div>
        </div>
        <div className="storefront-progress" aria-hidden="true"><div ref={progressBar} /></div>
      </header>

      <main id="cinematic-main" tabIndex={-1} className="storefront-main" ref={root}>
        <aside className="storefront-stage" aria-label="Miniature store">
          <div className="storefront-frame">
            <div className="storefront-render" aria-hidden="true" data-visual>
              <div className="storefront-poster" />
              {!motion.reduced && (
                <div className="storefront-canvas" data-ready={viewReady}>
                  <StoreCanvas frame={frame} invalidate={invalidate} compact={motion.compact} visible={motion.visible}
                    stockBudget={safeLimit} onReady={setViewReady} />
                </div>
              )}
            </div>
            <div className="storefront-stage-footer">
              <div className="storefront-station"><span aria-hidden="true" />{beat.station}</div>
              <span className="storefront-counter">{String(chapter + 1).padStart(2, "0")} <span>/</span> {String(STORE_BEATS.length).padStart(2, "0")}</span>
            </div>
          </div>
        </aside>

        <div className="storefront-story">
          <Chapter index={0} title="Every small shop deserves a bigger advantage.">
            <p className="storefront-lede">Walk through a miniature shop and see how five AI agents use sales, stock and cash records to plan the next order.</p>
            <div className="storefront-actions">
              <StoreLink href="/dashboard">Explore platform</StoreLink>
              <a href="#scene-1" className="storefront-inline">Start the store tour <ArrowDown size={15} aria-hidden="true" /></a>
            </div>
          </Chapter>

          <Chapter index={1} title="The stockroom tells you what needs attention.">
            <p>Meet the Inventory Agent. It compares sellable stock with target quantities and flags batches approaching expiry.</p>
            <StoreLink href="/inventory" secondary>View inventory</StoreLink>
          </Chapter>

          <Chapter index={2} title="Spot shortages and excess stock.">
            <p>In this sample shop, two shelves need attention and one is carrying more than it needs.</p>
            <dl className="storefront-ledger">
              <div><dt>Rice <span>Reorder</span></dt><dd>5 units left</dd></div>
              <div><dt>Milk <span>Expiry risk</span></dt><dd>3 units left</dd></div>
              <div><dt>Biscuits <span>Excess</span></dt><dd>80 units on hand</dd></div>
            </dl>
          </Chapter>

          <Chapter index={3} title="The forecast starts with what sells.">
            <p>The Demand Agent reads sales history to see which products move fastest. It sends those signals to Procurement and Finance before quantities are proposed.</p>
            <StoreLink href="/demand" secondary>Open demand forecasts</StoreLink>
          </Chapter>

          <Chapter index={4} title="Fast sellers move to the front of the queue.">
            <p>Milk and rice lead this sample forecast. Their sales velocity puts them ahead of slower-moving stock when cash is limited.</p>
            <ol className="storefront-ranked"><li>Milk</li><li>Rice</li><li>Biscuits</li></ol>
          </Chapter>

          <Chapter index={5} title="Protect cash before placing an order.">
            <p>The Finance Agent works with Procurement to account for supplier prices, pack sizes and the cash the shop needs to keep.</p>
            <dl className="storefront-ledger">
              <div><dt>Sample budget</dt><dd>₹5,000</dd></div>
              <div><dt>Cash reserve</dt><dd>₹500</dd></div>
              <div><dt>Available to spend</dt><dd>₹4,500</dd></div>
            </dl>
            <StoreLink href="/decision-war-room" secondary>Review action plans</StoreLink>
          </Chapter>

          <Chapter index={6} title="Try the order budget before spending.">
            <p>Adjust the sample budget to see how much the shop can spend while keeping ₹500 in reserve.</p>
            <div className="storefront-budget">
              <label htmlFor="landing-twin-budget">Purchasing budget <strong>{formatINR(twinBudget)}</strong></label>
              <input id="landing-twin-budget" type="range" min={2000} max={10000} step={500} value={twinBudget}
                aria-valuetext={formatINR(twinBudget)} onChange={(event) => setTwinBudget(Number(event.target.value))} />
              <dl>
                <div><dt>Available to spend</dt><dd>{formatINR(safeLimit)}</dd></div>
                <div><dt>{simLiveSpend === null ? "Demo estimate" : "Live plan spend"}</dt>
                  <dd><span role="status">{simPending ? "Calculating…" : formatINR(simLiveSpend ?? Math.min(safeLimit, 4450))}</span></dd></div>
              </dl>
            </div>
            <StoreLink href="/decision-lab" secondary>Open Decision Lab</StoreLink>
          </Chapter>

          <Chapter index={7} title="Give slower stock a better chance to sell.">
            <p>The Marketing Agent can suggest a bundle or markdown for surplus stock. In this sample, biscuits are the first candidate for a promotion.</p>
            <StoreLink href="/marketing" secondary>Review promotions</StoreLink>
          </Chapter>

          <Chapter index={8} title="Five agents. One decision for the owner.">
            <p>Each specialist contributes to a shared plan. The owner reviews the findings, picks what to act on and stays in control of the shop.</p>
            <ul className="storefront-team">{teams.map(([Icon, name, task]) => (
              <li key={name}><Icon size={15} aria-hidden="true" /><strong>{name}</strong><span>{task}</span></li>
            ))}</ul>
            <div className="storefront-actions">
              <StoreLink href="/dashboard">Open workspace</StoreLink>
              <StoreLink href="/copilot" secondary>Open copilot</StoreLink>
            </div>
          </Chapter>
        </div>
      </main>
    </div>
  );
}
