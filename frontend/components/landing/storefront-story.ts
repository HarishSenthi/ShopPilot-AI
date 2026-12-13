export const STORE_BEATS = [
  { id: "hero", label: "Storefront", station: "ShopPilot Mini Mart", position: [11.25, 9, 14.65], target: [0, 0.8, 0], focus: 0 },
  { id: "scene-1", label: "Inventory", station: "Inventory Agent · Stockroom", position: [-5.5, 3.7, 4.8], target: [-2.9, 1.2, -1.8], focus: 0 },
  { id: "scene-2", label: "Stock signals", station: "Inventory Agent · Stock exceptions", position: [-4.7, 2.8, 2.9], target: [-2.95, 1.22, -1.95], focus: 1 },
  { id: "scene-3", label: "Demand", station: "Demand Agent · Forecast desk", position: [6.2, 4.6, 5.6], target: [2.65, 1.0, -1.8], focus: 0 },
  { id: "scene-4", label: "Forecasts", station: "Demand Agent · Demand forecast", position: [4.9, 3.65, 3.6], target: [2.9, 1.63, -1.85], focus: 1 },
  { id: "scene-5", label: "Finance", station: "Finance Agent · Cash counter", position: [7.4, 4.8, 7.7], target: [2.75, 0.85, 1.72], focus: 0 },
  { id: "scene-6", label: "Cash plan", station: "Finance Agent · Decision Lab", position: [6.35, 3.8, 5.4], target: [2.8, 1.25, 1.6], focus: 1 },
  { id: "scene-8", label: "Marketing", station: "Marketing Agent · Promotion display", position: [-6.5, 4.2, 6.1], target: [-2.8, 1.03, 1.65], focus: 1 },
  { id: "scene-7", label: "Coordination", station: "ShopPilot · All five agents", position: [9.8, 10.7, 14.9], target: [0, 0.65, 0], focus: 1 },
] as const;

export function storefrontFrame(index: number) {
  const beat = STORE_BEATS[index];
  const [x, y, z] = beat.position;
  const [lookX, lookY, lookZ] = beat.target;
  return {
    x, y, z, lookX, lookY, lookZ,
    stock: index === 2 ? beat.focus : 0,
    forecast: index === 4 ? beat.focus : 0,
    finance: index === 6 ? beat.focus : 0,
    promotion: index === 7 ? beat.focus : 0,
    traffic: index / (STORE_BEATS.length - 1),
    network: index === 8 ? 1 : 0,
  };
}

export type StorefrontFrame = ReturnType<typeof storefrontFrame>;
