"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, Html, Line, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export interface TwinMetrics {
  budget: number;
  reserve: number;
  safeLimit: number;
  riceTarget: number;
  milkTarget: number;
  oilTarget: number;
  isLiveBackend: boolean;
}

/* Cohesive Olive Atelier agent palette: sage, brushed copper, muted slate-teal */
const AGENT_NODES = [
  {
    id: "inventory",
    label: "Inventory Agent",
    short: "Stock & Expiry",
    color: "#527464",
    pos: [-3.1, 2.2, 1.4] as [number, number, number],
  },
  {
    id: "demand",
    label: "Demand Agent",
    short: "Velocity Rank",
    color: "#567C8B",
    pos: [-2.4, 2.6, -2.3] as [number, number, number],
  },
  {
    id: "procurement",
    label: "Procurement Agent",
    short: "Supplier Packs",
    color: "#6C8B7C",
    pos: [2.5, 2.5, -2.2] as [number, number, number],
  },
  {
    id: "finance",
    label: "Finance Agent",
    short: "₹500 Reserve",
    color: "#B58B64",
    pos: [3.2, 2.1, 1.5] as [number, number, number],
  },
  {
    id: "marketing",
    label: "Marketing Agent",
    short: "Promo Bundles",
    color: "#A87835",
    pos: [0, 3.0, 2.8] as [number, number, number],
  },
];

const COLLAB_EDGES: Array<[number, number, string]> = [
  [0, 1, "#527464"],
  [1, 2, "#6C8B7C"],
  [2, 3, "#B58B64"],
  [3, 4, "#A87835"],
];

interface CameraKeyframe {
  pos: THREE.Vector3;
  look: THREE.Vector3;
}

const KEYFRAMES: CameraKeyframe[] = [
  { pos: new THREE.Vector3(6.8, 4.8, 7.6), look: new THREE.Vector3(0, 0.4, 0) },
  { pos: new THREE.Vector3(-5.6, 4.2, 7.2), look: new THREE.Vector3(0, 0.5, 0) },
  { pos: new THREE.Vector3(0.4, 1.65, 3.15), look: new THREE.Vector3(-0.2, 0.9, -1.6) },
  { pos: new THREE.Vector3(0.2, 5.2, 7.8), look: new THREE.Vector3(0, 2.3, 0) },
  { pos: new THREE.Vector3(-5.8, 4.9, 5.8), look: new THREE.Vector3(0, 2.3, 0) },
  { pos: new THREE.Vector3(5.6, 3.2, 6.2), look: new THREE.Vector3(4.3, 1.1, 0) },
  { pos: new THREE.Vector3(-4.8, 4.6, 6.4), look: new THREE.Vector3(0, 0.7, 0) },
  { pos: new THREE.Vector3(7.4, 5.4, 8.6), look: new THREE.Vector3(0, 1.2, 0) },
];

function sampleCamera(t: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (KEYFRAMES.length - 1);
  const idx = Math.min(KEYFRAMES.length - 2, Math.floor(scaled));
  const local = scaled - idx;
  const smooth = local * local * (3 - 2 * local);
  outPos.lerpVectors(KEYFRAMES[idx].pos, KEYFRAMES[idx + 1].pos, smooth);
  outLook.lerpVectors(KEYFRAMES[idx].look, KEYFRAMES[idx + 1].look, smooth);
}

