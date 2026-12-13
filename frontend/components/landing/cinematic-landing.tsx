"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  FlaskConical,
  IndianRupee,
  Megaphone,
  PackageCheck,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";

import { ShopPilotLogo } from "@/components/brand/shoppilot-logo";
import { useShop } from "@/components/providers/shop-provider";
import type { TwinMetrics } from "@/components/three/cinematic-shop-canvas";
import { Badge, Button } from "@/components/ui/primitives";
import { shopPilotApi } from "@/lib/api";
import { formatINR } from "@/lib/utils";

const CinematicShopCanvas = dynamic(
  () =>
    import("@/components/three/cinematic-shop-canvas").then(
      (mod) => mod.CinematicShopCanvas,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#19251F] text-xs tracking-wide text-[#A6B2A9]">
        Loading architectural store model...
      </div>
    ),
  },
);

const SCENES = [
  { id: "hero", num: "00", label: "Storefront" },
  { id: "scene-1", num: "01", label: "Platform" },
  { id: "scene-2", num: "02", label: "Inventory" },
  { id: "scene-3", num: "03", label: "Intelligence" },
  { id: "scene-4", num: "04", label: "How It Works" },
  { id: "scene-5", num: "05", label: "War Room" },
  { id: "scene-6", num: "06", label: "Digital Twin" },
  { id: "scene-7", num: "07", label: "Enter" },
];

const AGENT_ROSTER = [
  {
    name: "Inventory Agent",
    icon: Boxes,
    tag: "Stock & Expiry",
    role: "Monitors Rice (5), Milk (3, expiring), and Biscuits (80 excess).",
  },
  {
    name: "Demand Agent",
    icon: TrendingUp,
    tag: "Velocity",
    role: "Ranks Milk and Rice highest by daily turnover and stockout risk.",
  },
  {
    name: "Procurement Agent",
    icon: PackageCheck,
    tag: "Supplier MOQs",
    role: "Compiles distributor pack sizes and unit prices for OR-Tools.",
  },
  {
    name: "Finance Agent",
    icon: IndianRupee,
    tag: "Capital Guard",
    role: "Enforces ₹500 cash reserve and caps spendable funds at ₹4,500.",
  },
  {
    name: "Marketing Agent",
    icon: Megaphone,
    tag: "Clearance",
    role: "Suggests targeted 10–15% markdown bundles for excess Biscuits.",
  },
];

