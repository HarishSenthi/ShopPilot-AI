"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Plus, Server, Store } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { useShop } from "@/components/providers/shop-provider";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  ErrorBanner,
} from "@/components/ui/primitives";
import { shopPilotApi } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import type { HealthResponse, Shop } from "@/types/api";

export default function SettingsPage() {
  const { activeShop, refreshWorkspace, setActiveShopId } = useShop();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [shopName, setShopName] = useState("");
  const [shopType, setShopType] = useState<Shop["shop_type"]>("kirana");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void shopPilotApi
      .getHealth()
      .then(setHealth)
      .catch(() => {});
    const subscription = supabase?.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => subscription?.data.subscription.unsubscribe();
  }, []);

  async function handleCreateShop(e: React.FormEvent) {
    e.preventDefault();
    if (!signedIn || !shopName.trim()) return;
    setError(null);
    try {
      const created = await shopPilotApi.createShop({
        name: shopName.trim(),
        shop_type: shopType,
      });
      setShopName("");
      setActiveShopId(created.id);
      await refreshWorkspace();
      setNotice(`Registered shop '${created.name}' and switched active store.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create shop.");
    }
  }

  return (
    <AppShell
      title="Settings & Store Setup"
      subtitle="Check service status and register shops with an authenticated session."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {error && (
          <div className="lg:col-span-2">
            <ErrorBanner message={error} />
          </div>
        )}
        {notice && (
          <div className="flex items-center gap-2 rounded-lg border border-[#347A58]/35 bg-[#347A58]/10 px-4 py-3 text-xs font-medium text-[#265A41] lg:col-span-2 dark:text-[#B9D4C5]">
            <CheckCircle2 className="h-4 w-4 text-[#347A58]" />
            <span>{notice}</span>
          </div>
        )}

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-[#527464]" />
              <h2 className="font-editorial text-xl text-[#19251F] dark:text-[#F4F1E9]">
                Register New Shop
              </h2>
            </div>
            {activeShop && <Badge variant="emerald">{activeShop.name}</Badge>}
          </CardHeader>
          <CardContent>
            {signedIn ? (
              <form onSubmit={handleCreateShop} className="space-y-3 text-xs">
                <div>
                  <label className="font-medium text-[#222923] dark:text-[#D9D7CC]">
                    Shop Name
                  </label>
                  <input
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="Lakshmi Supermart"
                    required
                    className="mt-1 h-9 w-full rounded-md border border-[#D9D7CC] bg-[#FFFEFA] px-3 text-[#222923] focus:border-[#527464] focus:outline-none dark:border-[#2C3B32] dark:bg-[#121A16] dark:text-[#F4F1E9]"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#222923] dark:text-[#D9D7CC]">
                    Shop Category
                  </label>
                  <select
                    value={shopType}
                    onChange={(e) =>
                      setShopType(e.target.value as Shop["shop_type"])
                    }
                    className="mt-1 h-9 w-full rounded-md border border-[#D9D7CC] bg-[#FFFEFA] px-3 text-[#222923] focus:border-[#527464] focus:outline-none dark:border-[#2C3B32] dark:bg-[#121A16] dark:text-[#F4F1E9]"
                  >
                    <option value="kirana">Kirana Store</option>
                    <option value="grocery">Grocery Shop</option>
                    <option value="stationery">Stationery Store</option>
                    <option value="clothing">Clothing Shop</option>
                    <option value="other">Other Retail</option>
                  </select>
                </div>
                <Button type="submit" variant="emerald" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  Create Shop
                </Button>
              </form>
            ) : (
              <p className="text-xs">Shop registration requires an authenticated session.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-[#B58B64]" />
              <h2 className="font-editorial text-xl text-[#19251F] dark:text-[#F4F1E9]">
                Backend Status
              </h2>
            </div>
            <Badge variant={health?.status === "ok" ? "emerald" : "red"}>
              {health?.status === "ok" ? "FastAPI Connected" : "Offline"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {health && (
              <div className="flex flex-wrap gap-2">
                <Badge variant="neutral">API: {health.checks.api}</Badge>
                <Badge variant="emerald">DB: {health.checks.database}</Badge>
                <Badge
                  variant={
                    health.checks.adaption_ai === "configured"
                      ? "copper"
                      : "amber"
                  }
                >
                  Adaption AI: {health.checks.adaption_ai}
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
