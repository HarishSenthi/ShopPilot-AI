"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { shopPilotApi } from "@/lib/api";
import type { AppLanguage } from "@/lib/i18n";
import type { ActionPlan, AgentRun, DashboardData, Shop } from "@/types/api";

interface ShopContextValue {
  shops: Shop[];
  activeShop: Shop | null;
  setActiveShopId: (shopId: string) => void;
  dashboard: DashboardData | null;
  analyses: AgentRun[];
  latestRun: AgentRun | null;
  actionPlans: ActionPlan[];
  loading: boolean;
  runningAnalysis: boolean;
  error: string | null;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  refreshWorkspace: () => Promise<void>;
  triggerAnalysis: () => Promise<AgentRun | null>;
}

const ShopContext = createContext<ShopContextValue | undefined>(undefined);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [shops, setShops] = useState<Shop[]>([]);
  const [activeShopId, setActiveShopIdState] = useState<string>("");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [analyses, setAnalyses] = useState<AgentRun[]>([]);
  const [actionPlans, setActionPlans] = useState<ActionPlan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [runningAnalysis, setRunningAnalysis] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguage] = useState<AppLanguage>("en");
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const refreshId = useRef(0);
  const sessionRequest = useRef<ReturnType<typeof shopPilotApi.openDemoSession> | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedLang = window.localStorage.getItem("shoppilot_lang");
    if (savedLang === "ta" || savedLang === "en") {
      setLanguage(savedLang);
    }
    const savedDark = window.localStorage.getItem("shoppilot_dark");
    if (savedDark === "true") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const handleSetLanguage = useCallback((lang: AppLanguage) => {
    setLanguage(lang);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("shoppilot_lang", lang);
    }
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("shoppilot_dark", String(next));
        document.documentElement.classList.toggle("dark", next);
      }
      return next;
    });
  }, []);

  const refreshWorkspace = useCallback(async () => {
    const currentRequest = ++refreshId.current;
    setLoading(true);
    setError(null);
    try {
      sessionRequest.current ??= shopPilotApi.openDemoSession().finally(() => {
        sessionRequest.current = null;
      });
      const shopList = await sessionRequest.current;
      if (currentRequest !== refreshId.current) return;
      setShops(shopList);

      const storedId =
        typeof window !== "undefined"
          ? window.localStorage.getItem("shoppilot_active_shop_id")
          : null;
      const targetId =
        (shopList.some((s) => s.id === activeShopId) ? activeShopId : "") ||
        (storedId && shopList.some((s) => s.id === storedId) ? storedId : "") ||
        shopList[0]?.id ||
        "";

      if (targetId) {
        setActiveShopIdState(targetId);
        if (typeof window !== "undefined") {
          window.localStorage.setItem("shoppilot_active_shop_id", targetId);
        }
        const [dash, runs, plans] = await Promise.all([
          shopPilotApi.getDashboard(targetId),
          shopPilotApi.listAnalyses(targetId),
          shopPilotApi.listActionPlans(targetId),
        ]);
        if (currentRequest !== refreshId.current) return;
        setDashboard(dash);
        setAnalyses(runs);
        setActionPlans(plans);
      } else {
        setActiveShopIdState("");
        setDashboard(null);
        setAnalyses([]);
        setActionPlans([]);
      }
    } catch (err) {
      if (currentRequest !== refreshId.current) return;
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to ShopPilot FastAPI backend.",
      );
    } finally {
      if (currentRequest === refreshId.current) setLoading(false);
    }
  }, [activeShopId]);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const setActiveShopId = useCallback((shopId: string) => {
    if (shopId === activeShopId) return;
    refreshId.current++;
    setDashboard(null);
    setAnalyses([]);
    setActionPlans([]);
    setActiveShopIdState(shopId);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("shoppilot_active_shop_id", shopId);
    }
  }, [activeShopId]);

  const triggerAnalysis = useCallback(async (): Promise<AgentRun | null> => {
    if (!activeShopId) return null;
    setRunningAnalysis(true);
    setError(null);
    try {
      const run = await shopPilotApi.runAnalysis(activeShopId);
      await refreshWorkspace();
      return run;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to run AI analysis.",
      );
      return null;
    } finally {
      setRunningAnalysis(false);
    }
  }, [activeShopId, refreshWorkspace]);

  const activeShop = useMemo(
    () => shops.find((s) => s.id === activeShopId) ?? shops[0] ?? null,
    [shops, activeShopId],
  );

  const latestRun = analyses[0] ?? null;

  const value: ShopContextValue = {
    shops,
    activeShop,
    setActiveShopId,
    dashboard,
    analyses,
    latestRun,
    actionPlans,
    loading,
    runningAnalysis,
    error,
    language,
    setLanguage: handleSetLanguage,
    darkMode,
    toggleDarkMode,
    refreshWorkspace,
    triggerAnalysis,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) {
    throw new Error("useShop must be used inside ShopProvider");
  }
  return ctx;
}
