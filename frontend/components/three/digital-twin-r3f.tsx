"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export interface DigitalTwinShelfItem {
  productId: string;
  name: string;
  currentStock: number;
  purchaseQty: number;
  risk: "high" | "medium" | "low";
}

function ShelfStack({
  item,
  x,
}: {
  item: DigitalTwinShelfItem;
  x: number;
}) {
  const buyRef = useRef<THREE.Mesh>(null);
  const baseH = Math.max(0.2, Math.min(2.2, item.currentStock * 0.035));
  const addH = Math.max(0.02, Math.min(2.0, item.purchaseQty * 0.05));
  const riskColor =
    item.risk === "high"
      ? "#B6504C"
      : item.risk === "medium"
        ? "#A87835"
        : "#527464";

  useFrame(() => {
    if (buyRef.current) {
      buyRef.current.scale.y = THREE.MathUtils.lerp(
        buyRef.current.scale.y,
        1,
        0.1,
      );
    }
  });

  return (
    <group position={[x, 0, 0]}>
      {/* Current Stock Crate */}
      <RoundedBox
        args={[0.9, baseH, 0.9]}
        radius={0.04}
        position={[0, baseH / 2, 0]}
      >
        <meshStandardMaterial color="#34443B" roughness={0.65} />
      </RoundedBox>

      {/* Simulated Purchase Top-Up Crate */}
      {item.purchaseQty > 0 && (
        <mesh ref={buyRef} position={[0, baseH + addH / 2 + 0.04, 0]}>
          <boxGeometry args={[0.82, addH, 0.82]} />
          <meshStandardMaterial color="#B58B64" roughness={0.42} />
        </mesh>
      )}

      {/* Stock Risk Marker */}
      <mesh position={[0, -0.15, 0.55]}>
        <sphereGeometry args={[0.075, 10, 10]} />
        <meshBasicMaterial color={riskColor} />
      </mesh>

      <Html position={[0, baseH + addH + 0.35, 0]} center distanceFactor={8}>
        <div className="whitespace-nowrap rounded border border-[#2C3B32] bg-[#19251F]/95 px-2 py-0.5 text-[10px] font-medium text-[#F4F1E9] shadow">
          {item.name}: {item.currentStock}
          {item.purchaseQty > 0 ? ` +${item.purchaseQty}` : ""}
        </div>
      </Html>
    </group>
  );
}

export function DigitalTwinR3F({
  items,
}: {
  items: DigitalTwinShelfItem[];
}) {
  const visible = items.slice(0, 5);
  const spacing = 1.45;
  const startX = -((visible.length - 1) * spacing) / 2;

  return (
    <div className="relative h-64 w-full overflow-hidden rounded-lg border border-[#2C3B32] bg-[#19251F]">
      <div className="pointer-events-none absolute left-4 top-3 z-10 rounded border border-[#2C3B32] bg-[#121A16]/85 px-2.5 py-0.5 text-[10px] font-medium text-[#D9D7CC]">
        Store Digital Twin (Olive = Current Stock · Copper = Simulated Order)
      </div>
      <Canvas camera={{ position: [0, 3.1, 6.2], fov: 40 }} dpr={[1, 1.5]}>
        <color attach="background" args={["#19251F"]} />
        <ambientLight intensity={1.15} color="#F4F1E9" />
        <directionalLight position={[5, 8, 5]} intensity={1.4} color="#FFF7E8" />
        <RoundedBox
          args={[Math.max(4.5, visible.length * 1.55), 0.2, 2.2]}
          radius={0.04}
          position={[0, -0.1, 0]}
        >
          <meshStandardMaterial color="#222D26" roughness={0.75} />
        </RoundedBox>
        {visible.map((item, idx) => (
          <ShelfStack
            key={item.productId}
            item={item}
            x={startX + idx * spacing}
          />
        ))}
        <OrbitControls
          enablePan={false}
          minDistance={4}
          maxDistance={10}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>
    </div>
  );
}