export function CinematicLanding() {
  const { activeShop } = useShop();
  const journeyRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef<number>(0);

  const [progressPct, setProgressPct] = useState(0);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [twinBudget, setTwinBudget] = useState(5000);
  const [twinReserve] = useState(500);
  const [simPending, setSimPending] = useState(false);
  const [simLiveSpend, setSimLiveSpend] = useState<number | null>(null);
  const [simSource, setSimSource] = useState<"live" | "demo">("demo");

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    let lenis: Lenis | null = null;
    let rafId = 0;

    if (!reducedMotion) {
      lenis = new Lenis({
        duration: 1.15,
        smoothWheel: true,
      });
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    const ctx = gsap.context(() => {
      if (!journeyRef.current) return;
      ScrollTrigger.create({
        trigger: journeyRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.5,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
          setProgressPct(Math.round(self.progress * 100));
          const scene = Math.min(
            SCENES.length - 1,
            Math.floor(self.progress * SCENES.length),
          );
          setActiveSceneIdx(scene);
        },
      });
    }, journeyRef);

    return () => {
      cancelAnimationFrame(rafId);
      ctx.revert();
      lenis?.destroy();
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (!activeShop) {
      setSimSource("demo");
      setSimLiveSpend(null);
      return;
    }
    const timer = setTimeout(() => {
      setSimPending(true);
      void shopPilotApi
        .runSimulation(activeShop.id, {
          name: `3D Digital Twin (₹${twinBudget})`,
          total_budget: twinBudget.toFixed(2),
          minimum_cash_reserve: twinReserve.toFixed(2),
          horizon_days: 14,
        })
        .then((res) => {
          setSimLiveSpend(Number(res.simulated_plan.total_spend));
          setSimSource("live");
        })
        .catch(() => {
          setSimSource("demo");
          setSimLiveSpend(null);
        })
        .finally(() => setSimPending(false));
    }, 320);
    return () => clearTimeout(timer);
  }, [activeShop, twinBudget, twinReserve]);

  const safeLimit = Math.max(0, twinBudget - twinReserve);
  const twinMetrics: TwinMetrics = {
    budget: twinBudget,
    reserve: twinReserve,
    safeLimit,
    riceTarget: Math.round(25 * (safeLimit / 4500)),
    milkTarget: Math.round(30 * (safeLimit / 4500)),
    oilTarget: Math.round(20 * (safeLimit / 4500)),
    isLiveBackend: simSource === "live",
  };

  return (
    <div className="min-h-screen bg-[#19251F] text-[#F4F1E9]">
      {/* Minimal Editorial Top Navigation */}
      <header className="fixed left-0 right-0 top-0 z-50 border-b border-[#D9D7CC] bg-[#F4F1E9]/95 text-[#222923] backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <ShopPilotLogo />

          <nav
            aria-label="Primary Landing Navigation"
            className="hidden items-center gap-8 text-xs font-medium text-[#68736B] md:flex"
          >
            <a
              href="#scene-1"
              className="transition-colors hover:text-[#19251F]"
            >
              Platform
            </a>
            <a
              href="#scene-3"
              className="transition-colors hover:text-[#19251F]"
            >
              Intelligence
            </a>
            <a
              href="#scene-4"
              className="transition-colors hover:text-[#19251F]"
            >
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <Link
              href="/settings"
              className="hidden text-xs font-medium text-[#68736B] transition-colors hover:text-[#19251F] sm:inline-block"
            >
              Sign In
            </Link>
            <Link href="/dashboard">
              <Button variant="emerald" size="sm">
                Explore Platform
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
        <div className="h-0.5 w-full bg-[#D9D7CC]">
          <div
            className="h-full bg-[#527464] transition-[width] duration-75"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Subtle Architectural Scene Index Rail */}
      <aside
        className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-2.5 xl:flex"
        aria-label="3D Story Scene Navigation"
      >
        {SCENES.map((sc, i) => (
          <a
            key={sc.id}
            href={`#${sc.id}`}
            className={`group flex items-center justify-end gap-2 text-[11px] font-medium transition-colors ${
              activeSceneIdx === i
                ? "text-[#F4F1E9]"
                : "text-[#8FA095] hover:text-[#F4F1E9]"
            }`}
          >
            <span className="opacity-0 transition-opacity group-hover:opacity-100">
              {sc.num} · {sc.label}
            </span>
            <span
              className={`h-1.5 w-1.5 rounded-full transition-all ${
                activeSceneIdx === i ? "scale-125 bg-[#B58B64]" : "bg-[#527464]/50"
              }`}
            />
          </a>
        ))}
      </aside>

      {/* Scroll-Driven 3D Journey Container */}
      <div ref={journeyRef} className="relative">
        {/* Pinned Full-Viewport 3D Architectural Canvas */}
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <CinematicShopCanvas
            scrollRef={scrollProgressRef}
            twin={twinMetrics}
            reducedMotion={reducedMotion}
          />
        </div>

        {/* Synchronized Editorial Story Chapters */}
        <div className="relative z-10 -mt-[100vh]">
          {/* HERO SECTION — Asymmetric Editorial Split keeping Right 3D Diorama Unobstructed */}
          <section
            id="hero"
            className="flex min-h-screen items-stretch pt-[58px]"
          >
            <div className="flex w-full flex-col justify-between border-b border-[#D9D7CC] bg-[#F4F1E9] px-6 py-12 text-[#222923] sm:px-10 lg:w-[46%] lg:border-b-0 lg:border-r lg:px-14 lg:py-16">
              <div className="max-w-lg pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B58B64]">
                  Multi-Agent Workforce for Local Retail
                </p>
                <h1 className="font-editorial mt-4 text-5xl leading-[1.03] text-[#19251F] sm:text-6xl">
                  Every small shop
                  <br />
                  deserves a bigger advantage.
                </h1>
                <p className="mt-5 text-[15px] leading-relaxed text-[#68736B]">
                  Five intelligent agents working together to protect cash flow,
                  understand inventory, and help local businesses make better
                  decisions—backed by PostgreSQL ledgers and OR-Tools math.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-6">
                  <Link href="/dashboard">
                    <Button variant="emerald" size="lg">
                      Explore Platform
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <a
                    href="#scene-1"
                    className="text-sm font-medium text-[#222923] underline decoration-[#B58B64] underline-offset-4 transition-colors hover:text-[#527464]"
                  >
                    Scroll the 3D Journey
                  </a>
                </div>
              </div>

              <div className="mt-12 border-t border-[#D9D7CC] pt-5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#68736B] tabular-nums">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B58B64]" />
                    5 Autonomous Agents
                  </span>
                  <span className="text-[#B58B64]">·</span>
                  <span>₹500 Daily Reserve Guard</span>
                  <span className="text-[#B58B64]">·</span>
                  <span>Zero Spreadsheets</span>
                </div>
              </div>
            </div>

            {/* Right 54% remains completely clear for the live 3D architectural shop diorama */}
            <div className="hidden lg:block lg:w-[54%]" />
          </section>

          {/* SCENE 1 — THE LOCAL SHOP */}
          <section
            id="scene-1"
            className="mx-auto flex min-h-[90vh] max-w-7xl items-center px-4 sm:px-6"
          >
            <div className="max-w-md rounded-lg border border-[#D9D7CC] bg-[#FFFEFA] p-7 text-[#222923] atelier-elevation">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#B58B64]">
                01 · The Local Shop
              </p>
              <h2 className="font-editorial mt-2 text-3xl leading-tight text-[#19251F] sm:text-4xl">
                Every product. Every sale. Every decision.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#68736B]">
                Built for Indian kirana stores, groceries, stationery shops, and
                local retailers. Every POS sale deducts FEFO batches and tracks
                exact unit margins automatically.
              </p>
            </div>
          </section>

          {/* SCENE 2 — INVENTORY INTELLIGENCE */}
          <section
            id="scene-2"
            className="mx-auto flex min-h-[95vh] max-w-7xl items-center justify-end px-4 sm:px-6"
          >
            <div className="max-w-md rounded-lg border border-[#D9D7CC] bg-[#FFFEFA] p-7 text-[#222923] atelier-elevation">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#527464]">
                02 · Inventory Intelligence
              </p>
              <h2 className="font-editorial mt-2 text-3xl leading-tight text-[#19251F]">
                Know what your shop needs before it becomes a problem.
              </h2>
              <div className="mt-5 divide-y divide-[#D9D7CC] border-y border-[#D9D7CC] text-xs tabular-nums">
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-[#222923]">
                    Rice — 5 units left
                  </span>
                  <Badge variant="amber">Target 25 · Reorder</Badge>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-[#222923]">
                    Milk — 3 units left
                  </span>
                  <Badge variant="red">Expiring soon</Badge>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-[#222923]">
                    Biscuits — 80 units
                  </span>
                  <Badge variant="neutral">Excess (Target 40)</Badge>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-[#68736B]">
                Illustrative shelf ledger matching seeded store telemetry.
              </p>
            </div>
          </section>

          {/* SCENE 3 — FIVE AI AGENTS ACTIVATE (Horizontal Editorial Roster) */}
          <section
            id="scene-3"
            className="mx-auto flex min-h-[95vh] max-w-7xl items-end px-4 pb-12 sm:px-6"
          >
            <div className="w-full rounded-lg border border-[#D9D7CC] bg-[#FFFEFA] p-6 text-[#222923] atelier-elevation sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D9D7CC] pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#B58B64]">
                    03 · Coordinated Workforce
                  </p>
                  <h2 className="font-editorial mt-1 text-3xl text-[#19251F]">
                    Five specialized minds. One coordinated plan.
                  </h2>
                </div>
                <span className="text-xs text-[#68736B]">
                  Coordinated by Central AI Manager
                </span>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {AGENT_ROSTER.map((ag) => {
                  const Icon = ag.icon;
                  return (
                    <div
                      key={ag.name}
                      className="rounded-md border border-[#D9D7CC] bg-[#F4F1E9]/60 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <Icon className="h-4 w-4 text-[#527464]" />
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B58B64]">
                          {ag.tag}
                        </span>
                      </div>
                      <h3 className="mt-2 text-xs font-semibold text-[#19251F]">
                        {ag.name}
                      </h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#68736B]">
                        {ag.role}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SCENE 4 — HOW IT WORKS (Ordered Collaboration Sequence) */}
          <section
            id="scene-4"
            className="mx-auto flex min-h-[90vh] max-w-7xl items-center justify-end px-4 sm:px-6"
          >
            <div className="max-w-lg rounded-lg border border-[#D9D7CC] bg-[#FFFEFA] p-7 text-[#222923] atelier-elevation">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#527464]">
                04 · How ShopPilot Works
              </p>
              <h2 className="font-editorial mt-2 text-3xl leading-tight text-[#19251F]">
                Verified signal handoffs before any order is drafted.
              </h2>
              <ol className="mt-5 divide-y divide-[#D9D7CC] border-y border-[#D9D7CC] text-xs leading-relaxed text-[#222923]">
                <li className="py-2.5">
                  <strong className="text-[#19251F]">01. Inventory</strong> flags
                  Rice (5) &amp; Milk (3) shortages plus Biscuits excess (80).
                </li>
                <li className="py-2.5">
                  <strong className="text-[#19251F]">02. Demand</strong> ranks
                  urgent perishables and handles no-history fallbacks.
                </li>
                <li className="py-2.5">
                  <strong className="text-[#19251F]">03. Procurement &amp; Finance</strong>{" "}
                  fetch MOQs while enforcing the ₹500 cash reserve.
                </li>
                <li className="py-2.5">
                  <strong className="text-[#19251F]">04. Central Manager</strong>{" "}
                  solves OR-Tools integer quantities for owner sign-off.
                </li>
              </ol>
            </div>
          </section>

          {/* SCENE 5 — AI DECISION WAR ROOM (Financial Comparison) */}
          <section
            id="scene-5"
            className="mx-auto flex min-h-[95vh] max-w-7xl items-center px-4 sm:px-6"
          >
            <div className="max-w-xl rounded-lg border border-[#D9D7CC] bg-[#FFFEFA] p-7 text-[#222923] atelier-elevation">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#B58B64]">
                  05 · Decision War Room
                </p>
                <Badge variant="amber">Illustrative Demo Scenario</Badge>
              </div>
              <h2 className="font-editorial mt-2 text-3xl leading-tight text-[#19251F]">
                Intelligence is not just recommending. It&apos;s making
                recommendations fit your cash.
              </h2>

              <div className="mt-5 grid grid-cols-2 divide-y divide-[#D9D7CC] border border-[#D9D7CC] sm:grid-cols-4 sm:divide-x sm:divide-y-0 tabular-nums">
                <div className="p-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#68736B]">
                    Proposed
                  </span>
                  <div className="mt-1 text-base font-semibold text-[#B6504C] line-through">
                    ₹7,000
                  </div>
                </div>
                <div className="p-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#68736B]">
                    Budget
                  </span>
                  <div className="mt-1 text-base font-semibold text-[#19251F]">
                    ₹5,000
                  </div>
                </div>
                <div className="p-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#68736B]">
                    Reserve
                  </span>
                  <div className="mt-1 text-base font-semibold text-[#A87835]">
                    ₹500
                  </div>
                </div>
                <div className="bg-[#527464]/10 p-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#347A58]">
                    Safe Plan
                  </span>
                  <div className="mt-1 text-base font-semibold text-[#347A58]">
                    ₹4,500
                  </div>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-[#68736B]">
                On the right, the over-budget ₹7,000 crate compresses beneath the
                copper threshold line into a verified ₹4,500 plan prioritizing Milk
                and Rice while keeping ₹500 untouched.
              </p>

              <div className="mt-5">
                <Link href="/decision-war-room">
                  <Button variant="primary" size="sm">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Inspect Live War Room
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          {/* SCENE 6 — BUSINESS DIGITAL TWIN */}
          <section
            id="scene-6"
            className="mx-auto flex min-h-[95vh] max-w-7xl items-center justify-end px-4 sm:px-6"
          >
            <div className="max-w-lg rounded-lg border border-[#D9D7CC] bg-[#FFFEFA] p-7 text-[#222923] atelier-elevation">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#527464]">
                  06 · Business Digital Twin
                </p>
                <Badge variant={simSource === "live" ? "emerald" : "copper"}>
                  {simSource === "live"
                    ? "Live Backend OR-Tools"
                    : "Demo Simulation Mode"}
                </Badge>
              </div>
              <h2 className="font-editorial mt-2 text-3xl leading-tight text-[#19251F]">
                Test budget decisions in 3D before spending a rupee.
              </h2>

              <div className="mt-5 rounded-md border border-[#D9D7CC] bg-[#F4F1E9]/70 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="landing-twin-budget"
                    className="font-medium text-[#222923]"
                  >
                    Adjust Purchasing Budget
                  </label>
                  <span className="text-base font-semibold text-[#19251F] tabular-nums">
                    {formatINR(twinBudget)}
                  </span>
                </div>
                <input
                  id="landing-twin-budget"
                  type="range"
                  min={2000}
                  max={10000}
                  step={500}
                  value={twinBudget}
                  onChange={(e) => setTwinBudget(Number(e.target.value))}
                  className="mt-3 w-full accent-[#527464]"
                />
                <div className="mt-3 grid grid-cols-2 gap-2.5 tabular-nums">
                  <div className="rounded border border-[#D9D7CC] bg-[#FFFEFA] p-2.5">
                    <span className="text-[11px] text-[#68736B]">
                      Safe Max Spend
                    </span>
                    <p className="mt-0.5 font-semibold text-[#19251F]">
                      {formatINR(safeLimit)}
                    </p>
                  </div>
                  <div className="rounded border border-[#D9D7CC] bg-[#FFFEFA] p-2.5">
                    <span className="text-[11px] text-[#68736B]">
                      {simSource === "live"
                        ? "OR-Tools Plan Spend"
                        : "Demo Est. Spend"}
                    </span>
                    <p className="mt-0.5 font-semibold text-[#347A58]">
                      {simPending
                        ? "Solving..."
                        : formatINR(
                            simLiveSpend ?? Math.min(safeLimit, 4450),
                          )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <Link href="/decision-lab">
                  <Button variant="emerald" size="sm">
                    <FlaskConical className="h-3.5 w-3.5" />
                    Open Full Decision Lab
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          {/* SCENE 7 — CLOSING EDITORIAL CTA */}
          <section
            id="scene-7"
            className="mx-auto flex min-h-[85vh] max-w-7xl items-center justify-center px-4 pb-20 sm:px-6"
          >
            <div className="max-w-2xl rounded-lg border border-[#D9D7CC] bg-[#FFFEFA] p-8 text-center text-[#222923] atelier-elevation sm:p-11">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B58B64]">
                ShopPilot AI
              </p>
              <h2 className="font-editorial mt-3 text-4xl leading-tight text-[#19251F] sm:text-5xl">
                Small Shop. Smart Workforce. Better Decisions.
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#68736B]">
                PostgreSQL-backed accounting, deterministic OR-Tools constraints,
                LangGraph orchestration, and bilingual English &amp; Tamil
                owner copilot.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
                <Link href="/dashboard">
                  <Button variant="emerald" size="lg">
                    Enter ShopPilot AI
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/copilot">
                  <Button variant="secondary" size="lg">
                    Try English &amp; Tamil Copilot
                  </Button>
                </Link>
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-5 text-[11px] text-[#68736B]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#347A58]" />
                  Owner Approval Enforced
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#347A58]" />
                  Non-Mutating Simulations
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
