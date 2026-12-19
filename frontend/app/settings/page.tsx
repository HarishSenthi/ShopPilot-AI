"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Server, Store } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { useShop } from "@/components/providers/shop-provider";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/primitives";
import { shopPilotApi } from "@/lib/api";
import type { HealthResponse, Shop } from "@/types/api";

export default function SettingsPage() {
  const { activeShop, shops, loading, refreshWorkspace, setActiveShopId } = useShop();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Shop["shop_type"]>("kirana");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [createdName, setCreatedName] = useState("");
  const [removedName, setRemovedName] = useState("");

  async function addShop(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || pending || !name.trim()) return;
    setPending(true);
    setError("");
    setCreatedName("");
    setRemovedName("");
    try {
      const shop = await shopPilotApi.createDemoShop(name.trim(), category);
      setActiveShopId(shop.id);
      setCreatedName(shop.name);
      setName("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to create the shop.");
    } finally {
      setPending(false);
    }
  }
  async function removeShop(shop: Shop) {
    if (pending || !window.confirm("Remove " + shop.name + " from this workspace? Its records will be archived.")) return;
    setPending(true);
    setError("");
    setCreatedName("");
    setRemovedName("");
    try {
      await shopPilotApi.archiveDemoShop(shop.id);
      await refreshWorkspace();
      setRemovedName(shop.name);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to remove the shop.");
    } finally {
      setPending(false);
    }
  }
  const [health, setHealth] = useState<HealthResponse | null>(null);
  useEffect(() => {
    void shopPilotApi
      .getHealth()
      .then(setHealth)
      .catch(() => {});
  }, []);

  return (
    <AppShell
      title="Settings & Store Setup"
      subtitle="Manage fictional shops and check service status."
    >
      <div className="grid gap-6 lg:grid-cols-2">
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
            <form className="space-y-3 text-sm" onSubmit={addShop}>
              <label className="block">
                Shop name
                <input required maxLength={160} value={name} onChange={(event) => setName(event.target.value)}
                  className="mt-1 block w-full rounded-md border border-current/20 bg-transparent px-3 py-2" />
              </label>
              <label className="block">
                Category
                <select value={category} onChange={(event) => setCategory(event.target.value as Shop["shop_type"])}
                  className="mt-1 block w-full rounded-md border border-current/20 bg-transparent px-3 py-2">
                  <option value="kirana">Kirana store</option>
                  <option value="grocery">Grocery</option>
                  <option value="stationery">Stationery</option>
                  <option value="clothing">Clothing</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <Button type="submit" disabled={loading || pending || !name.trim()}>
                {pending ? "Adding shop…" : "Add shop"}
              </Button>
              {createdName && <p role="status">{createdName} was added. Open Overview to see its dashboard.</p>}
              {error && <p role="alert">{error}</p>}
            </form>
            <div className="mt-5 space-y-2 border-t border-current/15 pt-4 text-sm">
              <h3 className="font-semibold">Your shops</h3>
              {shops.length === 0 && !loading && <p>No shops in this workspace.</p>}
              <ul className="space-y-2">
                {shops.map((shop) => (
                  <li key={shop.id} className="flex items-center justify-between gap-3">
                    <span>{shop.name}</span>
                    <Button type="button" variant="secondary" size="sm"
                      aria-label={"Remove " + shop.name} disabled={pending || loading}
                      onClick={() => void removeShop(shop)}>
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
              {removedName && <p role="status">{removedName} was archived.</p>}
            </div>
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
