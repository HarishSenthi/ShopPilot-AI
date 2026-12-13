"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export interface StageAgentTelemetry {
  id: "inventory" | "finance" | "demand" | "marketing" | "procurement";
  label: string;
  metric: string;
  color: string;
}

const DEFAULT_AGENTS: StageAgentTelemetry[] = [
  {
    id: "inventory",
    label: "Inventory",
    metric: "Milk 3/30 · Expiry 2d",
    color: "#10B981",
  },
  {
    id: "finance",
    label: "Finance",
    metric: "₹500 Reserve Safe",
    color: "#6366F1",
  },
  {
    id: "demand",
    label: "Demand",
    metric: "Milk & Rice Priority",
    color: "#F59E0B",
  },
  {
    id: "marketing",
    label: "Marketing",
    metric: "Biscuits 80/40 Promo",
    color: "#818CF8",
  },
  {
    id: "procurement",
    label: "Procurement",
    metric: "OR-Tools ≤ ₹4,500",
    color: "#34D399",
  },
];

export function ShopPilot3DStage({
  agents = DEFAULT_AGENTS,
  budgetText = "₹5,000",
  reserveText = "₹500",
  safeLimitText = "₹4,500",
  compact = false,
}: {
  agents?: StageAgentTelemetry[];
  budgetText?: string;
  reserveText?: string;
  safeLimitText?: string;
  compact?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(true);
  const [activeAgent, setActiveAgent] = useState<StageAgentTelemetry>(
    agents[0],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || (compact ? 340 : 480);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 4.6, 9.2);
    camera.lookAt(0, 0.2, 0);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.15);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(6, 10, 7);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const emeraldFill = new THREE.PointLight(0x10b981, 2.2, 16);
    emeraldFill.position.set(-4, 3, 4);
    scene.add(emeraldFill);

    const indigoFill = new THREE.PointLight(0x6366f1, 2.0, 16);
    indigoFill.position.set(4, 3.5, -3);
    scene.add(indigoFill);

    // Master Pivot Group for smooth interactive tilt
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // 1. Isometric Storefront Base Plinth
    const plinthGeo = new THREE.BoxGeometry(4.4, 0.34, 4.4);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x0b1220,
      roughness: 0.35,
      metalness: 0.45,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -1.1;
    plinth.receiveShadow = true;
    stageGroup.add(plinth);

    // Subtle Emerald Rim Ring on Plinth
    const baseRingGeo = new THREE.TorusGeometry(2.65, 0.03, 16, 80);
    const baseRingMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    });
    const baseRing = new THREE.Mesh(baseRingGeo, baseRingMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -0.88;
    stageGroup.add(baseRing);

    // 2. Stylized 3D Storefront Shelves + Counter Cubes inside Plinth
    const shelfColors = [0x10b981, 0x6366f1, 0xf59e0b, 0x38bdf8];
    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.65 + (i % 2) * 0.35, 0.55),
        new THREE.MeshStandardMaterial({
          color: shelfColors[i],
          roughness: 0.25,
          metalness: 0.25,
        }),
      );
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      box.position.set(
        Math.cos(angle) * 1.15,
        -0.55 + (i % 2) * 0.15,
        Math.sin(angle) * 1.15,
      );
      stageGroup.add(box);
    }

    // 3. Central AI Manager Core (Octahedron + Halo Rings)
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 0.65, 0);
    stageGroup.add(coreGroup);

    const coreMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.78, 0),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.45,
        roughness: 0.18,
        metalness: 0.65,
      }),
    );
    coreGroup.add(coreMesh);

    const coreWire = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      new THREE.MeshBasicMaterial({
        color: 0x6366f1,
        wireframe: true,
        transparent: true,
        opacity: 0.45,
      }),
    );
    coreGroup.add(coreWire);

    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.05, 0.02, 16, 96),
      new THREE.MeshStandardMaterial({
        color: 0x6366f1,
        emissive: 0x6366f1,
        emissiveIntensity: 0.5,
      }),
    );
    orbitRing.rotation.x = Math.PI / 2 - 0.18;
    orbitRing.position.y = 0.55;
    stageGroup.add(orbitRing);

    // 4. Five Orbiting Specialist Agent Nodes + Beam Connectors
    const nodeColors = [0x10b981, 0x6366f1, 0xf59e0b, 0x818cf8, 0x34d399];
    const agentMeshes: THREE.Mesh[] = [];
    const connectorLines: THREE.Line[] = [];

    for (let i = 0; i < 5; i++) {
      const node = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.36, 1),
        new THREE.MeshStandardMaterial({
          color: nodeColors[i],
          emissive: nodeColors[i],
          emissiveIntensity: 0.3,
          roughness: 0.25,
          metalness: 0.55,
        }),
      );
      stageGroup.add(node);
      agentMeshes.push(node);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.65, 0),
        new THREE.Vector3(0, 0.65, 0),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: nodeColors[i],
        transparent: true,
        opacity: 0.55,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      stageGroup.add(line);
      connectorLines.push(line);
    }

    // Pointer Interaction State
    let targetRotY = 0.35;
    let targetRotX = 0.08;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetRotY = nx * 0.85 + 0.35;
      targetRotX = ny * 0.35 + 0.08;
    };
    container.addEventListener("pointermove", onPointerMove);

    const onResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || (compact ? 340 : 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = prefersReduced ? 0 : clock.getElapsedTime();

      stageGroup.rotation.y += (targetRotY - stageGroup.rotation.y) * 0.06;
      stageGroup.rotation.x += (targetRotX - stageGroup.rotation.x) * 0.06;

      coreMesh.rotation.y = elapsed * 0.45;
      coreWire.rotation.y = -elapsed * 0.3;
      coreGroup.position.y = 0.65 + Math.sin(elapsed * 1.6) * 0.08;

      for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5 + elapsed * 0.22;
        const x = Math.cos(angle) * 3.05;
        const z = Math.sin(angle) * 3.05;
        const y = 0.55 + Math.sin(elapsed * 1.8 + i) * 0.22;

        agentMeshes[i].position.set(x, y, z);
        agentMeshes[i].rotation.y = elapsed * 0.8 + i;

        const positions = connectorLines[i].geometry.attributes
          .position as THREE.BufferAttribute;
        positions.setXYZ(0, 0, coreGroup.position.y, 0);
        positions.setXYZ(1, x, y, z);
        positions.needsUpdate = true;
      }

      renderer?.render(scene, camera);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      container.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      renderer?.dispose();
    };
  }, [compact]);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-[#0B1220] text-white volumetric-shadow-lg">
      {/* Subtle Ambient Radial Backlight */}
      <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -right-16 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />

      {/* Top HUD Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
          <span className="text-xs font-semibold tracking-wide text-slate-200">
            Interactive 3D AI Workforce Stage
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] tabular-nums">
          <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-slate-300">
            Budget <strong className="text-white">{budgetText}</strong>
          </span>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-amber-300">
            Reserve <strong>{reserveText}</strong>
          </span>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">
            Safe Max <strong>{safeLimitText}</strong>
          </span>
        </div>
      </div>

      {/* Three.js WebGL Canvas Container */}
      {webglReady ? (
        <div
          ref={containerRef}
          className={`relative z-10 w-full cursor-grab active:cursor-grabbing ${
            compact ? "h-[320px]" : "h-[410px] sm:h-[450px]"
          }`}
          aria-label="Interactive 3D ShopPilot Multi-Agent Workforce Scene"
        />
      ) : (
        <div className="flex h-72 items-center justify-center p-6 text-center text-xs text-slate-400">
          3D WebGL view is unavailable in this browser; telemetry cards remain
          interactive below.
        </div>
      )}

      {/* Bottom Floating 3D Agent Selector Strip */}
      <div className="relative z-10 border-t border-slate-800/80 bg-slate-950/70 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {agents.map((ag) => {
              const selected = activeAgent.id === ag.id;
              return (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => setActiveAgent(ag)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                    selected
                      ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                      : "border-slate-800 bg-slate-900/90 text-slate-400 hover:border-slate-700 hover:text-white"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: ag.color }}
                  />
                  {ag.label}
                </button>
              );
            })}
          </div>
          <div className="text-xs font-medium text-emerald-300 tabular-nums">
            {activeAgent.label} Agent: {activeAgent.metric}
          </div>
        </div>
      </div>
    </div>
  );
}
