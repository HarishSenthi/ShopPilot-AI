type XYZ = [number, number, number];
type Piece = { at: XYZ; size: XYZ; material: MaterialName; shape: "box" | "round" };

export const STORE_MATERIALS = {
  pine: { color: "#233d30", roughness: 0.64 },
  emerald: { color: "#416b53", roughness: 0.48 },
  dark: { color: "#17251f", roughness: 0.69 },
  cream: { color: "#e3d5b6", roughness: 0.79 },
  plaster: { color: "#c3b799", roughness: 0.88 },
  grout: { color: "#a29375", roughness: 0.93 },
  tile: { color: "#cdbd98", roughness: 0.81 },
  paleTile: { color: "#dccca8", roughness: 0.78 },
  gold: { color: "#b5834e", roughness: 0.37, metalness: 0.27 },
  oak: { color: "#aa7951", roughness: 0.71 },
  walnut: { color: "#745035", roughness: 0.68 },
  wheat: { color: "#cba360", roughness: 0.72 },
  milk: { color: "#f0e5c9", roughness: 0.63 },
  sage: { color: "#91a87f", roughness: 0.71 },
  coral: { color: "#ac5b48", roughness: 0.71 },
  rust: { color: "#98593f", roughness: 0.71 },
  glass: { color: "#497265", roughness: 0.24, metalness: 0.28 },
  screen: { color: "#3e775e", emissive: "#22543d", emissiveIntensity: 0.7, roughness: 0.42 },
  metal: { color: "#a7afa6", roughness: 0.39, metalness: 0.55 },
  paper: { color: "#fff3d0", roughness: 0.9 },
  lime: { color: "#869a4d", roughness: 0.72 },
} as const;

type MaterialName = keyof typeof STORE_MATERIALS;