function KiranaStoreModel({
  scrollRef,
  twin,
  reducedMotion,
}: {
  scrollRef: MutableRefObject<number>;
  twin: TwinMetrics;
  reducedMotion: boolean;
}) {
  const shopGroupRef = useRef<THREE.Group>(null);
  const networkGroupRef = useRef<THREE.Group>(null);
  const warRoomGroupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const proposedCratesRef = useRef<THREE.Group>(null);
  const safeCratesRef = useRef<THREE.Group>(null);
  const riceBarRef = useRef<THREE.Mesh>(null);
  const milkBarRef = useRef<THREE.Mesh>(null);

  const { camera, pointer } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const currentLook = useMemo(() => new THREE.Vector3(0, 0.5, 0), []);

  useFrame((state) => {
    const p = scrollRef.current;
    const elapsed = reducedMotion ? 0 : state.clock.getElapsedTime();

    sampleCamera(p, targetPos, targetLook);
    const px = reducedMotion ? 0 : pointer.x * 0.35;
    const py = reducedMotion ? 0 : pointer.y * 0.2;
    targetPos.x += px;
    targetPos.y += py;

    camera.position.lerp(targetPos, 0.08);
    currentLook.lerp(targetLook, 0.08);
    camera.lookAt(currentLook);

    if (coreRef.current) {
      coreRef.current.rotation.y = elapsed * 0.35;
      coreRef.current.position.y = 2.45 + Math.sin(elapsed * 1.1) * 0.06;
    }

    if (networkGroupRef.current) {
      const showNetwork = p >= 0.36 || p <= 0.14;
      networkGroupRef.current.visible = showNetwork || p >= 0.85;
      const scaleTarget = p >= 0.36 && p <= 0.82 ? 1 : p >= 0.85 ? 0.92 : 0.72;
      networkGroupRef.current.scale.lerp(
        new THREE.Vector3(scaleTarget, scaleTarget, scaleTarget),
        0.08,
      );
    }

    COLLAB_EDGES.forEach(([fromIdx, toIdx], i) => {
      const mesh = pulseRefs.current[i];
      if (!mesh) return;
      const from = AGENT_NODES[fromIdx].pos;
      const to = AGENT_NODES[toIdx].pos;
      const t = (elapsed * 0.45 + i * 0.25) % 1;
      mesh.position.set(
        THREE.MathUtils.lerp(from[0], to[0], t),
        THREE.MathUtils.lerp(from[1], to[1], t) + Math.sin(t * Math.PI) * 0.24,
        THREE.MathUtils.lerp(from[2], to[2], t),
      );
    });

    if (proposedCratesRef.current && safeCratesRef.current) {
      const conflictResolved = p > 0.75 ? 1 : 0;
      const proposedScale = THREE.MathUtils.lerp(
        proposedCratesRef.current.scale.y,
        conflictResolved ? 0.38 : 1.0,
        0.08,
      );
      proposedCratesRef.current.scale.y = proposedScale;

      const safeScale = THREE.MathUtils.lerp(
        safeCratesRef.current.scale.y,
        conflictResolved ? 1.0 : 0.65,
        0.08,
      );
      safeCratesRef.current.scale.y = safeScale;
    }

    const ratio = Math.max(0.4, Math.min(1.6, twin.safeLimit / 4500));
    if (riceBarRef.current) {
      riceBarRef.current.scale.y = THREE.MathUtils.lerp(
        riceBarRef.current.scale.y,
        0.3 + ratio * 0.7,
        0.1,
      );
    }
    if (milkBarRef.current) {
      milkBarRef.current.scale.y = THREE.MathUtils.lerp(
        milkBarRef.current.scale.y,
        0.25 + ratio * 0.75,
        0.1,
      );
    }
  });

  const p = scrollRef.current;
  const showShelfCallouts = p >= 0.2 && p <= 0.4;
  const showAgentLabels = p >= 0.38 && p <= 0.7;

  return (
    <>
      {/* Warm Architectural Lighting */}
      <ambientLight intensity={1.05} color="#F4F1E9" />
      <directionalLight
        position={[7, 11, 8]}
        intensity={1.75}
        color="#FFF7E8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-4.5, 4.5, 4.5]} intensity={1.3} color="#B58B64" />
      <pointLight position={[4.5, 4.2, -3.5]} intensity={1.1} color="#D9D7CC" />
      <pointLight position={[0, 3.6, 2.5]} intensity={0.85} color="#527464" />

      {/* Storefront Architectural Diorama */}
      <group ref={shopGroupRef} position={[0, -0.35, 0]}>
        {/* Matte Stone Floor Plinth */}
        <RoundedBox
          args={[5.6, 0.32, 4.8]}
          radius={0.08}
          position={[0, -0.16, 0]}
          receiveShadow
        >
          <meshStandardMaterial
            color="#222D26"
            roughness={0.75}
            metalness={0.12}
          />
        </RoundedBox>

        {/* Restrained Copper Perimeter Datum Ring */}
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.96, 3.0, 64]} />
          <meshBasicMaterial color="#B58B64" transparent opacity={0.45} />
        </mesh>

        {/* Back & Side Architectural Walls */}
        <RoundedBox
          args={[5.2, 2.35, 0.16]}
          radius={0.03}
          position={[0, 1.18, -2.2]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#2C3B32" roughness={0.78} />
        </RoundedBox>
        <RoundedBox
          args={[0.16, 2.35, 4.4]}
          radius={0.03}
          position={[-2.52, 1.18, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#26342C" roughness={0.78} />
        </RoundedBox>

        {/* Kirana Storefront Awning Canopy (Sage + Copper Fascia) */}
        <group position={[0, 2.38, 2.0]}>
          <RoundedBox args={[5.4, 0.2, 0.95]} radius={0.04} rotation={[0.22, 0, 0]}>
            <meshStandardMaterial color="#527464" roughness={0.55} />
          </RoundedBox>
          <RoundedBox
            args={[3.1, 0.38, 0.12]}
            radius={0.04}
            position={[0, 0.35, -0.2]}
          >
            <meshStandardMaterial
              color="#B58B64"
              roughness={0.38}
              metalness={0.35}
            />
          </RoundedBox>
        </group>

        {/* Shelf A1: Rice (Low Stock - 5 units) */}
        <group position={[-1.55, 0, -1.65]}>
          <RoundedBox args={[1.25, 1.85, 0.55]} radius={0.03} position={[0, 0.92, 0]}>
            <meshStandardMaterial color="#34443B" roughness={0.68} />
          </RoundedBox>
          <RoundedBox args={[0.42, 0.28, 0.38]} radius={0.05} position={[-0.25, 0.58, 0.1]}>
            <meshStandardMaterial color="#A87835" roughness={0.5} />
          </RoundedBox>
          <RoundedBox args={[0.42, 0.28, 0.38]} radius={0.05} position={[0.25, 0.58, 0.1]}>
            <meshStandardMaterial color="#F4F1E9" roughness={0.65} />
          </RoundedBox>
          <mesh ref={riceBarRef} position={[0, 1.38, 0.1]}>
            <boxGeometry args={[0.26, 0.55, 0.26]} />
            <meshStandardMaterial color="#D9D7CC" roughness={0.45} />
          </mesh>
          {showShelfCallouts && (
            <Html position={[0, 2.05, 0]} center distanceFactor={8}>
              <div className="whitespace-nowrap rounded-md border border-[#B58B64]/60 bg-[#19251F]/95 px-2.5 py-1 text-[11px] font-medium text-[#F4F1E9] shadow">
                Rice — 5 units remaining
              </div>
            </Html>
          )}
        </group>

        {/* Shelf B2: Milk Chiller (Critical 3 units + Expiry) */}
        <group position={[0, 0, -1.65]}>
          <RoundedBox args={[1.3, 1.9, 0.58]} radius={0.04} position={[0, 0.95, 0]}>
            <meshStandardMaterial
              color="#222D26"
              roughness={0.45}
              metalness={0.25}
            />
          </RoundedBox>
          <mesh position={[0, 1.0, 0.3]}>
            <planeGeometry args={[1.1, 1.55]} />
            <meshStandardMaterial
              color="#D9D7CC"
              transparent
              opacity={0.18}
              roughness={0.2}
            />
          </mesh>
          <mesh ref={milkBarRef} position={[0, 0.65, 0.05]}>
            <boxGeometry args={[0.35, 0.55, 0.3]} />
            <meshStandardMaterial color="#B6504C" roughness={0.45} />
          </mesh>
          {showShelfCallouts && (
            <Html position={[0, 2.1, 0]} center distanceFactor={8}>
              <div className="whitespace-nowrap rounded-md border border-[#B6504C]/70 bg-[#19251F]/95 px-2.5 py-1 text-[11px] font-medium text-[#F4F1E9] shadow">
                Milk — 3 units remaining
              </div>
            </Html>
          )}
        </group>

        {/* Shelf C4: Biscuits (Excess / Overstock) */}
        <group position={[1.55, 0, -1.65]}>
          <RoundedBox args={[1.25, 1.85, 0.55]} radius={0.03} position={[0, 0.92, 0]}>
            <meshStandardMaterial color="#34443B" roughness={0.68} />
          </RoundedBox>
          {[-0.3, 0, 0.3].map((x, idx) => (
            <group key={idx} position={[x, 0.55, 0.08]}>
              <RoundedBox args={[0.24, 0.32, 0.32]} radius={0.03} position={[0, 0, 0]}>
                <meshStandardMaterial color="#D9D7CC" roughness={0.65} />
              </RoundedBox>
              <RoundedBox args={[0.24, 0.32, 0.32]} radius={0.03} position={[0, 0.45, 0]}>
                <meshStandardMaterial color="#B58B64" roughness={0.55} />
              </RoundedBox>
              <RoundedBox args={[0.24, 0.32, 0.32]} radius={0.03} position={[0, 0.9, 0]}>
                <meshStandardMaterial color="#D9D7CC" roughness={0.65} />
              </RoundedBox>
            </group>
          ))}
          {showShelfCallouts && (
            <Html position={[0, 2.05, 0]} center distanceFactor={8}>
              <div className="whitespace-nowrap rounded-md border border-[#527464]/70 bg-[#19251F]/95 px-2.5 py-1 text-[11px] font-medium text-[#F4F1E9] shadow">
                Biscuits — Excess stock (80/40)
              </div>
            </Html>
          )}
        </group>

        {/* Checkout Counter + POS Ledger Display */}
        <group position={[1.15, 0, 1.15]}>
          <RoundedBox args={[1.9, 0.85, 0.8]} radius={0.04} position={[0, 0.42, 0]} castShadow>
            <meshStandardMaterial color="#2C3B32" roughness={0.55} />
          </RoundedBox>
          <RoundedBox
            args={[0.48, 0.34, 0.08]}
            radius={0.02}
            position={[-0.35, 1.04, 0]}
            rotation={[-0.25, 0, 0]}
          >
            <meshStandardMaterial
              color="#F4F1E9"
              emissive="#527464"
              emissiveIntensity={0.22}
              roughness={0.3}
            />
          </RoundedBox>
        </group>

        {/* Left Side Inventory Crates */}
        <group position={[-1.65, 0, 0.85]}>
          <RoundedBox args={[0.75, 0.55, 0.75]} radius={0.04} position={[0, 0.28, 0]} castShadow>
            <meshStandardMaterial color="#3D4E44" roughness={0.65} />
          </RoundedBox>
          <RoundedBox args={[0.6, 0.45, 0.6]} radius={0.04} position={[0.05, 0.78, -0.04]} castShadow>
            <meshStandardMaterial color="#B58B64" roughness={0.45} />
          </RoundedBox>
        </group>
      </group>

      {/* Scene 3 & 4: Cohesive Olive/Sage/Copper 5-Agent Coordination Network */}
      <group ref={networkGroupRef}>
        <Float speed={reducedMotion ? 0 : 1.2} rotationIntensity={0.15} floatIntensity={0.15}>
          <mesh ref={coreRef} position={[0, 2.45, 0]}>
            <octahedronGeometry args={[0.48, 0]} />
            <meshStandardMaterial
              color="#B58B64"
              emissive="#B58B64"
              emissiveIntensity={0.18}
              metalness={0.45}
              roughness={0.32}
            />
          </mesh>
        </Float>

        <mesh position={[0, 2.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.85, 0.016, 12, 96]} />
          <meshStandardMaterial color="#527464" roughness={0.45} />
        </mesh>

        {AGENT_NODES.map((node) => (
          <group key={node.id} position={node.pos}>
            <mesh>
              <icosahedronGeometry args={[0.26, 1]} />
              <meshStandardMaterial
                color={node.color}
                metalness={0.3}
                roughness={0.4}
              />
            </mesh>
            <Line
              points={[
                [0, 0, 0],
                [-node.pos[0], 2.45 - node.pos[1], -node.pos[2]],
              ]}
              color="#D9D7CC"
              lineWidth={1.2}
              transparent
              opacity={0.45}
            />
            {showAgentLabels && (
              <Html position={[0, 0.48, 0]} center distanceFactor={9}>
                <div className="whitespace-nowrap rounded-md border border-[#D9D7CC]/40 bg-[#19251F]/95 px-2.5 py-0.5 text-[10px] font-medium text-[#F4F1E9] shadow">
                  {node.label}
                </div>
              </Html>
            )}
          </group>
        ))}

        {COLLAB_EDGES.map(([fromIdx, toIdx, col], idx) => (
          <group key={idx}>
            <Line
              points={[AGENT_NODES[fromIdx].pos, AGENT_NODES[toIdx].pos]}
              color={col}
              lineWidth={1.1}
              transparent
              opacity={0.4}
            />
            <mesh
              ref={(el) => {
                pulseRefs.current[idx] = el;
              }}
            >
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshBasicMaterial color="#F4F1E9" />
            </mesh>
          </group>
        ))}
      </group>

      {/* Scene 5: War Room Stacked Crates Platform */}
      <group ref={warRoomGroupRef} position={[4.5, -0.35, 0]}>
        <RoundedBox args={[2.6, 0.2, 2.2]} radius={0.04} position={[0, -0.1, 0]}>
          <meshStandardMaterial color="#222D26" roughness={0.75} />
        </RoundedBox>

        <mesh position={[0, 1.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.4, 1.9]} />
          <meshBasicMaterial
            color="#B58B64"
            transparent
            opacity={0.24}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Left Stack: Unfiltered ₹7,000 Proposal */}
        <group ref={proposedCratesRef} position={[-0.6, 0, 0]}>
          <RoundedBox args={[0.75, 2.1, 0.75]} radius={0.04} position={[0, 1.05, 0]}>
            <meshStandardMaterial
              color="#B6504C"
              transparent
              opacity={0.85}
              roughness={0.5}
            />
          </RoundedBox>
        </group>

        {/* Right Stack: Safe ₹4,500 Plan */}
        <group ref={safeCratesRef} position={[0.6, 0, 0]}>
          <RoundedBox args={[0.75, 1.35, 0.75]} radius={0.04} position={[0, 0.68, 0]}>
            <meshStandardMaterial color="#527464" roughness={0.45} />
          </RoundedBox>
        </group>
      </group>
    </>
  );
}

export function CinematicShopCanvas({
  scrollRef,
  twin,
  reducedMotion,
}: {
  scrollRef: MutableRefObject<number>;
  twin: TwinMetrics;
  reducedMotion: boolean;
}) {
  return (
    <div className="h-full w-full">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [6.8, 4.8, 7.6], fov: 40 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#19251F"]} />
        <fog attach="fog" args={["#19251F", 13, 28]} />
        <KiranaStoreModel
          scrollRef={scrollRef}
          twin={twin}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
}
