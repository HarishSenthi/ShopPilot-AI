"use client";

import { useEffect, useState } from "react";
import { Server, Store } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { useShop } from "@/components/providers/shop-provider";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/primitives";
import { shopPilotApi } from "@/lib/api";
import type { HealthResponse } from "@/types/api";

export default function SettingsPage() {
  const { activeShop } = useShop();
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
      subtitle="Check service status and view your active shop."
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
            <p className="text-xs">Shop registration is unavailable in this workspace.</p>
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