export function buildModel(compact: boolean) {
  const pieces: Piece[] = [];
  const box = (at: XYZ, size: XYZ, material: MaterialName) => pieces.push({ at, size, material, shape: "box" });
  const round = (at: XYZ, size: XYZ, material: MaterialName) => pieces.push({ at, size, material, shape: "round" });

  // The open-front cross section keeps every station visible from one shared camera.
  box([0, -0.34, 0], [10.8, 0.5, 7.6], "pine");
  box([0, -0.12, 0], [10.68, 0.12, 7.48], "gold");
  box([0, -0.04, 0], [10.53, 0.12, 7.3], "grout");
  const columns = compact ? 6 : 10;
  const rows = compact ? 4 : 7;
  for (let x = 0; x < columns; x++) {
    for (let z = 0; z < rows; z++) {
      box([(x + 0.5) * 10.45 / columns - 5.225, 0.026, (z + 0.5) * 7.23 / rows - 3.615],
        [10.45 / columns - 0.035, 0.026, 7.23 / rows - 0.035], (x + z) % 2 ? "tile" : "paleTile");
    }
  }
  box([0, 1.51, -3.56], [10.55, 3.02, 0.24], "plaster");
  box([0, 0.56, -3.406], [10.5, 1.02, 0.07], "pine");
  box([0, 1.11, -3.354], [10.52, 0.11, 0.1], "gold");
  box([0, 3.03, -3.48], [10.75, 0.2, 0.41], "pine");
  box([0, 3.2, -2.98], [10.7, 0.18, 1.32], "pine");
  for (const x of [-5.14, -1.77, 1.76, 5.15]) {
    box([x, 1.58, -3.33], [0.11, 3, 0.18], "pine");
  }
  for (const x of [-5.05, 5.05]) {
    box([x, 0.33, -0.25], [0.18, 0.65, 6.3], "pine");
    box([x, 0.69, -0.25], [0.25, 0.08, 6.35], "gold");
    box([x, 1.34, -3.12], [0.17, 2.65, 0.24], "pine");
  }
  // Striped shop canopy and framed sign.
  for (let strip = 0; strip < 13; strip++) {
    box([-4.95 + 0.825 * strip, 2.96, -2.35], [0.816, 0.14, 0.7], strip % 2 ? "cream" : "emerald");
    box([-4.95 + 0.825 * strip, 2.83, -2.025], [0.816, 0.18, 0.13], strip % 2 ? "cream" : "emerald");
  }
  box([0, 3.27, -1.99], [4.42, 0.71, 0.13], "gold");
  box([0, 3.27, -1.9], [4.34, 0.63, 0.11], "pine");

  // Inventory gondola and a glass-fronted milk cooler.
  for (const x of [-4.27, -1.88]) box([x, 1.14, -1.99], [0.11, 2.28, 0.82], "pine");
  box([-3.07, 1.14, -2.382], [2.38, 2.25, 0.09], "dark");
  for (const y of [0.26, 0.79, 1.32, 1.85, 2.25]) {
    box([-3.07, y, -2], [2.38, 0.09, 0.79], "oak");
    box([-3.07, y, -1.58], [2.4, 0.05, 0.04], "gold");
  }
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < (compact ? 5 : 8); i++) {
      if (row === 2 && i > 1) continue;
      const x = -4.05 + i * (compact ? 0.435 : 0.26);
      const y = 0.46 + row * 0.53;
      const style = row === 0 ? "wheat" : row === 1 ? (i % 2 ? "coral" : "sage") : "milk";
      box([x, y, -1.89], [0.22, 0.31, 0.29], style);
      box([x, y - 0.025, -1.736], [0.16, 0.075, 0.02], row === 2 ? "sage" : "cream");
    }
  }
  box([-1.1, 0.91, -2.28], [1.15, 1.82, 0.88], "pine");
  box([-1.1, 1, -1.814], [0.94, 1.45, 0.04], "glass");
  box([-0.75, 1.12, -1.762], [0.04, 0.39, 0.065], "metal");
  box([-1.1, 0.31, -1.781], [0.87, 0.07, 0.065], "gold");

  // Demand counter, forecast monitor and tiered sample display.
  box([2.8, 0.46, -1.93], [2.6, 0.91, 1.12], "pine");
  box([2.8, 0.98, -1.93], [2.71, 0.17, 1.22], "oak");
  box([2.8, 1.77, -2.075], [2.18, 1.24, 0.17], "dark");
  box([2.8, 1.77, -1.98], [2, 1.04, 0.04], "screen");
  for (const y of [1.34, 1.56, 1.78, 2.0]) box([2.8, y, -1.948], [1.76, 0.012, 0.015], "sage");
  for (let i = 0; i < 5; i++) {
    box([3.01 + i * 0.22, 1.1, -1.51], [0.16, 0.13, 0.18], i % 2 ? "sage" : "wheat");
  }

  // Cash counter, receipt printer, till display and paper ledger.
  box([2.86, 0.49, 1.86], [2.75, 0.93, 1.26], "pine");
  box([2.86, 1.035, 1.86], [2.85, 0.15, 1.36], "cream");
  for (let i = 0; i < 11; i++) box([1.61 + i * 0.24, 0.47, 2.502], [0.075, 0.82, 0.039], "emerald");
  box([2.11, 1.18, 1.82], [0.86, 0.22, 0.59], "dark");
  box([2.11, 1.47, 1.64], [0.6, 0.36, 0.11], "dark");
  box([2.11, 1.48, 1.71], [0.49, 0.25, 0.025], "screen");
  box([2.25, 1.3, 2.025], [0.31, 0.025, 0.27], "paper");
  box([3.72, 1.135, 1.95], [0.59, 0.05, 0.57], "paper");
  for (let i = 0; i < 4; i++) box([3.72, 1.165, 1.76 + 0.11 * i], [0.46, 0.008, 0.023], "oak");

  // Low market display with timber crates, bottled goods and a clip-on promo sign.
  box([-2.85, 0.33, 1.69], [2.76, 0.61, 1.38], "pine");
  box([-2.85, 0.69, 1.69], [2.86, 0.13, 1.48], "oak");
  for (const [column, cx] of [-3.7, -2.84, -1.98].entries()) {
    box([cx, 0.8, 1.71], [0.78, 0.08, 0.91], "walnut");
    for (const z of [1.245, 2.16]) box([cx, 0.88, z], [0.8, 0.18, 0.06], "oak");
    for (const x of [cx - 0.4, cx + 0.4]) box([x, 0.88, 1.705], [0.064, 0.18, 0.91], "oak");
    for (let i = 0; i < (compact ? 6 : 9); i++) {
      const x = cx - 0.24 + (i % 3) * 0.24;
      const z = 1.42 + Math.floor(i / 3) * 0.255;
      if (column === 0) {
        round([x, 0.99, z], [0.16, 0.29, 0.16], i % 2 ? "sage" : "glass");
        round([x, 1.16, z], [0.1, 0.063, 0.1], "gold");
      } else {
        box([x, 0.94, z], [0.17, 0.21, 0.18], column === 1 ? "wheat" : "coral");
        box([x, 1.05, z], [0.155, 0.027, 0.16], "cream");
      }
    }
  }
  box([-2.86, 1.01, 2.35], [0.08, 0.52, 0.06], "metal");

  // Central order desk and receiving stack for Procurement.
  round([0.03, 0.025, 0.15], [1.75, 0.055, 1.75], "emerald");
  box([0.03, 0.43, 0.15], [0.82, 0.82, 0.74], "pine");
  box([0.03, 0.89, 0.15], [1.06, 0.14, 0.89], "oak");
  box([0, 0.995, 0.15], [0.64, 0.065, 0.49], "paper");
  for (let i = 0; i < 3; i++) box([0, 1.033, 0.03 + i * 0.11], [0.43, 0.009, 0.027], "sage");
  for (let i = 0; i < 4; i++) {
    const x = -0.25 + (i % 2) * 0.47;
    const y = 0.24 + Math.floor(i / 2) * 0.42;
    box([x, y, -2.71], [0.42, 0.39, 0.47], "wheat");
    box([x, y + 0.04, -2.459], [0.17, 0.13, 0.021], "paper");
  }

  return pieces;
}
