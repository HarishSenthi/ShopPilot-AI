"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Line, OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export type NetworkNodeId =
  | "central_manager"
  | "inventory"
  | "finance"
  | "demand"
  | "marketing"
  | "procurement";

export interface NetworkNodeMeta {
  id: NetworkNodeId;
  label: string;
  status: string;
  metric: string;
  color: string;
  pos: [number, number, number];
}

type NodeLabel = Pick<NetworkNodeMeta, "id" | "label" | "pos">;

function AgentNetworkScene({
  nodes,
  labels,
  labelButtons,
  selectedId,
  onSelect,
}: {
  nodes: NetworkNodeMeta[];
  labels: NodeLabel[];
  labelButtons: ReadonlyMap<NetworkNodeId, HTMLButtonElement>;
  selectedId: NetworkNodeId;
  onSelect: (id: NetworkNodeId) => void;
}) {
  const coreRef = useRef<THREE.Mesh>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const projected = useRef(new THREE.Vector3());
  const specialists = nodes.filter((n) => n.id !== "central_manager");

  useFrame(({ clock, camera, size }) => {
    const t = clock.getElapsedTime();
    if (coreRef.current) {
      coreRef.current.rotation.y = t * 0.35;
    }
    specialists.forEach((sp, i) => {
      const m = pulseRefs.current[i];
      if (!m) return;
      const frac = (t * 0.4 + i * 0.2) % 1;
      m.position.set(
        THREE.MathUtils.lerp(sp.pos[0], 0, frac),
        THREE.MathUtils.lerp(sp.pos[1], 0.35, frac),
        THREE.MathUtils.lerp(sp.pos[2], 0, frac),
      );
    });
    for (const { id, pos } of labels) {
      const button = labelButtons.get(id);
      if (!button) continue;
      const point = projected.current.set(...pos).project(camera);
      const visible = Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && Math.abs(point.z) <= 1;
      button.style.visibility = visible ? "visible" : "hidden";
      if (visible) {
        button.style.left = `${(point.x + 1) * size.width / 2}px`;
        button.style.top = `${(1 - point.y) * size.height / 2}px`;
      }
    }
  });

  return (
    <>
      <ambientLight intensity={1.1} color="#F4F1E9" />
      <directionalLight position={[5, 9, 6]} intensity={1.55} color="#FFF7E8" />
      <pointLight position={[-4, 4, 4]} intensity={1.2} color="#527464" />
      <pointLight position={[4, 4, -4]} intensity={1.1} color="#B58B64" />

      {/* Ground Base Datum Ring */}
      <mesh position={[0, -1.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.15, 3.2, 64]} />
        <meshBasicMaterial color="#D9D7CC" transparent opacity={0.28} />
      </mesh>
      <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.2, 0.015, 12, 80]} />
        <meshStandardMaterial color="#527464" roughness={0.45} />
      </mesh>

      {/* Central AI Manager Node */}
      <group
        position={[0, 0.35, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect("central_manager");
        }}
      >
        <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.15}>
          <mesh ref={coreRef} scale={selectedId === "central_manager" ? 1.15 : 1}>
            <octahedronGeometry args={[0.64, 0]} />
            <meshStandardMaterial
              color="#B58B64"
              emissive="#B58B64"
              emissiveIntensity={selectedId === "central_manager" ? 0.32 : 0.14}
              metalness={0.45}
              roughness={0.28}
            />
          </mesh>
        </Float>
      </group>

      {/* 5 Specialist Nodes */}
      {specialists.map((sp, i) => {
        const active = selectedId === sp.id;
        return (
          <group key={sp.id}>
            <group
              position={sp.pos}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(sp.id);
              }}
            >
              <RoundedBox args={[0.6, 0.6, 0.6]} radius={0.1} scale={active ? 1.16 : 1}>
                <meshStandardMaterial
                  color={sp.color}
                  emissive={sp.color}
                  emissiveIntensity={active ? 0.25 : 0.08}
                  metalness={0.28}
                  roughness={0.4}
                />
              </RoundedBox>
            </group>

            <Line
              points={[sp.pos, [0, 0.35, 0]]}
              color={active ? "#B58B64" : "#527464"}
              lineWidth={active ? 2.0 : 1.1}
              transparent
              opacity={active ? 0.85 : 0.4}
            />
            <mesh
              ref={(el) => {
                pulseRefs.current[i] = el;
              }}
            >
              <sphereGeometry args={[0.065, 10, 10]} />
              <meshBasicMaterial color="#F4F1E9" />
            </mesh>
          </group>
        );
      })}

      <OrbitControls
        enablePan={false}
        minDistance={5}
        maxDistance={13}
        maxPolarAngle={Math.PI / 2}
      />
    </>
  );
}

export function AgentNetworkR3F({
  nodes,
  selectedId,
  onSelect,
}: {
  nodes: NetworkNodeMeta[];
  selectedId: NetworkNodeId;
  onSelect: (id: NetworkNodeId) => void;
}) {
  const labelButtons = useRef(new Map<NetworkNodeId, HTMLButtonElement>());
  const labels: NodeLabel[] = [{
    id: "central_manager",
    label: nodes.find((node) => node.id === "central_manager")?.label ?? "Central AI Manager",
    pos: [0, 1.37, 0],
  }];
  for (const { id, label, pos: [x, y, z] } of nodes) {
    if (id !== "central_manager") labels.push({ id, label, pos: [x, y + 0.76, z] });
  }
  return (
    <div className="relative h-[380px] w-full overflow-hidden rounded-lg border border-[#2C3B32] bg-[#19251F] sm:h-[420px]">
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2">
        <span className="rounded border border-[#B58B64]/40 bg-[#19251F]/90 px-2.5 py-1 text-[11px] font-medium text-[#E4C5A6]">
          Interactive Coordination Graph
        </span>
        <span className="rounded border border-[#2C3B32] bg-[#121A16]/85 px-2.5 py-1 text-[11px] text-[#A6B2A9]">
          Drag to orbit · Click any node to inspect
        </span>
      </div>
      <Canvas camera={{ position: [0, 3.6, 8.2], fov: 42 }} dpr={[1, 1.75]}>
        <color attach="background" args={["#19251F"]} />
        <AgentNetworkScene
          nodes={nodes}
          labels={labels}
          labelButtons={labelButtons.current}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      </Canvas>
      <div className="pointer-events-none absolute inset-0">
        {labels.map(({ id, label }) => (
          <button
            key={id}
            ref={(button) => {
              if (button) labelButtons.current.set(id, button);
              else labelButtons.current.delete(id);
            }}
            type="button"
            aria-pressed={selectedId === id}
            onClick={() => onSelect(id)}
            className={`pointer-events-auto invisible absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border px-2.5 py-1 text-[10px] font-medium shadow transition-colors ${
              selectedId === id
                ? id === "central_manager"
                  ? "border-[#B58B64] bg-[#B58B64] text-[#FFFEFA]"
                  : "border-[#F4F1E9] bg-[#F4F1E9] text-[#19251F]"
                : "border-[#2C3B32] bg-[#19251F]/95 text-[#D9D7CC] hover:border-[#527464]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
