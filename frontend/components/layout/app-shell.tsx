"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Bot,
  Boxes,
  FileBarChart2,
  FlaskConical,
  IndianRupee,
  Languages,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquareText,
  Moon,
  PackageCheck,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  TrendingUp,
  UserCircle2,
  X,
} from "lucide-react";

import { ShopPilotLogo } from "@/components/brand/shoppilot-logo";
import { useShop } from "@/components/providers/shop-provider";
import { Badge, Button } from "@/components/ui/primitives";
import { NAV_LABELS, UI_COPY } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", key: "overview", icon: LayoutDashboard },
  { href: "/agents", key: "agents", icon: Bot },
  { href: "/decision-war-room", key: "warRoom", icon: ShieldAlert },
  { href: "/inventory", key: "inventory", icon: Boxes },
  { href: "/finance", key: "finance", icon: IndianRupee },
  { href: "/demand", key: "demand", icon: TrendingUp },
  { href: "/procurement", key: "procurement", icon: PackageCheck },
  { href: "/marketing", key: "marketing", icon: Megaphone },
  { href: "/decision-lab", key: "decisionLab", icon: FlaskConical },
  { href: "/copilot", key: "copilot", icon: MessageSquareText },
  { href: "/reports", key: "reports", icon: FileBarChart2 },
  { href: "/settings", key: "settings", icon: Settings },
] as const;

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    shops,
    activeShop,
    setActiveShopId,
    dashboard,
    language,
    setLanguage,
    darkMode,
    toggleDarkMode,
    runningAnalysis,
    triggerAnalysis,
  } = useShop();

  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileDrawer = useRef<HTMLDialogElement>(null);
  const alerts = useRef<HTMLDivElement>(null);
  const alertsButton = useRef<HTMLButtonElement>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!notifOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !alerts.current?.contains(event.target)) setNotifOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setNotifOpen(false);
      alertsButton.current?.focus();
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [notifOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnResize = () => {
      if (desktop.matches) mobileDrawer.current?.close();
    };
    desktop.addEventListener("change", closeOnResize);
    return () => desktop.removeEventListener("change", closeOnResize);
  }, []);

  const labels = NAV_LABELS[language];
  const copy = UI_COPY[language];
  const warnings = dashboard?.finance_summary.warnings ?? [];
  const pendingCount = dashboard?.pending_action_plans_count ?? 0;

  const filteredNav = searchQuery.trim()
    ? NAV_ITEMS.filter((item) =>
        labels[item.key].toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : NAV_ITEMS;

  const sidebarContent = (mode: "desktop" | "mobile") => (
    <div className="flex h-full flex-col bg-[#19251F] text-[#F4F1E9]">
      <div className="flex items-center justify-between border-b border-[#2C3B32] px-5 py-4">
        <Link href="/" className="focus:outline-none">
          <ShopPilotLogo inverted />
        </Link>
        <button
          type="button"
          onClick={() => mobileDrawer.current?.close()}
          className="rounded-md p-1.5 text-[#A6B2A9] hover:bg-[#2C3B32] hover:text-[#FFFEFA] lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Store Selector */}
      <div className="border-b border-[#2C3B32] px-4 py-3.5">
        <label
          htmlFor={`shop-switcher-${mode}`}
          className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-[#A6B2A9]"
        >
          Active Ledger Store
        </label>
        <select
          id={`shop-switcher-${mode}`}
          value={activeShop?.id ?? ""}
          onChange={(e) => setActiveShopId(e.target.value)}
          className="mt-1.5 w-full rounded-md border border-[#2C3B32] bg-[#121A16] px-2.5 py-2 text-xs font-medium text-[#F4F1E9] focus:border-[#527464] focus:outline-none"
        >
          {shops.length === 0 ? (
            <option value="">No shop loaded</option>
          ) : (
            shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name} ({shop.shop_type})
              </option>
            ))
          )}
        </select>
      </div>

      {/* Navigation Links */}
      <nav
        className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4"
        aria-label="Primary Sidebar"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={() => mobileDrawer.current?.close()}
              className={cn(
                "group flex items-center justify-between px-3 py-2 text-[13px] font-medium transition-colors",
                active
                  ? "rounded-r-md border-l-2 border-[#B58B64] bg-[#2C3B32] text-[#FFFEFA]"
                  : "rounded-md text-[#C2CCC5] hover:bg-[#2C3B32]/60 hover:text-[#FFFEFA]",
              )}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    active
                      ? "text-[#B58B64]"
                      : "text-[#8FA095] group-hover:text-[#F4F1E9]",
                  )}
                />
                <span>{labels[item.key]}</span>
              </span>
              {item.key === "warRoom" && pendingCount > 0 && (
                <span className="rounded bg-[#B58B64]/20 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#E4C5A6]">
                  {pendingCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom AI Workforce Control */}
      <div className="border-t border-[#2C3B32] p-4">
        <div className="rounded-md border border-[#2C3B32] bg-[#141E19] p-3">
          <div className="flex items-center justify-between text-[11px] text-[#C2CCC5]">
            <span className="font-medium uppercase tracking-[0.06em]">
              Workforce Cycle
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#9CC1AE]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#527464]" />
              Ready
            </span>
          </div>
          <Button
            variant="emerald"
            size="sm"
            className="mt-2.5 w-full"
            disabled={runningAnalysis || !activeShop}
            onClick={() => void triggerAnalysis()}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {runningAnalysis ? copy.runningAnalysis : copy.runAnalysis}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="shop-workspace flex min-h-screen bg-[#F4F1E9] text-[#222923] dark:bg-[#121A16] dark:text-[#F4F1E9]">
      <a className="polish-skip" href="#workspace-main">Skip to content</a>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[#2C3B32] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent("desktop")}</div>
      </aside>

      {/* Mobile Collapsible Drawer */}
      <dialog
        ref={mobileDrawer}
        id="workspace-mobile-navigation"
        aria-label="Workspace navigation"
        className="original-workspace-drawer lg:hidden"
        onClose={() => setMobileOpen(false)}
        onClick={(event) => {
          if (event.currentTarget === event.target) mobileDrawer.current?.close();
        }}
      >
        {sidebarContent("mobile")}
      </dialog>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Editorial Header */}
        <header className="sticky top-0 z-30 border-b border-[#D9D7CC] bg-[#F4F1E9]/95 backdrop-blur-xs dark:border-[#2C3B32] dark:bg-[#121A16]/95">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  mobileDrawer.current?.showModal();
                  setMobileOpen(true);
                }}
                aria-expanded={mobileOpen}
                aria-controls="workspace-mobile-navigation"
                className="rounded-md border border-[#D9D7CC] bg-[#FFFEFA] p-2 text-[#222923] hover:bg-[#EBE7DC] dark:border-[#2C3B32] dark:bg-[#19251F] dark:text-[#F4F1E9] lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-editorial text-2xl leading-none text-[#19251F] dark:text-[#F4F1E9] sm:text-[28px]">
                    {title}
                  </h1>
                  {activeShop && (
                    <Badge variant="copper" className="hidden sm:inline-flex">
                      {activeShop.name}
                    </Badge>
                  )}
                </div>
                {subtitle && (
                  <p className="mt-1 text-xs text-[#68736B] dark:text-[#A6B2A9]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <div className="relative hidden md:block">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#68736B]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setSearchQuery("");
                    if (e.key === "Enter" && filteredNav[0]) {
                      router.push(filteredNav[0].href);
                      setSearchQuery("");
                    }
                  }}
                  placeholder={copy.searchPlaceholder}
                  aria-label={copy.searchPlaceholder}
                  className="h-8 w-52 rounded-md border border-[#D9D7CC] bg-[#FFFEFA] pl-8 pr-3 text-xs text-[#222923] placeholder:text-[#68736B] focus:border-[#527464] focus:outline-none dark:border-[#2C3B32] dark:bg-[#19251F] dark:text-[#F4F1E9]"
                />
                {searchQuery.trim() && filteredNav.length > 0 && (
                  <div className="atelier-elevation absolute left-0 right-0 top-9 z-40 rounded-md border border-[#D9D7CC] bg-[#FFFEFA] p-1 dark:border-[#2C3B32] dark:bg-[#19251F]">
                    {filteredNav.slice(0, 5).map((item) => (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => {
                          router.push(item.href);
                          setSearchQuery("");
                        }}
                        className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-[#222923] hover:bg-[#F4F1E9] dark:text-[#F4F1E9] dark:hover:bg-[#2C3B32]"
                      >
                        <item.icon className="h-3.5 w-3.5 text-[#527464]" />
                        <span>{labels[item.key]}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Language Switcher */}
              <button
                type="button"
                onClick={() => setLanguage(language === "en" ? "ta" : "en")}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#D9D7CC] bg-[#FFFEFA] px-2.5 text-xs font-medium text-[#222923] hover:bg-[#EBE7DC] dark:border-[#2C3B32] dark:bg-[#19251F] dark:text-[#F4F1E9]"
                title="Switch English / Tamil UI"
              >
                <Languages className="h-3.5 w-3.5 text-[#527464]" />
                <span>{language === "en" ? "EN" : "தமிழ்"}</span>
              </button>

              {/* Alerts */}
              <div ref={alerts} className="workspace-alert-anchor relative">
                <button
                  ref={alertsButton}
                  type="button"
                  aria-expanded={notifOpen}
                  aria-controls={notifOpen ? "workspace-alerts" : undefined}
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#D9D7CC] bg-[#FFFEFA] text-[#222923] hover:bg-[#EBE7DC] dark:border-[#2C3B32] dark:bg-[#19251F] dark:text-[#F4F1E9]"
                  aria-label="View store alerts"
                >
                  <Bell className="h-4 w-4" />
                  {(warnings.length > 0 || pendingCount > 0) && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#B58B64]" />
                  )}
                </button>
                {notifOpen && (
                  <div id="workspace-alerts" className="workspace-alert-popover atelier-elevation absolute right-0 top-full z-40 mt-2 rounded-lg border border-[#D9D7CC] bg-[#FFFEFA] p-3.5 dark:border-[#2C3B32] dark:bg-[#19251F]">
                    <div className="mb-2.5 flex items-center justify-between border-b border-[#D9D7CC] pb-2 dark:border-[#2C3B32]">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#68736B]">
                        Store & AI Alerts
                      </span>
                      <Badge variant="amber">
                        {warnings.length + (pendingCount > 0 ? 1 : 0)}
                      </Badge>
                    </div>
                    <div className="max-h-60 space-y-2 overflow-y-auto text-xs">
                      {pendingCount > 0 && (
                        <Link
                          href="/decision-war-room"
                          onClick={() => setNotifOpen(false)}
                          className="block rounded-md border-l-2 border-[#B58B64] bg-[#F4F1E9] p-2.5 font-medium text-[#222923] hover:bg-[#EBE7DC] dark:bg-[#2C3B32] dark:text-[#F4F1E9]"
                        >
                          {pendingCount} AI Action Plan(s) awaiting owner
                          approval →
                        </Link>
                      )}
                      {warnings.length === 0 ? (
                        <p className="py-2 text-[#68736B]">
                          No active financial or stock warnings.
                        </p>
                      ) : (
                        warnings.map((w, i) => (
                          <div
                            key={i}
                            className="rounded-md border border-[#A87835]/30 bg-[#A87835]/8 p-2.5 text-[#7A541F] dark:text-[#DFB985]"
                          >
                            {w}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleDarkMode}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#D9D7CC] bg-[#FFFEFA] text-[#222923] hover:bg-[#EBE7DC] dark:border-[#2C3B32] dark:bg-[#19251F] dark:text-[#F4F1E9]"
                aria-label="Toggle color theme"
                aria-pressed={darkMode}
              >
                {darkMode ? (
                  <Sun className="h-3.5 w-3.5 text-[#B58B64]" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
              </button>

              {/* Proprietor Profile Link */}
              <Link
                href="/settings"
                className="hidden h-8 items-center gap-1.5 rounded-md border border-[#D9D7CC] bg-[#FFFEFA] px-2.5 text-xs font-medium text-[#222923] hover:bg-[#EBE7DC] dark:border-[#2C3B32] dark:bg-[#19251F] dark:text-[#F4F1E9] sm:inline-flex"
              >
                <UserCircle2 className="h-3.5 w-3.5 text-[#527464]" />
                <span>{activeShop?.role ?? "Owner"}</span>
              </Link>
            </div>
          </div>

          {actions && (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#D9D7CC] bg-[#FFFEFA]/60 px-4 py-2.5 dark:border-[#2C3B32] dark:bg-[#19251F]/60 sm:px-6">
              {actions}
            </div>
          )}
        </header>

        <main id="workspace-main" tabIndex={-1} className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
